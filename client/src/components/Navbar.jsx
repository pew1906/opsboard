import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="navbar">
      <span className="brand">OpsBoard</span>
      <nav>
        <NavLink to="/" end>Projects</NavLink>
        <NavLink to="/dashboard">Dashboard</NavLink>
      </nav>
      <div className="nav-user">
        <span>{user.name} <small className="role">{user.role}</small></span>
        <button className="btn ghost" onClick={logout}>Log out</button>
      </div>
    </header>
  );
}
