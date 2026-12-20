import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api';

const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Side panel: edit a task, read/write comments, see the activity history.
export default function TaskDrawer({ taskId, users, onClose, onChanged }) {
  const [task, setTask] = useState(null);
  const [form, setForm] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    try {
      const [t, c, a] = await Promise.all([
        api.get(`/tasks/${taskId}`),
        api.get(`/tasks/${taskId}/comments`),
        api.get(`/tasks/${taskId}/activity`),
      ]);
      setTask(t.data.task);
      setForm({
        title: t.data.task.title,
        description: t.data.task.description,
        assignee: t.data.task.assignee?._id || '',
        priority: t.data.task.priority,
        status: t.data.task.status,
        dueDate: toInputDate(t.data.task.dueDate),
      });
      setComments(c.data.comments);
      setActivity(a.data.activity);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  useEffect(() => { loadAll(); }, [taskId]);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.put(`/tasks/${taskId}`, form);
      await loadAll();
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      onChanged();
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/tasks/${taskId}/comments`, { text });
      setText('');
      await loadAll();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <h2>Task details</h2>
          <button className="btn ghost" onClick={onClose} aria-label="Close">Close</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {!form ? <p className="page-note">Loading…</p> : (
          <>
            <form onSubmit={save}>
              <label>Title<input name="title" value={form.title} onChange={set} maxLength={120} required /></label>
              <label>Description<textarea name="description" value={form.description} onChange={set} rows={3} /></label>
              <div className="row">
                <label>Status
                  <select name="status" value={form.status} onChange={set}>
                    <option value="todo">To do</option>
                    <option value="in-progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                </label>
                <label>Priority
                  <select name="priority" value={form.priority} onChange={set}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>
              </div>
              <div className="row">
                <label>Assignee
                  <select name="assignee" value={form.assignee} onChange={set}>
                    <option value="">Unassigned</option>
                    {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
                  </select>
                </label>
                <label>Due date<input type="date" name="dueDate" value={form.dueDate} onChange={set} /></label>
              </div>
              <div className="actions">
                <button type="button" className="btn ghost danger" onClick={remove}>Delete task</button>
                <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
              </div>
              <small className="hint">Created by {task.createdBy?.name}</small>
            </form>

            <section>
              <h3>Comments</h3>
              {comments.length === 0 && <p className="page-note">No comments yet.</p>}
              <ul className="thread">
                {comments.map((c) => (
                  <li key={c._id}><strong>{c.author?.name}</strong> <small>{new Date(c.createdAt).toLocaleString()}</small><p>{c.text}</p></li>
                ))}
              </ul>
              <form className="inline-form" onSubmit={addComment}>
                <input placeholder="Write a comment" value={text} onChange={(e) => setText(e.target.value)} required />
                <button className="btn primary">Post comment</button>
              </form>
            </section>

            <section>
              <h3>Activity</h3>
              <ul className="thread">
                {activity.map((a) => (
                  <li key={a._id}><strong>{a.user?.name}</strong> {a.action} <small>{new Date(a.createdAt).toLocaleString()}</small></li>
                ))}
              </ul>
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
