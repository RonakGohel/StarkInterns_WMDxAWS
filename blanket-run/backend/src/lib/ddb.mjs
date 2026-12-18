// Shared DynamoDB Document Client. Every handler imports this instead of
// constructing its own client, so we don't pay a cold-start cost per handler
// and we keep marshalling options consistent.
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});

export const ddb = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
  },
});

export const TABLES = {
  BUNDLES: process.env.BUNDLES_TABLE ?? "BlanketRun-Bundles",
  REQUESTS: process.env.REQUESTS_TABLE ?? "BlanketRun-Requests",
  PLACES: process.env.PLACES_TABLE ?? "BlanketRun-Places",
};

// Index names — must match what's created in infra/dynamodb-tables.json.
export const INDEXES = {
  BUNDLES_BY_COLLECTION_POINT: "byCollectionPoint",
  BUNDLES_BY_REQUEST: "byRequest",
  BUNDLES_BY_CLAIMED_BY: "byClaimedBy",
  REQUESTS_BY_SHELTER: "byShelter",
};
