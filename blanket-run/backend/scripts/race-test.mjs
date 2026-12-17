// Fires two concurrent claim attempts at the same bundle and asserts
// exactly one wins. This is Member D's Day 2 deliverable from the plan
// ("race-condition test script") — run it against a deployed API (or a
// local SAM/LocalStack endpoint) to prove the claim transaction actually
// closes the race before it's in the demo video.
//
// Usage: API_BASE_URL=https://xxx.execute-api.ap-south-1.amazonaws.com node scripts/race-test.mjs <bundleId> <requestId>
//
// This does NOT call DynamoDB directly — it hits the real HTTP endpoint,
// because the thing under test is the whole claim handler, not just the
// SDK call.

const API_BASE_URL = process.env.API_BASE_URL;
const [bundleId, requestId] = process.argv.slice(2);

if (!API_BASE_URL || !bundleId || !requestId) {
  console.error(
    "Usage: API_BASE_URL=<url> node scripts/race-test.mjs <bundleId> <requestId>"
  );
  process.exit(1);
}

async function attemptClaim(volunteerLabel) {
  const res = await fetch(`${API_BASE_URL}/bundles/${bundleId}/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId, volunteerId: volunteerLabel }),
  });
  const body = await res.json().catch(() => ({}));
  return { volunteerLabel, status: res.status, body };
}

async function main() {
  console.log(`Firing two simultaneous claims on bundle ${bundleId}...`);

  // Promise.all (not sequential awaits) so both requests actually leave
  // the client at roughly the same instant — the whole point is testing
  // concurrent arrival at DynamoDB, not sequential calls.
  const [a, b] = await Promise.all([
    attemptClaim("volunteer-A-race-test"),
    attemptClaim("volunteer-B-race-test"),
  ]);

  console.log("Volunteer A:", a.status, a.body);
  console.log("Volunteer B:", b.status, b.body);

  const successes = [a, b].filter((r) => r.status === 201);
  const conflicts = [a, b].filter((r) => r.status === 409);

  if (successes.length === 1 && conflicts.length === 1) {
    console.log("\n✅ PASS: exactly one claim succeeded, the other got a 409.");
    process.exit(0);
  } else {
    console.error(
      `\n❌ FAIL: expected 1 success + 1 conflict, got ${successes.length} successes and ${conflicts.length} conflicts.`
    );
    console.error("If both succeeded, the transaction's condition expressions aren't working — check claimBundle.mjs.");
    process.exit(1);
  }
}

main().catch((e) => {
  console.error("Race test errored:", e);
  process.exit(1);
});
