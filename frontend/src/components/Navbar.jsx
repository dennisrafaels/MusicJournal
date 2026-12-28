import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutGroup, motion } from 'motion/react';
import { Disc3, Home, Compass, BookOpen, User, LogIn, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isElectron } from '../api/client';

const NAV_ITEMS = [
  { to: '/', label: 'Home', Icon: Home, exact: true },
  { to: '/explore', label: 'Explore', Icon: Compass },
  { to: '/journal', label: 'Journal', Icon: BookOpen },
  { to: '/profile', label: 'Profile', Icon: User },
];

export default function Navbar() {
  const { user, apiStatus, logout } = useApp();
  const { pathname } = useLocation();
  const [hoveredPath, setHoveredPath] = useState(null);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Disc3 size={18} />
          </span>
          <span>Music Journal</span>
          {isElectron() && <span className="badge-electron">Electron Desktop</span>}
          <span
            className={`badge-api badge-api-${apiStatus}`}
            title="Railway Backend API Status (/api/health)"
          >
            {apiStatus === 'online'
              ? 'API Online'
              : apiStatus === 'offline'
                ? 'API Offline'
                : 'Checking API...'}
          </span>
        </Link>

        <LayoutGroup id="main-navbar">
          <nav
            className="nav-links"
            onMouseLeave={() => setHoveredPath(null)}
            aria-label="Main navigation"
          >
            {NAV_ITEMS.map(({ to, label, Icon, exact }) => {
              const isActive = exact
                ? pathname === to
                : pathname === to || pathname.startsWith(`${to}/`);
              const isHovered = hoveredPath === to && !isActive;

              return (
                <Link
                  key={to}
                  to={to}
                  className={`nav-link ${isActive ? 'active' : ''}`}
                  onMouseEnter={() => setHoveredPath(to)}
                  onFocus={() => setHoveredPath(to)}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="nav-hover-pill"
                      className="nav-hover-pill"
                      transition={{ type: 'spring', stiffness: 520, damping: 34 }}
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="nav-active-pill"
                      transition={{
                        type: 'spring',
                        stiffness: 460,
                        damping: 30,
                        mass: 0.85,
                      }}
                    />
                  )}
                  <motion.span
                    className="nav-link-content"
                    animate={
                      isActive
                        ? { scale: [1, 1.06, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <motion.span
                      className="nav-icon-wrap"
                      animate={
                        isActive
                          ? { scale: [1, 1.24, 1], rotate: [0, -10, 4, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <Icon size={16} />
                    </motion.span>
                    <span>{label}</span>
                  </motion.span>
                </Link>
              );
            })}
          </nav>
        </LayoutGroup>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="muted">{user.displayName || `@${user.username}`}</span>
              <button className="btn btn-sm" onClick={logout}>
                <LogOut size={14} />
                Logout
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-primary btn-sm">
              <LogIn size={14} />
              Login / Register
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
