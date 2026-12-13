import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../authContext";
import AuthHero from "../components/AuthHero";
import { registerUser } from "../services/authService";

const Register = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState("");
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
    setMessage("");
    setError("");
    try {
      const data = await registerUser(formData);
      setMessage(`${data.message}. Taking you to log in…`);
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split">
      <AuthHero />
      <div className="auth-form-side">
      <section className="card auth-card">
        <h1>Create an account</h1>
        <p className="muted" style={{ marginTop: 0 }}>
          Track applications, find your skill gaps and plan what to learn next.
        </p>
        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>Full name</span>
            <input className="input" type="text" name="name" autoComplete="name" value={formData.name} onChange={handleChange} required />
          </label>
          <label className="field">
            <span>Email</span>
            <input className="input" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required />
          </label>
          <label className="field">
            <span>Password (at least 6 characters)</span>
            <input className="input" type="password" name="password" autoComplete="new-password" minLength={6} value={formData.password} onChange={handleChange} required />
          </label>
          <button type="submit" className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>
        {message && <div className="alert alert-success" role="status">{message}</div>}
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <p className="small" style={{ marginBottom: 0 }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
      </div>
    </div>
  );
};

export default Register;
