// The role-picker fallback named in section 4.2. Swap this screen for
// real Cognito sign-in (section 4.5) when auth is ready — everything else
// reads the role from useRole() and doesn't care which one provided it.
export default function RolePicker({ onPick }) {
  const roles = [
    { id: "coordinator", label: "Collection Point Coordinator", desc: "Log bundles, see stock" },
    { id: "shelter", label: "Shelter Contact", desc: "Post and edit requests" },
    { id: "volunteer", label: "Volunteer Driver", desc: "Claim and deliver pickups" },
  ];

  return (
    <div style={{ maxWidth: 480, margin: "4rem auto", fontFamily: "system-ui, sans-serif" }}>
      <h1>Blanket Run</h1>
      <p>Who are you today?</p>
      {roles.map((r) => (
        <button
          key={r.id}
          onClick={() => {
            const name = window.prompt(`Your name (${r.label}):`, r.label);
            if (name === null) return;
            onPick(r.id, { name });
          }}
          style={{
            display: "block",
            width: "100%",
            padding: "1rem",
            margin: "0.5rem 0",
            textAlign: "left",
            cursor: "pointer",
          }}
        >
          <strong>{r.label}</strong>
          <div style={{ fontSize: "0.85em", opacity: 0.7 }}>{r.desc}</div>
        </button>
      ))}
    </div>
  );
}
