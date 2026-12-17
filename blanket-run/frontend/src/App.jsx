import { useRole } from "./hooks/useRole";
import RolePicker from "./pages/RolePicker";
import CoordinatorView from "./pages/CoordinatorView";
import ShelterView from "./pages/ShelterView";
import VolunteerView from "./pages/VolunteerView";

// Role-based routing per section 4.2's auth fallback. Swap the body of
// signIn()/this component for real Cognito group-based routing (section
// 4.5) once auth is wired — the three view components don't need to change,
// they just need a `session` object with { role, name, id }.
export default function App() {
  const { session, signIn, signOut } = useRole();

  if (!session) {
    return <RolePicker onPick={signIn} />;
  }

  const views = {
    coordinator: CoordinatorView,
    shelter: ShelterView,
    volunteer: VolunteerView,
  };
  const View = views[session.role];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", padding: "0.5rem 1.5rem" }}>
        <button onClick={signOut}>Switch role</button>
      </div>
      {View ? <View session={session} /> : <p>Unknown role: {session.role}</p>}
    </div>
  );
}
