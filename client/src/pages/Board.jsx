import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';
import TaskDrawer from '../components/TaskDrawer';

const COLUMNS = [
  { key: 'todo', label: 'To do' },
  { key: 'in-progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
];

export default function Board() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ assignee: '', priority: '' });
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState('');

  const loadTasks = useCallback(async () => {
    try {
      const params = { project: id };
      if (filters.assignee) params.assignee = filters.assignee;
      if (filters.priority) params.priority = filters.priority;
      const res = await api.get('/tasks', { params });
      setTasks(res.data.tasks);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [id, filters]);

  useEffect(() => {
    Promise.all([api.get(`/projects/${id}`), api.get('/auth/users')])
      .then(([p, u]) => { setProject(p.data.project); setUsers(u.data.users); })
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  // Drag and drop uses the browser's native API: the card carries its id, the column reads it on drop.
  const onDragStart = (e, task) => e.dataTransfer.setData('text/plain', task._id);

  const onDrop = async (e, status) => {
    e.preventDefault();
    setDragOver('');
    const taskId = e.dataTransfer.getData('text/plain');
    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === status) return;

    // Update the screen first so the move feels instant; roll back if the server refuses.
    const before = tasks;
    setTasks(tasks.map((t) => (t._id === taskId ? { ...t, status } : t)));
    try {
      await api.patch(`/tasks/${taskId}/status`, { status });
    } catch (err) {
      setTasks(before);
      setError(errorMessage(err));
    }
  };

  return (
    <main className="page wide">
      <Link to="/" className="back">All projects</Link>
      <div className="board-head">
        <div>
          <h1>{project?.name || 'Project'}</h1>
          {project?.description && <p className="page-note">{project.description}</p>}
        </div>
        <button className="btn primary" onClick={() => setShowForm(true)}>New task</button>
      </div>

      <div className="filters">
        <label>Assignee
          <select value={filters.assignee} onChange={(e) => setFilters({ ...filters, assignee: e.target.value })}>
            <option value="">Everyone</option>
            {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
        </label>
        <label>Priority
          <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
            <option value="">Any</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="board">
        {COLUMNS.map((col) => {
          const items = tasks.filter((t) => t.status === col.key);
          return (
            <section
              key={col.key}
              className={`column ${dragOver === col.key ? 'over' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(col.key); }}
              onDragLeave={() => setDragOver('')}
              onDrop={(e) => onDrop(e, col.key)}
            >
              <h3>{col.label} <span className="count">{items.length}</span></h3>
              {items.length === 0 && <p className="empty">Drop a task here</p>}
              {items.map((t) => <TaskCard key={t._id} task={t} onOpen={(task) => setOpenId(task._id)} onDragStart={onDragStart} />)}
            </section>
          );
        })}
      </div>

      {showForm && (
        <TaskForm projectId={id} users={users} onClose={() => setShowForm(false)}
          onCreated={() => { setShowForm(false); loadTasks(); }} />
      )}
      {openId && <TaskDrawer taskId={openId} users={users} onClose={() => setOpenId(null)} onChanged={loadTasks} />}
    </main>
  );
}
