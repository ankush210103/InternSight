import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { BriefcaseIcon, MapIcon, SparkleIcon, TargetIcon } from "../components/Icons";
import { PageHead, ProgressRing, Skeleton, StatCard } from "../components/ui";
import { shortDate } from "../utils/format";

const ringNote = (percent) =>
  percent === null ? "" : percent >= 75 ? "Interview ready" : percent >= 50 ? "Getting close" : "Room to grow";

/* ---------- One roadmap with saved checkboxes ---------- */
const RoadmapCard = ({ roadmap, onChange, onDelete, index }) => {
  const [error, setError] = useState("");
  const done = roadmap.steps.filter((s) => s.done).length;
  const total = roadmap.steps.length;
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
    <section className="card animate-in" style={{ "--i": index }}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <div className="card-title" style={{ margin: 0 }}>
          <span className="icon-badge" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}><MapIcon size={17} /></span>
          Learning roadmap · {roadmap.skill}
        </div>
        <span className={`badge ${done === total ? "badge-green" : ""}`}>
          {done === total ? "Completed 🎉" : `${done} of ${total} done`}
        </span>
      </div>
      <div className="bar bar-thin strength-bar" style={{ marginBottom: 14 }} aria-hidden="true">
        <div style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <ul className="steps">
        {roadmap.steps.map((step) => (
          <li key={step._id}>
            <label>
              <input type="checkbox" checked={step.done} onChange={() => toggle(step)} />
              <span className={step.done ? "done" : ""}>
                {step.title}
                {step === nextStep && step.dueDate && <span className="due-pill">due {shortDate(step.dueDate)}</span>}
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

  const head = (
    <PageHead title="Job readiness" subtitle="How close you are to the jobs you want, and what to learn next." />
  );

  if (!data) {
    return (
      <div className="container">
        {head}
        {error ? (
          <div className="alert alert-error" role="alert">{error}</div>
        ) : (
          <div className="stack">
            <div className="stats">
              {[0, 1, 2].map((i) => <div key={i} className="stat"><Skeleton height={92} /></div>)}
            </div>
            <div className="card"><Skeleton height={20} width="30%" /><Skeleton height={120} style={{ marginTop: 18 }} /></div>
          </div>
        )}
      </div>
    );
  }

  const { roles, overall, jobsAnalysed, topMissing, roadmaps } = data;
  const ringCards = roles.length ? roles : [{ role: "Overall", ...overall }];
  const nextSkill = topMissing.find((m) => !m.hasRoadmap);

  return (
    <div className="container">
      {head}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {analysing && (
        <div className="alert alert-info" role="status">
          <SparkleIcon /> Reading the job descriptions of your older applications…
        </div>
      )}

      <div className="stats">
        {ringCards.map((r, i) => (
          <div className="stat animate-in" key={r.role} style={{ "--i": i, "--accent-soft": "#f0eaff" }}>
            <div className="readiness-card">
              <ProgressRing percent={r.percent} label={`${r.role} readiness: ${r.percent ?? "no data"}%`} />
              <div style={{ position: "relative", zIndex: 1 }}>
                <div className="stat-label">{r.role} readiness</div>
                <div style={{ fontWeight: 650, marginTop: 4 }}>
                  {r.percent === null
                    ? roles.length ? "No saved jobs yet" : "Save some jobs"
                    : ringNote(r.percent)}
                </div>
                {r.jobs > 0 && <div className="stat-note">{r.jobs} job{r.jobs === 1 ? "" : "s"} analysed</div>}
              </div>
            </div>
          </div>
        ))}
        <StatCard
          index={ringCards.length}
          label="Saved jobs analysed"
          value={jobsAnalysed}
          icon={<BriefcaseIcon />}
          color="#2563eb"
          soft="#e8f0fe"
        />
      </div>
      {roles.length === 0 && (
        <p className="muted small">
          Tip: add target roles on your <Link to="/profile">profile</Link> and pick a role when you save a job to see readiness per role.
        </p>
      )}

      <div className="stack">
        <section className="card animate-in" style={{ "--i": 4 }}>
          <div className="card-title">
            <span className="icon-badge" style={{ background: "#fdecec", color: "#dc2626" }}><TargetIcon size={17} /></span>
            Top missing skills
          </div>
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
                  const fill =
                    i === 0
                      ? "linear-gradient(90deg, #ef4444, #f97316)"
                      : "linear-gradient(90deg, #f59e0b, #fbbf24)";
                  return (
                    <React.Fragment key={m.key}>
                      <span style={{ fontWeight: 550 }}>
                        <span className="skill-rank" style={i === 0 ? { background: "#fdecec", color: "#dc2626" } : undefined}>{i + 1}</span>
                        {m.skill}
                      </span>
                      <div className="bar bar-thin" role="img" aria-label={`${m.skill}: asked for by ${m.count} of ${jobsAnalysed} jobs`}>
                        <div style={{ width: `${pct}%`, background: fill, animationDelay: `${i * 90}ms` }} />
                      </div>
                      <span className="muted small">{m.count} of {jobsAnalysed}</span>
                      {m.hasRoadmap ? (
                        <span className="badge badge-green">Roadmap ✓</span>
                      ) : (
                        <button type="button" className="btn btn-soft btn-sm" onClick={() => generate(m.skill)} disabled={!!generating}>
                          <SparkleIcon size={14} /> {generating === m.skill ? "Generating…" : "Roadmap"}
                        </button>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
              <p className="muted small" style={{ marginBottom: 0, marginTop: 16 }}>
                Share of your saved job descriptions that ask for each skill.
              </p>
            </>
          )}
        </section>

        {roadmaps.map((r, i) => (
          <RoadmapCard key={r._id} roadmap={r} index={i + 5} onChange={updateRoadmap} onDelete={deleteRoadmap} />
        ))}

        {nextSkill && (
          <button type="button" className="btn btn-primary" onClick={() => generate(nextSkill.skill)} disabled={!!generating}>
            <SparkleIcon />
            {generating === nextSkill.skill ? `Generating roadmap for ${nextSkill.skill}…` : `Generate roadmap for ${nextSkill.skill}`}
          </button>
        )}
      </div>
    </div>
  );
};

export default ReadinessPage;
