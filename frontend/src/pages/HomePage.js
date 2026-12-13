import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../authContext";
import ApplicationModal from "../components/ApplicationModal";
import {
  BellIcon,
  BriefcaseIcon,
  CalendarIcon,
  MessageIcon,
  PlusIcon,
  SparkleIcon,
  TrendingUpIcon,
} from "../components/Icons";
import { CompanyAvatar, PageHead, Skeleton, StatCard } from "../components/ui";
import { ago, daysFromToday, relativeDay, shortDate, statusLabel, timeOfDay } from "../utils/format";

const BOARD_COLUMNS = ["applied", "online_test", "interview", "offer"];

const STAGE_VARS = {
  applied: "var(--applied)",
  online_test: "var(--test)",
  interview: "var(--interview)",
  offer: "var(--offer)",
  rejected: "var(--rejected)",
};

// Second line of a card, depending on its stage
function cardSubtitle(app) {
  const ev = app.nextEvent?.date ? app.nextEvent : null;
  switch (app.status) {
    case "online_test":
      return ev ? `${ev.label || "Test"} on ${shortDate(ev.date)}` : app.job;
    case "interview":
      return ev ? `${ev.label || "Interview"} · ${relativeDay(ev.date)}` : app.job;
    case "offer":
      return "Offer received 🎉";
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

const BoardSkeleton = () => (
  <>
    <div className="stats">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="stat"><Skeleton height={14} width="50%" /><Skeleton height={30} width="35%" style={{ marginTop: 14 }} /></div>
      ))}
    </div>
    <div className="board">
      {BOARD_COLUMNS.map((s) => (
        <div key={s} className={`column stage-${s}`}>
          <Skeleton height={16} width="45%" style={{ marginBottom: 16 }} />
          <Skeleton height={64} style={{ marginBottom: 12 }} />
          <Skeleton height={64} />
        </div>
      ))}
    </div>
  </>
);

const HomePage = () => {
  const { user } = useAuth();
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
      className={`kcard ${dragId === app._id ? "dragging" : ""}`}
      style={{ "--stage": STAGE_VARS[app.status] }}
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
      <div className="kcard-head">
        <CompanyAvatar name={app.company} />
        <div style={{ minWidth: 0 }}>
          <div className="kcard-title">{app.company}</div>
          <div className={`kcard-sub ${app.status === "offer" ? "offer" : ""}`}>{cardSubtitle(app)}</div>
        </div>
      </div>
      {(app.role || app.status === "interview") && (
        <div className="kcard-meta">
          {app.role && <span className="chip chip-grey" style={{ padding: "2px 10px", fontSize: 12.5 }}>{app.role}</span>}
          {app.status === "interview" && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={(e) => {
                e.stopPropagation();
                setOpenApp({ app, action: "interviewPrep" });
              }}
            >
              <SparkleIcon size={14} /> Prep tips
            </button>
          )}
        </div>
      )}
    </div>
  );

  const firstName = (user?.username || "").split(" ")[0];
  const rejected = applications.filter((a) => a.status === "rejected");

  return (
    <div className="container">
      <PageHead
        title={firstName ? `Welcome back, ${firstName} 👋` : "Your applications"}
        subtitle="Here's where every application stands, and what needs doing next."
      >
        <Link to="/add" className="btn btn-primary">
          <PlusIcon size={17} /> Add application
        </Link>
      </PageHead>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading ? (
        <BoardSkeleton />
      ) : (
        <>
          {summary && (
            <div className="stats stats-compact">
              <StatCard index={0} label="Total applied" value={summary.total} icon={<BriefcaseIcon />} color="#2563eb" soft="#e8f0fe" />
              <StatCard index={1} label="This week" value={summary.thisWeek} icon={<CalendarIcon />} color="#0e7490" soft="#e0f7fb" />
              <StatCard index={2} label="Response rate" value={summary.responseRate} suffix="%" icon={<TrendingUpIcon />} color="#0f8a5f" soft="#e3f8f0" />
              <StatCard index={3} label="Interviews" value={summary.interviews} icon={<MessageIcon />} color="#6d4aff" soft="#f0eaff" />
            </div>
          )}

          {summary?.reminders?.length > 0 && (
            <div className="alert alert-warning" role="status">
              <BellIcon />
              <span>{summary.reminders.map(reminderText).join(" · ")}</span>
            </div>
          )}

          {applications.length === 0 ? (
            <div className="card empty animate-in">
              <div className="empty-icon"><BriefcaseIcon size={28} /></div>
              <h3 style={{ color: "var(--text)", margin: "0 0 6px" }}>No applications yet</h3>
              <p style={{ marginTop: 0 }}>Add a job you've applied to and the AI will map the skills it needs.</p>
              <Link to="/add" className="btn btn-primary"><PlusIcon size={17} /> Add your first application</Link>
            </div>
          ) : (
            <>
              <div className="board" style={{ marginTop: 18 }}>
                {BOARD_COLUMNS.map((status, i) => {
                  const items = applications.filter((a) => a.status === status);
                  return (
                    <section
                      key={status}
                      className={`column stage-${status} animate-in ${dropTarget === status ? "drop-target" : ""}`}
                      style={{ "--i": i + 4 }}
                      aria-label={statusLabel(status)}
                      {...dropProps(status)}
                    >
                      <div className="column-head">
                        <span className="stage-name"><span className="stage-dot" />{statusLabel(status)}</span>
                        <span className="count">{items.length}</span>
                      </div>
                      {items.map(renderCard)}
                      {items.length === 0 && <div className="column-empty">Drop a card here</div>}
                    </section>
                  );
                })}
              </div>

              <p className="muted small" style={{ marginTop: 14 }}>
                Drag a card to move it between stages, or open it to change its stage.
              </p>

              <details
                className={`rejected-list ${dropTarget === "rejected" ? "drop-target" : ""}`}
                {...dropProps("rejected")}
              >
                <summary>Rejected ({rejected.length}) · drop a card here to reject it</summary>
                <div className="row" style={{ marginTop: 12, alignItems: "stretch" }}>
                  {rejected.length === 0 && <span className="muted small">Nothing here. Keep going! 💪</span>}
                  {rejected.map((app) => (
                    <div key={app._id} style={{ width: 250 }}>{renderCard(app)}</div>
                  ))}
                </div>
              </details>
            </>
          )}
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
