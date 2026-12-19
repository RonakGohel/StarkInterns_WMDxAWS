import { useNavigate } from 'react-router-dom';

export default function RolePicker({ onPick }) {
  const navigate = useNavigate();
  const pick = (role) => {
    localStorage.setItem('manualRole', role);
    onPick(role);
    navigate(`/${role}`);
  };
  return (
    <div>
      <h2>Pick your role</h2>
      <button onClick={() => pick('coordinator')}>Coordinator</button>
      <button onClick={() => pick('shelter')}>Shelter</button>
      <button onClick={() => pick('volunteer')}>Volunteer</button>
    </div>
  );
}
