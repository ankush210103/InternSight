import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import ApplicationModal from "../components/ApplicationModal";
import { BellIcon, SparkleIcon } from "../components/Icons";
import { ago, daysFromToday, relativeDay, shortDate, statusLabel, timeOfDay } from "../utils/format";

const BOARD_COLUMNS = ["applied", "online_test", "interview", "offer"];

// Second line of a card, depending on its stage
function cardSubtitle(app) {
  const ev = app.nextEvent?.date ? app.nextEvent : null;
  switch (app.status) {
    case "online_test":
      return ev ? `${ev.label || "Test"} on ${shortDate(ev.date)}` : app.job;
    case "interview":
      return ev ? `${ev.label || "Interview"} · ${relativeDay(ev.date)}` : app.job;
    case "offer":
      return "Offer received";
    default:
      return `${app.job} · ${ago(app.appliedOn || app.createdAt)}`;
  }
}

function reminderText(r) {
  if (r.type === "followUp") {
    const days = Math.max(1, -daysFromToday(r.appliedOn)); // same day count as the card
    return `Follow up with ${r.company}, applied ${days} day${days === 1 ? "" : "s"} ago`;
  }
  const what = r.label || statusLabel(r.status).toLowerCase();
  return `${r.company} ${what} ${relativeDay(r.date)}, ${timeOfDay(r.date)}`;
}

const HomePage = () => {
  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [dragId, setDragId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [openApp, setOpenApp] = useState(null); // { app, action }

  const load = useCallback(async () => {
    try {
      setError("");
      const [apps, sum] = await Promise.all([
        api.get("/applications"),
        api.get("/applications/summary"),
      ]);
      setApplications(apps.data);
      setSummary(sum.data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your applications."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refreshSummary = async () => {
    try {
      setSummary((await api.get("/applications/summary")).data);
    } catch {
      // the board still works without fresh stats
    }
  };

  const moveTo = async (id, status) => {
    const app = applications.find((a) => a._id === id);
    if (!app || app.status === status) return;

    // Optimistic update, rolled back if the server refuses
    const previous = applications;
    setApplications((list) => list.map((a) => (a._id === id ? { ...a, status } : a)));
    try {
      const res = await api.patch(`/applications/${id}/status`, { status });
      setApplications((list) => list.map((a) => (a._id === id ? res.data : a)));
      refreshSummary();
    } catch (err) {
      setApplications(previous);
      setError(getErrorMessage(err, "Could not move that application."));
    }
  };

  const handleSaved = (updated) => {
    setApplications((list) => list.map((a) => (a._id === updated._id ? updated : a)));
    setOpenApp((o) => (o ? { ...o, app: updated } : o));
    refreshSummary();
  };

  const handleDeleted = (id) => {
    setApplications((list) => list.filter((a) => a._id !== id));
    setOpenApp(null);
    refreshSummary();
  };

  const dropProps = (status) => ({
    onDragOver: (e) => {
      e.preventDefault();
      setDropTarget(status);
    },
    onDragLeave: () => setDropTarget((t) => (t === status ? null : t)),
    onDrop: (e) => {
      e.preventDefault();
      const id = e.dataTransfer.getData("text/plain");
      setDropTarget(null);
      setDragId(null);
      if (id) moveTo(id, status);
    },
  });

  const renderCard = (app) => (
    <div
      key={app._id}
      role="button"
      tabIndex={0}
      className={`kcard kcard-${app.status} ${dragId === app._id ? "dragging" : ""}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", app._id);
        e.dataTransfer.effectAllowed = "move";
        setDragId(app._id);
      }}
      onDragEnd={() => {
        setDragId(null);
        setDropTarget(null);
      }}
      onClick={() => setOpenApp({ app })}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setOpenApp({ app });
        }
      }}
      aria-label={`${app.company}, ${statusLabel(app.status)}. Open details`}
    >
      <div className="kcard-title">{app.company}</div>
      <div className={`kcard-sub ${app.status === "offer" ? "offer" : ""}`}>{cardSubtitle(app)}</div>
      {app.status === "interview" && (
        <button
          type="button"
          className="btn btn-sm"
          style={{ marginTop: 8 }}
          onClick={(e) => {
            e.stopPropagation();
            setOpenApp({ app, action: "interviewPrep" });
          }}
        >
          <SparkleIcon size={15} /> Prep tips
        </button>
      )}
    </div>
  );

  if (loading) return <div className="container"><p className="empty">Loading…</p></div>;

  const rejected = applications.filter((a) => a.status === "rejected");

  return (
    <div className="container">
      {summary && (
        <div className="stats">
          <div className="stat">
            <div className="stat-label">Total applied</div>
            <div className="stat-value">{summary.total}</div>
          </div>
          <div className="stat">
            <div className="stat-label">This week</div>
            <div className="stat-value">{summary.thisWeek}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Response rate</div>
            <div className="stat-value">{summary.responseRate}%</div>
          </div>
          <div className="stat">
            <div className="stat-label">Interviews</div>
            <div className="stat-value">{summary.interviews}</div>
          </div>
        </div>
      )}

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {summary?.reminders?.length > 0 && (
        <div className="alert alert-warning" role="status">
          <BellIcon />
          <span>{summary.reminders.map(reminderText).join(" · ")}</span>
        </div>
      )}

      {applications.length === 0 ? (
        <div className="card empty">
          <p>No applications yet.</p>
          <Link to="/add" className="btn btn-primary">Add your first application</Link>
        </div>
      ) : (
        <>
          <div className="board">
            {BOARD_COLUMNS.map((status) => {
              const items = applications.filter((a) => a.status === status);
              return (
                <section
                  key={status}
                  className={`column ${dropTarget === status ? "drop-target" : ""}`}
                  aria-label={statusLabel(status)}
                  {...dropProps(status)}
                >
                  <div className="column-head">
                    <span>{statusLabel(status)}</span>
                    <span className="count">{items.length}</span>
                  </div>
                  {items.map(renderCard)}
                </section>
              );
            })}
          </div>

          <p className="muted small">
            Drag a card to move it between stages, or open it to change its stage. Rejected
            applications go into a collapsed list below the board.
          </p>

          <details
            className={`rejected-list ${dropTarget === "rejected" ? "drop-target" : ""}`}
            {...dropProps("rejected")}
          >
            <summary>Rejected ({rejected.length}) · drop a card here to reject it</summary>
            <div className="row" style={{ marginTop: 12, alignItems: "stretch" }}>
              {rejected.length === 0 && <span className="muted small">Nothing here.</span>}
              {rejected.map((app) => (
                <div key={app._id} style={{ width: 240 }}>{renderCard(app)}</div>
              ))}
            </div>
          </details>
        </>
      )}

      {openApp && (
        <ApplicationModal
          application={openApp.app}
          initialAction={openApp.action}
          onClose={() => setOpenApp(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
};

export default HomePage;
