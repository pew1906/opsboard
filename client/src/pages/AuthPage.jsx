import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api';

export default function AuthPage({ mode }) {
  const { login, register } = useAuth();
  const isLogin = mode === 'login';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await (isLogin ? login({ email: form.email, password: form.password }) : register(form));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-intro">
        <h1>OpsBoard</h1>
        <p>Track tasks, bugs and progress for your team in one place.</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <h2>{isLogin ? 'Log in' : 'Create your account'}</h2>
        {error && <p className="error" role="alert">{error}</p>}
        {!isLogin && (
          <label>Name<input name="name" value={form.name} onChange={set} required /></label>
        )}
        <label>Email<input type="email" name="email" value={form.email} onChange={set} required /></label>
        <label>Password<input type="password" name="password" value={form.password} onChange={set} minLength={6} required /></label>
        <button className="btn primary" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
        <p className="switch">
          {isLogin ? 'New here?' : 'Already have an account?'}{' '}
          <Link to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Log in'}</Link>
        </p>
        {!isLogin && <p className="hint">The first account created becomes the admin.</p>}
      </form>
    </main>
  );
}
