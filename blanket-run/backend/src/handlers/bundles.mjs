// GET /bundles  (optionally ?collectionPointId=... to scope to one point)
// POST /bundles  (coordinator adds a donated bundle)
import { ulid } from "ulid";
import { QueryCommand, ScanCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES, INDEXES } from "../lib/ddb.mjs";
import { ok, err, parseBody, requireFields, withErrorHandling } from "../lib/http.mjs";

export const list = withErrorHandling(async (event) => {
  const collectionPointId = event.queryStringParameters?.collectionPointId;

  if (collectionPointId) {
    const res = await ddb.send(
      new QueryCommand({
        TableName: TABLES.BUNDLES,
        IndexName: INDEXES.BUNDLES_BY_COLLECTION_POINT,
        KeyConditionExpression: "collectionPointId = :cp",
        ExpressionAttributeValues: { ":cp": collectionPointId },
      })
    );
    return ok({ bundles: res.Items ?? [] });
  }

  // Full scan is fine at hackathon scale (tens of bundles); swap for a
  // GSI + pagination if this ever needs to handle real volume.
  const res = await ddb.send(new ScanCommand({ TableName: TABLES.BUNDLES }));
  return ok({ bundles: res.Items ?? [] });
});

export const create = withErrorHandling(async (event) => {
  const body = parseBody(event);
  requireFields(body, ["collectionPointId", "itemType", "quantity"]);

  if (typeof body.quantity !== "number" || body.quantity <= 0) {
    return err(400, "quantity must be a positive number");
  }

  const bundleId = ulid();
  const now = new Date().toISOString();

  const bundle = {
    bundleId,
    collectionPointId: body.collectionPointId,
    itemType: body.itemType,
    quantity: body.quantity,
    status: "AVAILABLE",
    claimedBy: null,
    // requestId omitted
    claimId: null,
    needsReview: false,
    createdAt: now,
    updatedAt: now,
  };

  await ddb.send(
    new PutCommand({
      TableName: TABLES.BUNDLES,
      Item: bundle,
      ConditionExpression: "attribute_not_exists(bundleId)",
    })
  );

  return ok({ bundle }, 201);
});
