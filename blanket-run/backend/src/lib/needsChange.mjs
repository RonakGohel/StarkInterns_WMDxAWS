// Shared by requests.mjs (update handler). Finds every bundle already
// claimed or picked up against a request and marks it needsReview so the
// volunteer's app surfaces a banner on its next poll.
//
// This uses the byRequest GSI on Bundles (see infra/dynamodb-tables.json).
// If that index isn't created yet, this Query will throw
// ResourceNotFoundException / ValidationException — create the index first.
import { QueryCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES, INDEXES } from "./ddb.mjs";

export async function flagAffectedBundles({ requestId, updatedRequest }) {
  const res = await ddb.send(
    new QueryCommand({
      TableName: TABLES.BUNDLES,
      IndexName: INDEXES.BUNDLES_BY_REQUEST,
      KeyConditionExpression: "requestId = :r",
      // Only bundles actively in-flight for this request matter — an
      // AVAILABLE bundle was never attached to it, and a DELIVERED one is
      // already done, so neither needs a volunteer alert.
      FilterExpression: "#status IN (:claimed, :pickedUp)",
      ExpressionAttributeNames: { "#status": "status" },
      ExpressionAttributeValues: {
        ":r": requestId,
        ":claimed": "CLAIMED",
        ":pickedUp": "PICKED_UP",
      },
    })
  );

  const affected = res.Items ?? [];
  const now = new Date().toISOString();

  await Promise.all(
    affected.map((bundle) =>
      ddb.send(
        new UpdateCommand({
          TableName: TABLES.BUNDLES,
          Key: { bundleId: bundle.bundleId },
          UpdateExpression: "SET needsReview = :true, updatedAt = :now",
          ExpressionAttributeValues: { ":true": true, ":now": now },
        })
      )
    )
  );

  return affected.map((b) => b.bundleId);
}
