import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(user);

  useEffect(() => {
    api('/auth/me')
      .then((data) => setProfile(data.user))
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <section className="card profile">
      <h1>Profile</h1>
      <dl>
        <dt>Name</dt>
        <dd>{profile.name}</dd>
        <dt>Email</dt>
        <dd>{profile.email}</dd>
        <dt>Member since</dt>
        <dd>{new Date(profile.createdAt).toLocaleDateString()}</dd>
        <dt>Notes</dt>
        <dd>{profile.noteCount ?? '—'}</dd>
      </dl>
      <button type="button" className="danger" onClick={handleLogout}>
        Log out
      </button>
    </section>
  );
}
