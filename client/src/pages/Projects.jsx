import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () =>
    api.get('/projects')
      .then((res) => setProjects(res.data.projects))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/projects', form);
      setForm({ name: '', description: '' });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}" and all of its tasks?`)) return;
    try {
      await api.delete(`/projects/${p._id}`);
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <main className="page">
      <h1>Projects</h1>
      {error && <p className="error" role="alert">{error}</p>}

      <form className="inline-form" onSubmit={create}>
        <input placeholder="Project name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input placeholder="Short description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button className="btn primary">Create project</button>
      </form>

      {loading ? <p className="page-note">Loading projects…</p> : projects.length === 0 ? (
        <p className="page-note">No projects yet. Create one above to start adding tasks.</p>
      ) : (
        <ul className="project-list">
          {projects.map((p) => (
            <li key={p._id}>
              <Link to={`/projects/${p._id}`} className="project-link">
                <strong>{p.name}</strong>
                <span>{p.description || 'No description'}</span>
                <small>Created by {p.createdBy?.name}</small>
              </Link>
              {user.role === 'admin' && <button className="btn ghost danger" onClick={() => remove(p)}>Delete</button>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
