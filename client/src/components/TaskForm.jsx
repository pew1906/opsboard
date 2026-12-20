import { useState } from 'react';
import api, { errorMessage } from '../api';

// Modal for creating a task. Editing happens in TaskDrawer.
export default function TaskForm({ projectId, users, onClose, onCreated }) {
  const [form, setForm] = useState({ title: '', description: '', assignee: '', priority: 'medium', dueDate: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post('/tasks', { ...form, project: projectId });
      onCreated();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>New task</h2>
        {error && <p className="error" role="alert">{error}</p>}
        <label>Title<input name="title" value={form.title} onChange={set} maxLength={120} required autoFocus /></label>
        <label>Description<textarea name="description" value={form.description} onChange={set} rows={3} /></label>
        <div className="row">
          <label>Assignee
            <select name="assignee" value={form.assignee} onChange={set}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
            </select>
          </label>
          <label>Priority
            <select name="priority" value={form.priority} onChange={set}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>Due date<input type="date" name="dueDate" value={form.dueDate} onChange={set} /></label>
        </div>
        <div className="actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Create task'}</button>
        </div>
      </form>
    </div>
  );
}
