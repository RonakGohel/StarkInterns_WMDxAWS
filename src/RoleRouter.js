import { useEffect, useState } from 'react';
import { fetchAuthSession } from 'aws-amplify/auth';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import CoordinatorPage from './pages/CoordinatorPage';
import ShelterPage from './pages/ShelterPage';
import VolunteerPage from './pages/VolunteerPage';
import RolePicker from './RolePicker';

export default function RoleRouter() {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const session = await fetchAuthSession();
      const groups = session.tokens?.idToken?.payload['cognito:groups'];
      if (groups?.length) {
        setRole(groups[0].toLowerCase());
      } else {
        setRole(localStorage.getItem('manualRole'));
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <BrowserRouter>
      {!role ? (
        <RolePicker onPick={setRole} />
      ) : (
        <Routes>
          <Route path="/coordinator" element={<CoordinatorPage />} />
          <Route path="/shelter" element={<ShelterPage />} />
          <Route path="/volunteer" element={<VolunteerPage />} />
          <Route path="*" element={<Navigate to={`/${role}`} replace />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}
