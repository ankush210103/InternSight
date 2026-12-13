import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { SparkleIcon } from "../components/Icons";
import { shortDate } from "../utils/format";

/* ---------- One roadmap with saved checkboxes ---------- */
const RoadmapCard = ({ roadmap, onChange, onDelete }) => {
  const [error, setError] = useState("");
  const done = roadmap.steps.filter((s) => s.done).length;
  const nextStep = roadmap.steps.find((s) => !s.done);

  const toggle = async (step) => {
    setError("");
    // Optimistic: flip immediately, roll back on failure
    const flipped = {
      ...roadmap,
      steps: roadmap.steps.map((s) => (s._id === step._id ? { ...s, done: !s.done } : s)),
    };
    onChange(flipped);
    try {
      const res = await api.patch(`/roadmaps/${roadmap._id}/steps/${step._id}`, { done: !step.done });
      onChange(res.data);
    } catch (err) {
      onChange(roadmap);
      setError(getErrorMessage(err, "Could not save that step."));
    }
  };

  return (
    <section className="card">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>Learning roadmap · {roadmap.skill}</h3>
        <span className="badge">{done} of {roadmap.steps.length} done</span>
      </div>
      <ul className="steps">
        {roadmap.steps.map((step) => (
          <li key={step._id}>
            <label>
              <input type="checkbox" checked={step.done} onChange={() => toggle(step)} />
              <span className={step.done ? "done" : ""}>
                {step.title}
                {step === nextStep && step.dueDate && (
                  <span className="muted"> · due {shortDate(step.dueDate)}</span>
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <button type="button" className="btn-link small" onClick={() => onDelete(roadmap)}>
        Remove roadmap
      </button>
    </section>
  );
};

/* ---------- Page ---------- */
const ReadinessPage = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [analysing, setAnalysing] = useState(false);
  const [generating, setGenerating] = useState(null); // skill name
  const analysedOnce = useRef(false);

  const load = useCallback(async () => {
    try {
      setData((await api.get("/readiness")).data);
      return true;
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your readiness."));
      return false;
    }
  }, []);

  // Older applications have no extracted skills yet: analyse them in batches
  const analysePending = useCallback(async () => {
    setAnalysing(true);
    try {
      let remaining = 1;
      while (remaining > 0) {
        const res = await api.post("/applications/extract-skills");
        remaining = res.data.remaining;
        if (res.data.processed === 0) break;
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not analyse some job descriptions."));
    } finally {
      setAnalysing(false);
      await load();
    }
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (data?.pending > 0 && !analysedOnce.current) {
      analysedOnce.current = true;
      analysePending();
    }
  }, [data, analysePending]);

  const generate = async (skill) => {
    setGenerating(skill);
    setError("");
    try {
      await api.post("/roadmaps", { skill });
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not generate a roadmap."));
    } finally {
      setGenerating(null);
    }
  };

  const updateRoadmap = (updated) =>
    setData((d) => ({ ...d, roadmaps: d.roadmaps.map((r) => (r._id === updated._id ? updated : r)) }));

  const deleteRoadmap = async (roadmap) => {
    if (!window.confirm(`Remove the ${roadmap.skill} roadmap?`)) return;
    try {
      await api.delete(`/roadmaps/${roadmap._id}`);
      await load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not remove the roadmap."));
    }
  };

  if (!data) {
    return (
      <div className="container">
        {error ? <div className="alert alert-error" role="alert">{error}</div> : <p className="empty">Loading…</p>}
      </div>
    );
  }

  const { roles, overall, jobsAnalysed, topMissing, roadmaps } = data;
  const statCards = roles.length ? roles : [{ role: "Overall", ...overall }];
  const nextSkill = topMissing.find((m) => !m.hasRoadmap);

  return (
    <div className="container">
      <h2 className="page-title">Job readiness</h2>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {analysing && (
        <div className="alert alert-info" role="status">
          <SparkleIcon /> Reading the job descriptions of your older applications…
        </div>
      )}

      <div className="stats" style={{ marginTop: 0 }}>
        {statCards.map((r) => (
          <div className="stat" key={r.role}>
            <div className="stat-label">{r.role} readiness</div>
            <div className="stat-value">{r.percent === null ? "–" : `${r.percent}%`}</div>
            {r.percent === null && (
              <div className="stat-note">
                {roles.length ? "No saved jobs for this role yet" : "Save some jobs to see this"}
              </div>
            )}
          </div>
        ))}
        <div className="stat">
          <div className="stat-label">Saved jobs analysed</div>
          <div className="stat-value">{jobsAnalysed}</div>
        </div>
      </div>
      {roles.length === 0 && (
        <p className="muted small">
          Tip: add target roles on your <Link to="/profile">profile</Link> and pick a role when you save a job to see readiness per role.
        </p>
      )}

      <div className="stack">
        <section className="card">
          <h3>Top missing skills</h3>
          {topMissing.length === 0 ? (
            <p className="muted">
              {jobsAnalysed === 0 ? (
                <>No jobs analysed yet. <Link to="/add">Save a job</Link> to find your skill gaps.</>
              ) : (
                "You have every skill your saved jobs ask for. 🎉"
              )}
            </p>
          ) : (
            <>
              <div className="skill-bars">
                {topMissing.map((m, i) => {
                  const pct = Math.round((m.count / Math.max(jobsAnalysed, 1)) * 100);
                  return (
                    <React.Fragment key={m.key}>
                      <span>{m.skill}</span>
                      <div
                        className="bar bar-thin"
                        role="img"
                        aria-label={`${m.skill}: asked for by ${m.count} of ${jobsAnalysed} jobs`}
                      >
                        <div style={{ width: `${pct}%`, background: i === 0 ? "var(--red)" : "var(--amber)" }} />
                      </div>
                      <span className="muted">{m.count} of {jobsAnalysed}</span>
                      {m.hasRoadmap ? (
                        <span className="muted small">Roadmap added</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => generate(m.skill)}
                          disabled={!!generating}
                        >
                          {generating === m.skill ? "Generating…" : "Roadmap"}
                        </button>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              <p className="muted" style={{ marginBottom: 0 }}>
                Share of your saved job descriptions that ask for each skill.
              </p>
            </>
          )}
        </section>

        {roadmaps.map((r) => (
          <RoadmapCard key={r._id} roadmap={r} onChange={updateRoadmap} onDelete={deleteRoadmap} />
        ))}

        {nextSkill && (
          <button type="button" className="btn" onClick={() => generate(nextSkill.skill)} disabled={!!generating}>
            <SparkleIcon />
            {generating === nextSkill.skill ? `Generating roadmap for ${nextSkill.skill}…` : `Generate roadmap for ${nextSkill.skill}`}
          </button>
        )}
      </div>
    </div>
  );
};

export default ReadinessPage;
