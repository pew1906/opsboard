import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api';

// A horizontal bar whose width is its share of the largest value in the group.
function Bars({ rows, tone }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.label}>
          <span className="bar-label">{r.label}</span>
          <span className="bar-track"><span className={`bar-fill ${tone || r.tone || ''}`} style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="bar-value">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [project, setProject] = useState('');
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/projects').then((res) => setProjects(res.data.projects)).catch((err) => setError(errorMessage(err)));
  }, []);

  useEffect(() => {
    setError('');
    api.get('/dashboard/stats', { params: project ? { project } : {} })
      .then((res) => setStats(res.data.stats))
      .catch((err) => setError(errorMessage(err)));
  }, [project]);

  return (
    <main className="page">
      <div className="board-head">
        <h1>Dashboard</h1>
        <label className="filters-inline">Project
          <select value={project} onChange={(e) => setProject(e.target.value)}>
            <option value="">All projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!stats ? <p className="page-note">Loading…</p> : stats.total === 0 ? (
        <p className="page-note">No tasks to report on yet. Add tasks to a project and the numbers will appear here.</p>
      ) : (
        <>
          <div className="summary">
            <div><b>{stats.total}</b><span>Total tasks</span></div>
            <div><b>{stats.completionRate}%</b><span>Completed</span></div>
            <div className={stats.overdue ? 'warn' : ''}><b>{stats.overdue}</b><span>Overdue</span></div>
          </div>
          <div className="panels">
            <section>
              <h3>By status</h3>
              <Bars rows={[
                { label: 'To do', value: stats.byStatus.todo, tone: 'slate' },
                { label: 'In progress', value: stats.byStatus['in-progress'], tone: 'amber' },
                { label: 'Done', value: stats.byStatus.done, tone: 'green' },
              ]} />
            </section>
            <section>
              <h3>By priority</h3>
              <Bars rows={[
                { label: 'High', value: stats.byPriority.high, tone: 'red' },
                { label: 'Medium', value: stats.byPriority.medium, tone: 'amber' },
                { label: 'Low', value: stats.byPriority.low, tone: 'slate' },
              ]} />
            </section>
            <section>
              <h3>By assignee</h3>
              <Bars tone="blue" rows={stats.byAssignee.map((a) => ({ label: a.name, value: a.count }))} />
            </section>
          </div>
        </>
      )}
    </main>
  );
}
