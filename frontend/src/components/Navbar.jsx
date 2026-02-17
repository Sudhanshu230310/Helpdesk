import React from 'react';
import { useAuth } from '../AuthContext';

const Navbar = ({ title }) => {
  const { user, logout } = useAuth();
  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <div className="logo-circle">IIT</div>
        <div className="logo-text">
          <span className="logo-title">IIT Ropar Helpdesk</span>
          <span className="logo-subtitle">{title}</span>
        </div>
      </div>
      {user && (
        <div className="navbar-right">
          <div className="avatar-circle">{initial}</div>
          <span className="navbar-name">{user.name}</span>
          <button className="btn-outline" onClick={logout}>
            Logout
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

