// Seeds demo data per section 4.2: 3 collection points, 4 shelters, ~12 bundles.
// Run with `npm run seed` after the tables exist. Requires AWS credentials
// in the environment (same account the tables were created in).
import { ulid } from "ulid";
import { PutCommand } from "@aws-sdk/lib-dynamodb";
import { ddb, TABLES } from "../src/lib/ddb.mjs";

const now = new Date().toISOString();

const collectionPoints = [
  { placeId: "cp_koregaon", type: "collection_point", name: "Koregaon Park Drop-off", address: "Koregaon Park, Pune" },
  { placeId: "cp_hinjawadi", type: "collection_point", name: "Hinjawadi IT Park Bin", address: "Hinjawadi Phase 1, Pune" },
  { placeId: "cp_vit", type: "collection_point", name: "VIT Campus Collection Desk", address: "Kondhwa, Pune" },
];

const shelters = [
  { placeId: "sh_yerwada", type: "shelter", name: "Yerwada Night Shelter", address: "Yerwada, Pune", contact: "+91-90000-00001" },
  { placeId: "sh_shivajinagar", type: "shelter", name: "Shivajinagar Community Shelter", address: "Shivajinagar, Pune", contact: "+91-90000-00002" },
  { placeId: "sh_pune_station", type: "shelter", name: "Pune Station Footpath Outreach", address: "Pune Railway Station", contact: "+91-90000-00003" },
  { placeId: "sh_wagholi", type: "shelter", name: "Wagholi Transit Camp", address: "Wagholi, Pune", contact: "+91-90000-00004" },
];

const itemTypes = ["Blanket", "Jacket", "Sweater", "Sleeping Bag"];

function randomQty() {
  return 4 + Math.floor(Math.random() * 10); // 4-13
}

async function putAll(table, items) {
  for (const item of items) {
    await ddb.send(new PutCommand({ TableName: table, Item: item }));
  }
}

async function main() {
  await putAll(TABLES.PLACES, [...collectionPoints, ...shelters]);
  console.log(`Seeded ${collectionPoints.length} collection points, ${shelters.length} shelters.`);

  const bundles = [];
  for (let i = 0; i < 12; i++) {
    const cp = collectionPoints[i % collectionPoints.length];
    bundles.push({
      bundleId: ulid(),
      collectionPointId: cp.placeId,
      itemType: itemTypes[i % itemTypes.length],
      quantity: randomQty(),
      status: "AVAILABLE",
      claimedBy: null,
      // requestId omitted for AVAILABLE bundles
      claimId: null,
      needsReview: false,
      createdAt: now,
      updatedAt: now,
    });
  }
  await putAll(TABLES.BUNDLES, bundles);
  console.log(`Seeded ${bundles.length} bundles.`);

  const requests = shelters.map((shelter, i) => ({
    requestId: ulid(),
    shelterId: shelter.placeId,
    itemType: itemTypes[i % itemTypes.length],
    qtyNeeded: 15 + i * 5,
    qtyCommitted: 0,
    urgency: ["HIGH", "NORMAL", "NORMAL", "LOW"][i],
    status: "OPEN",
    version: 1,
    createdAt: now,
    updatedAt: now,
  }));
  await putAll(TABLES.REQUESTS, requests);
  console.log(`Seeded ${requests.length} requests.`);

  console.log("\nDone. Collection points, shelters, bundles and requests are in DynamoDB.");
}

main().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
