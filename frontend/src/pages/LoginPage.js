import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../authContext";
import AuthHero from "../components/AuthHero";
import { loginUser } from "../services/authService";

const LoginPage = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const data = await loginUser(formData);
      login({
        email: data.email,
        userId: data.userId,
        username: data.username,
        token: data.token,
      });
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid email or password");
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <AuthHero />
      <div className="auth-form-side">
      <section className="card auth-card">
        <h1>Welcome back</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Log in to track your applications and job readiness.
        </p>
        <p className="muted small">
          The server may take up to a minute to wake up on the first request.
        </p>
        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required />
          </label>
          <label className="field">
            <span>Password</span>
            <input className="input" type="password" name="password" autoComplete="current-password" value={formData.password} onChange={handleChange} required />
          </label>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} disabled={loading}>
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <p className="small" style={{ marginBottom: 0 }}>
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </section>
      </div>
    </div>
  );
};

export default LoginPage;
