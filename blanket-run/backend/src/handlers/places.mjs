// GET /places — collection points and shelters, for dropdowns and maps
import { ScanCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES } from "../lib/ddb.mjs";
import { ok, withErrorHandling } from "../lib/http.mjs";

export const list = withErrorHandling(async (event) => {
  const type = event.queryStringParameters?.type; // "collection_point" | "shelter"
  const res = await ddb.send(new ScanCommand({ TableName: TABLES.PLACES }));
  const items = res.Items ?? [];
  return ok({ places: type ? items.filter((p) => p.type === type) : items });
});
