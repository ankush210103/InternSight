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
import "./App.css";

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar" aria-label="Main">
      <Link to="/" className="navbar-brand">
        InternSight
      </Link>
      <div className="navbar-links">
        {user ? (
          <>
            <NavLink to="/" end>
              Applications
            </NavLink>
            <NavLink to="/profile">Profile</NavLink>
            <NavLink to="/readiness">Readiness</NavLink>
            <NavLink to="/add">Add</NavLink>
            <button type="button" className="btn btn-sm" onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </div>
    </nav>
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
