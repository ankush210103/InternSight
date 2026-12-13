import React from "react";
import {
  BrowserRouter as Router,
  Route,
  Routes,
  Link,
  NavLink,
  Navigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./authContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import HomePage from "./pages/HomePage";
import ProfilePage from "./pages/ProfilePage";
import AddApplicationPage from "./pages/AddApplication";
import ReadinessPage from "./pages/ReadinessPage";
import {
  LayoutIcon,
  LogoutIcon,
  PlusIcon,
  TargetIcon,
  UserIcon,
  ZapIcon,
} from "./components/Icons";
import { initials } from "./utils/format";
import "./App.css";

const NAV_ITEMS = [
  { to: "/", label: "Applications", Icon: LayoutIcon, end: true },
  { to: "/profile", label: "Profile", Icon: UserIcon },
  { to: "/readiness", label: "Readiness", Icon: TargetIcon },
  { to: "/add", label: "Add", Icon: PlusIcon },
];

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <header className="navbar-shell">
      <nav className="navbar" aria-label="Main">
        <Link to="/" className="navbar-brand">
          <span className="brand-mark">
            <ZapIcon size={18} />
          </span>
          <span className="brand-text">InternSight</span>
        </Link>
        <div className="navbar-links">
          {user ? (
            <>
              {NAV_ITEMS.map(({ to, label, Icon, end }) => (
                <NavLink key={to} to={to} end={end} aria-label={label}>
                  <Icon size={17} />
                  <span className="nav-label">{label}</span>
                </NavLink>
              ))}
              <span className="nav-user">
                <span className="user-avatar" title={user.username} aria-hidden="true">
                  {initials(user.username || user.email)}
                </span>
                <button type="button" className="btn btn-sm" onClick={logout}>
                  <LogoutIcon size={15} /> Log out
                </button>
              </span>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register" className="btn btn-primary btn-sm">
                Get started
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

// Sends logged-out visitors to the login page
const Protected = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
};

const App = () => (
  <AuthProvider>
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Protected><HomePage /></Protected>} />
        <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
        <Route path="/readiness" element={<Protected><ReadinessPage /></Protected>} />
        <Route path="/add" element={<Protected><AddApplicationPage /></Protected>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        {/* Old addresses */}
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="/addApplication" element={<Navigate to="/add" replace />} />
        <Route path="/skillsProgress" element={<Navigate to="/readiness" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  </AuthProvider>
);

export default App;
