import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { STATUSES, toDateInput } from "../utils/format";
import { PageHead } from "../components/ui";
import { SparkleIcon } from "../components/Icons";

const emptyForm = () => ({
  company: "",
  job: "",
  role: "",
  jobDetails: "",
  status: "applied",
  appliedOn: toDateInput(new Date()),
  eventLabel: "",
  eventDate: "",
  contactInfo: "",
});

const AddApplicationPage = () => {
  const [form, setForm] = useState(emptyForm);
  const [roles, setRoles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null); // { application, warning }
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/profile")
      .then((res) => setRoles(res.data.targetRoles || []))
      .catch(() => {});
  }, []);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    setSaving(true);
    try {
      const res = await api.post("/applications", {
        company: form.company,
        job: form.job,
        role: form.role,
        jobDetails: form.jobDetails,
        status: form.status,
        appliedOn: form.appliedOn,
        contactInfo: form.contactInfo,
        nextEvent: form.eventDate
          ? { label: form.eventLabel, date: new Date(form.eventDate).toISOString() }
          : undefined,
      });
      setResult(res.data);
      setForm(emptyForm());
    } catch (err) {
      setError(getErrorMessage(err, "Could not add the application."));
    } finally {
      setSaving(false);
    }
  };

  const showEvent = form.status === "online_test" || form.status === "interview";

  return (
    <div className="container" style={{ maxWidth: 760 }}>
      <PageHead title="Add an application" subtitle="Paste the job description. The AI pulls out the skills it asks for and updates your readiness." />
      <section className="card animate-in" style={{ "--i": 1 }}>
        <form onSubmit={handleSubmit}>
          <div className="row">
            <label className="field grow">
              <span>Company</span>
              <input className="input" value={form.company} onChange={set("company")} required />
            </label>
            <label className="field grow">
              <span>Job title</span>
              <input className="input" value={form.job} onChange={set("job")} placeholder="e.g. SDE intern" required />
            </label>
          </div>

          <div className="row">
            <label className="field grow">
              <span>Target role</span>
              {roles.length ? (
                <select className="select" value={form.role} onChange={set("role")}>
                  <option value="">None</option>
                  {roles.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              ) : (
                <input className="input" value={form.role} onChange={set("role")} placeholder="Add target roles on your profile" />
              )}
            </label>
            <label className="field grow">
              <span>Stage</span>
              <select className="select" value={form.status} onChange={set("status")}>
                {STATUSES.filter((s) => s.key !== "rejected").map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </label>
            <label className="field" style={{ width: 170 }}>
              <span>Applied on</span>
              <input className="input" type="date" value={form.appliedOn} onChange={set("appliedOn")} />
            </label>
          </div>

          {showEvent && (
            <div className="row">
              <label className="field grow">
                <span>Next event</span>
                <input className="input" value={form.eventLabel} onChange={set("eventLabel")} placeholder="e.g. Round 1" />
              </label>
              <label className="field grow">
                <span>Date and time</span>
                <input className="input" type="datetime-local" value={form.eventDate} onChange={set("eventDate")} />
              </label>
            </div>
          )}

          <label className="field">
            <span>Job description</span>
            <textarea
              className="textarea"
              value={form.jobDetails}
              onChange={set("jobDetails")}
              placeholder="Paste the full job description. The AI reads it to find the skills it asks for."
              required
            />
          </label>

          <label className="field">
            <span>Contact (optional)</span>
            <input className="input" value={form.contactInfo} onChange={set("contactInfo")} placeholder="Recruiter name, email or phone" />
          </label>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <SparkleIcon size={16} /> {saving ? "Saving and reading the job description…" : "Add application"}
          </button>
        </form>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {result && (
          <div className={`alert ${result.warning ? "alert-warning" : "alert-success"}`} role="status">
            <span>
              Added {result.application.company}.{" "}
              {result.warning ||
                (result.application.requiredSkills?.length
                  ? `Found ${result.application.requiredSkills.length} skills in the job description.`
                  : "")}{" "}
              <Link to="/">View the board</Link> · <Link to="/readiness">See readiness</Link>
            </span>
          </div>
        )}
      </section>
    </div>
  );
};

export default AddApplicationPage;
