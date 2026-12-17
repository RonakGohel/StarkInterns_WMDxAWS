// POST /bundles/{id}/release   — volunteer gives a claim back
// POST /bundles/{id}/status    — mark PICKED_UP or DELIVERED
// GET  /me/pickups             — a volunteer's current claims (incl. needsReview)
import { UpdateCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES } from "../lib/ddb.mjs";
import { ok, err, parseBody, withErrorHandling } from "../lib/http.mjs";

const ALLOWED_TRANSITIONS = {
  CLAIMED: ["PICKED_UP"],
  PICKED_UP: ["DELIVERED"],
};

export const release = withErrorHandling(async (event) => {
  const bundleId = event.pathParameters?.id;
  if (!bundleId) return err(400, "Missing bundle id in path");

  const now = new Date().toISOString();
  try {
    await ddb.send(
      new UpdateCommand({
        TableName: TABLES.BUNDLES,
        Key: { bundleId },
        UpdateExpression:
          "SET #status = :available, updatedAt = :now REMOVE claimedBy, requestId, claimId, needsReview",
        // Only a currently claimed (not yet picked up) bundle can be
        // released this way — once it's physically picked up, releasing
        // it needs a human decision, not a status flip.
        ConditionExpression: "#status = :claimed",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: { ":available": "AVAILABLE", ":claimed": "CLAIMED", ":now": now },
      })
    );
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") {
      return err(409, "Bundle is not in a releasable state (already picked up or not claimed).");
    }
    throw e;
  }

  return ok({ bundleId, status: "AVAILABLE" });
});

export const updateStatus = withErrorHandling(async (event) => {
  const bundleId = event.pathParameters?.id;
  if (!bundleId) return err(400, "Missing bundle id in path");

  const body = parseBody(event);
  const target = body.status;
  if (!target || !["PICKED_UP", "DELIVERED"].includes(target)) {
    return err(400, "status must be PICKED_UP or DELIVERED");
  }

  const requiredCurrent = target === "PICKED_UP" ? "CLAIMED" : "PICKED_UP";
  if (!ALLOWED_TRANSITIONS[requiredCurrent]?.includes(target)) {
    return err(400, "Invalid status transition");
  }

  const now = new Date().toISOString();
  try {
    const res = await ddb.send(
      new UpdateCommand({
        TableName: TABLES.BUNDLES,
        Key: { bundleId },
        UpdateExpression: "SET #status = :target, updatedAt = :now",
        ConditionExpression: "#status = :required",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: { ":target": target, ":required": requiredCurrent, ":now": now },
        ReturnValues: "ALL_NEW",
      })
    );
    return ok({ bundle: res.Attributes });
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") {
      return err(409, `Bundle must be ${requiredCurrent} to move to ${target}.`);
    }
    throw e;
  }
});

export const myPickups = withErrorHandling(async (event) => {
  const volunteerId =
    event.requestContext?.authorizer?.jwt?.claims?.sub ?? event.queryStringParameters?.volunteerId;
  if (!volunteerId) return err(401, "Could not determine volunteer identity");

  // Scan + filter is fine at hackathon scale; add a GSI on claimedBy if
  // this needs to scale past a demo.
  const res = await ddb.send(
    new ScanCommand({
      TableName: TABLES.BUNDLES,
      FilterExpression: "claimedBy = :v",
      ExpressionAttributeValues: { ":v": volunteerId },
    })
  );

  return ok({ pickups: res.Items ?? [] });
});
