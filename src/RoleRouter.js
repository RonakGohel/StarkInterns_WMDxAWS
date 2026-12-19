import { useEffect, useState } from 'react';
import { fetchAuthSession } from 'aws-amplify/auth';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import CoordinatorPage from './pages/CoordinatorPage';
import ShelterPage from './pages/ShelterPage';
import VolunteerPage from './pages/VolunteerPage';
import RolePicker from './RolePicker';

export default function RoleRouter() {
  const [role, setRole] = useState(null);
  const [storageKey, setStorageKey] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const session = await fetchAuthSession();
      const sub = session.tokens?.idToken?.payload?.sub;
      const key = `manualRole_${sub}`;
      setStorageKey(key);

      const groups = session.tokens?.idToken?.payload['cognito:groups'];
      if (groups?.length) {
        setRole(groups[0].toLowerCase());
      } else {
        setRole(localStorage.getItem(key));
      }
      setLoading(false);
    })();
  }, []);

  const handlePick = (newRole) => {
    if (storageKey) localStorage.setItem(storageKey, newRole);
    setRole(newRole);
  };

  if (loading) return <p>Loading...</p>;

  return (
    <BrowserRouter>
      {!role ? (
        <RolePicker onPick={handlePick} />
      ) : (
        <Routes>
          <Route
            path="/coordinator"
            element={role === 'coordinator' ? <CoordinatorPage /> : <Navigate to={`/${role}`} replace />}
          />
          <Route
            path="/shelter"
            element={role === 'shelter' ? <ShelterPage /> : <Navigate to={`/${role}`} replace />}
          />
          <Route
            path="/volunteer"
            element={role === 'volunteer' ? <VolunteerPage /> : <Navigate to={`/${role}`} replace />}
          />
          <Route path="*" element={<Navigate to={`/${role}`} replace />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}
