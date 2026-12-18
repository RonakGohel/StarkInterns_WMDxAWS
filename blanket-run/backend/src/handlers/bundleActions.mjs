// POST /bundles/{id}/release   — volunteer gives a claim back
// POST /bundles/{id}/status    — mark PICKED_UP or DELIVERED
// GET  /me/pickups             — a volunteer's current claims (incl. needsReview)
import { TransactWriteItemsCommand, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { marshall } from "@aws-sdk/util-dynamodb";
import { GetCommand, QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES, INDEXES } from "../lib/ddb.mjs";
import { ok, err, parseBody, withErrorHandling } from "../lib/http.mjs";

const rawClient = new DynamoDBClient({});

const ALLOWED_TRANSITIONS = {
  CLAIMED: ["PICKED_UP"],
  PICKED_UP: ["DELIVERED"],
};

export const release = withErrorHandling(async (event) => {
  const bundleId = event.pathParameters?.id;
  if (!bundleId) return err(400, "Missing bundle id in path");

  const bundleRes = await ddb.send(new GetCommand({ TableName: TABLES.BUNDLES, Key: { bundleId } }));
  const bundle = bundleRes.Item;
  if (!bundle) return err(404, "Bundle not found");
  if (bundle.status !== "CLAIMED") return err(409, "Bundle is not claimed.");

  const now = new Date().toISOString();
  try {
      await rawClient.send(new TransactWriteItemsCommand({
          TransactItems: [
              {
                  Update: {
                      TableName: TABLES.BUNDLES,
                      Key: marshall({ bundleId }),
                      UpdateExpression: "SET #status = :available, updatedAt = :now REMOVE claimedBy, requestId, claimId, needsReview",
                      ConditionExpression: "#status = :claimed",
                      ExpressionAttributeNames: { "#status": "status" },
                      ExpressionAttributeValues: marshall({ ":available": "AVAILABLE", ":claimed": "CLAIMED", ":now": now })
                  }
              },
              {
                  Update: {
                      TableName: TABLES.REQUESTS,
                      Key: marshall({ requestId: bundle.requestId }),
                      UpdateExpression: "SET qtyCommitted = qtyCommitted - :qty, updatedAt = :now",
                      ConditionExpression: "attribute_exists(requestId)",
                      ExpressionAttributeValues: marshall({ ":qty": bundle.quantity, ":now": now })
                  }
              }
          ]
      }));
  } catch (e) {
      if (e.name === "TransactionCanceledException") {
          return err(409, "Bundle could not be released.");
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
        UpdateExpression: "SET #status = :target, updatedAt = :now, needsReview = :false",
        ConditionExpression: "#status = :required",
        ExpressionAttributeNames: { "#status": "status" },
        ExpressionAttributeValues: { ":target": target, ":required": requiredCurrent, ":now": now, ":false": false },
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

  const res = await ddb.send(
    new QueryCommand({
      TableName: TABLES.BUNDLES,
      IndexName: INDEXES.BUNDLES_BY_CLAIMED_BY,
      KeyConditionExpression: "claimedBy = :v",
      ExpressionAttributeValues: { ":v": volunteerId },
    })
  );

  return ok({ pickups: res.Items ?? [] });
});
