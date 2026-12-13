import React, { useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../services/api";
import { SparkleIcon } from "./Icons";
import { CompanyAvatar } from "./ui";
import { STATUSES, shortDate, statusLabel, toDateInput, toLocalInput } from "../utils/format";

const STAGE_BADGE = {
  applied: ["var(--applied-soft)", "var(--applied)"],
  online_test: ["var(--test-soft)", "#b45309"],
  interview: ["var(--interview-soft)", "var(--interview)"],
  offer: ["var(--offer-soft)", "var(--green)"],
  rejected: ["var(--rejected-soft)", "var(--red)"],
};

const AI_ACTIONS = {
  skillAnalysis: { label: "Skill gap analysis", loading: "Comparing the job with your skills…" },
  skillRecommendations: { label: "Course recommendations", loading: "Finding courses for your missing skills…" },
  interviewPrep: { label: "Interview prep", loading: "Collecting interview prep resources…" },
};

const listOrNone = (items) => (items?.length ? items.join(", ") : "None");

const AiResult = ({ action, data }) => {
  if (action === "skillAnalysis") {
    return (
      <div className="ai-item">
        <p><strong>You have:</strong> {listOrNone(data.matchedSkills)}</p>
        <p><strong>Improve:</strong> {listOrNone(data.improveSkills)}</p>
        <p><strong>Missing:</strong> {listOrNone(data.missingSkills)}</p>
      </div>
    );
  }
  if (action === "skillRecommendations") {
    const list = data.skillRecommendations || [];
    if (list.length === 0) return <p>You already have every skill this job asks for. 🎉</p>;
    return list.map((r, i) => (
      <div key={i} className="ai-item">
        <strong>{r.skill}</strong>
        <p>{r.courseName} · <span className="muted">{r.provider}</span></p>
        <p className="small">{r.description}</p>
      </div>
    ));
  }
  return (data.recommendations || []).map((r, i) => (
    <div key={i} className="ai-item">
      <strong>{r.platformName}</strong> <span className="muted small">· {r.category}</span>
      <p className="small">{r.focus}</p>
      {/^https?:\/\//.test(r.url || "") && (
        <a href={r.url} target="_blank" rel="noopener noreferrer" className="small">{r.url}</a>
      )}
    </div>
  ));
};

const ApplicationModal = ({ application, initialAction, onClose, onSaved, onDeleted }) => {
  const [form, setForm] = useState(() => ({
    status: application.status,
    role: application.role || "",
    eventLabel: application.nextEvent?.label || "",
    eventDate: toLocalInput(application.nextEvent?.date),
    followUpOn: toDateInput(application.followUpOn),
    notes: application.notes || "",
  }));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [ai, setAi] = useState(null); // { action, loading, data, error }
  const closeRef = useRef(null);

  // Close on Escape; focus the dialog once when it opens.
  // onClose is read through a ref so a new function each render doesn't re-run this.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const runAi = async (action) => {
    setAi({ action, loading: true });
    try {
      const res = await api.post(`/applications/${action}`, { applicationId: application._id });
      setAi({ action, data: res.data });
    } catch (err) {
      setAi({ action, error: getErrorMessage(err, "The AI request failed.") });
    }
  };

  // Run the action the card asked for (e.g. "Prep tips") once, on open
  const initialRun = useRef(false);
  useEffect(() => {
    if (initialAction && !initialRun.current) {
      initialRun.current = true;
      runAi(initialAction);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAction]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await api.put(`/applications/${application._id}`, {
        status: form.status,
        role: form.role,
        notes: form.notes,
        followUpOn: form.followUpOn || null,
        nextEvent: form.eventDate
          ? { label: form.eventLabel, date: new Date(form.eventDate).toISOString() }
          : null,
      });
      onSaved(res.data);
      setMessage("Saved.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save changes."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete your ${application.company} application?`)) return;
    try {
      await api.delete(`/applications/${application._id}`);
      onDeleted(application._id);
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the application."));
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="app-modal-title">
        <button ref={closeRef} className="modal-close" onClick={onClose} aria-label="Close">×</button>

        <div className="row" style={{ gap: 14, marginBottom: 16, paddingRight: 40 }}>
          <CompanyAvatar name={application.company} />
          <div style={{ flex: 1 }}>
            <h2 id="app-modal-title" style={{ margin: 0 }}>{application.company}</h2>
            <div className="muted">
              {application.job}
              {application.appliedOn && ` · applied ${shortDate(application.appliedOn)}`}
            </div>
          </div>
          <span
            className="badge"
            style={{ background: STAGE_BADGE[application.status][0], color: STAGE_BADGE[application.status][1] }}
          >
            {statusLabel(application.status)}
          </span>
        </div>

        {application.requiredSkills?.length > 0 && (
          <div className="chips" style={{ marginBottom: 16 }} aria-label="Skills this job asks for">
            {application.requiredSkills.map((s) => (
              <span key={s.key} className="chip chip-grey">
                {s.name}
                {s.strong ? " · strong" : ""}
              </span>
            ))}
          </div>
        )}

        <div className="row" style={{ marginBottom: 8 }}>
          {Object.entries(AI_ACTIONS).map(([key, a]) => (
            <button
              key={key}
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => runAi(key)}
              disabled={ai?.loading}
            >
              <SparkleIcon size={15} /> {a.label}
            </button>
          ))}
        </div>
        {ai && (
          <div className="ai-results" aria-live="polite">
            {ai.loading && <p className="muted">{AI_ACTIONS[ai.action].loading}</p>}
            {ai.error && <div className="alert alert-error">{ai.error}</div>}
            {ai.data && <AiResult action={ai.action} data={ai.data} />}
          </div>
        )}

        <form onSubmit={save} style={{ marginTop: 20 }}>
          <div className="row">
            <label className="field grow">
              <span>Stage</span>
              <select className="select" value={form.status} onChange={set("status")}>
                {STATUSES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </label>
            <label className="field grow">
              <span>Target role</span>
              <input className="input" value={form.role} onChange={set("role")} placeholder="e.g. SDE-1" />
            </label>
          </div>
          <div className="row">
            <label className="field grow">
              <span>Next event</span>
              <input
                className="input"
                value={form.eventLabel}
                onChange={set("eventLabel")}
                placeholder="e.g. Round 1, Online test"
              />
            </label>
            <label className="field grow">
              <span>Date and time</span>
              <input className="input" type="datetime-local" value={form.eventDate} onChange={set("eventDate")} />
            </label>
          </div>
          {form.status === "applied" && (
            <label className="field">
              <span>Remind me to follow up on</span>
              <input className="input" type="date" value={form.followUpOn} onChange={set("followUpOn")} />
            </label>
          )}
          <label className="field">
            <span>Notes</span>
            <textarea className="textarea" style={{ minHeight: 70 }} value={form.notes} onChange={set("notes")} />
          </label>

          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {message && <div className="alert alert-success" role="status">{message}</div>}

          <div className="row" style={{ justifyContent: "space-between" }}>
            <button type="button" className="btn btn-danger" onClick={remove}>Delete application</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>

        <details style={{ marginTop: 20 }}>
          <summary className="muted">Job description</summary>
          <div className="job-details" style={{ marginTop: 8 }}>{application.jobDetails}</div>
        </details>
      </div>
    </div>
  );
};

export default ApplicationModal;
