import React, { useCallback, useEffect, useRef, useState } from "react";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../authContext";
import {
  CodeIcon,
  FolderIcon,
  GithubIcon,
  LinkedinIcon,
  LinkIcon,
  SparkleIcon,
  UploadIcon,
} from "../components/Icons";
import { LEVELS, initials, levelChipClass } from "../utils/format";
import { PageHead } from "../components/ui";

const LINKS = [
  { key: "github", label: "GitHub", Icon: GithubIcon },
  { key: "linkedin", label: "LinkedIn", Icon: LinkedinIcon },
  { key: "leetcode", label: "LeetCode", Icon: CodeIcon },
  { key: "portfolio", label: "Portfolio", Icon: LinkIcon },
];


/* ---------- Header: name, details, resume, strength ---------- */
const ProfileHeader = ({ profile, onSave, onResume, uploading }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const fileRef = useRef(null);

  const startEdit = () => {
    setForm({
      name: profile.name || "",
      degree: profile.degree || "",
      college: profile.college || "",
      gradYear: profile.gradYear || "",
      location: profile.location || "",
    });
    setEditing(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (await onSave(form)) setEditing(false);
  };

  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.value }));
  const subtitle = [profile.degree, profile.college, profile.gradYear, profile.location]
    .filter(Boolean)
    .join(" · ");
  const { score, hint } = profile.strength;

  return (
    <section className="card profile-card animate-in">
      <div className="profile-cover" />
      <div className="profile-body">
      <div className="profile-head">
        <div className="avatar" aria-hidden="true">{initials(profile.name)}</div>
        <div style={{ flex: 1, minWidth: 200, marginTop: 50 }}>
          <h1 className="profile-name">{profile.name}</h1>
          <div className="muted">
            {subtitle || "Add your degree, college, graduation year and city"}{" "}
            <button type="button" className="btn-link small" onClick={startEdit}>
              Edit
            </button>
          </div>
        </div>
        <div style={{ textAlign: "right", marginTop: 50 }}>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={(e) => {
              const file = e.target.files[0];
              e.target.value = "";
              if (file) onResume(file);
            }}
          />
          <button type="button" className="btn btn-primary" onClick={() => fileRef.current.click()} disabled={uploading}>
            <UploadIcon /> {uploading ? "Reading resume…" : profile.resumeFileName ? "Update resume" : "Upload resume"}
          </button>
          {profile.resumeFileName && (
            <div className="muted small" style={{ marginTop: 4 }}>{profile.resumeFileName}</div>
          )}
        </div>
      </div>

      {editing && (
        <form onSubmit={submit} style={{ marginTop: 20 }}>
          <div className="row">
            <label className="field grow"><span>Name</span><input className="input" value={form.name} onChange={set("name")} required /></label>
            <label className="field grow"><span>Degree</span><input className="input" value={form.degree} onChange={set("degree")} placeholder="B.Tech CSE" /></label>
          </div>
          <div className="row">
            <label className="field grow"><span>College</span><input className="input" value={form.college} onChange={set("college")} /></label>
            <label className="field" style={{ width: 130 }}><span>Graduation year</span><input className="input" type="number" min="1990" max="2040" value={form.gradYear} onChange={set("gradYear")} /></label>
            <label className="field grow"><span>City</span><input className="input" value={form.location} onChange={set("location")} placeholder="Bengaluru" /></label>
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary">Save</button>
            <button type="button" className="btn" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div style={{ marginTop: 24 }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <strong id="strength-label">Profile strength</strong>
          <span className="badge">{score}%</span>
        </div>
        <div
          className="bar strength-bar"
          style={{ margin: "8px 0" }}
          role="progressbar"
          aria-labelledby="strength-label"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div style={{ width: `${score}%` }} />
        </div>
        <div className="muted">{hint}</div>
      </div>
      </div>
    </section>
  );
};

/* ---------- Target roles + links ---------- */
const RolesAndLinks = ({ profile, onSave }) => {
  const [newRole, setNewRole] = useState("");
  const [addingRole, setAddingRole] = useState(false);
  const [editingLinks, setEditingLinks] = useState(false);
  const [links, setLinks] = useState({});

  const addRole = async (e) => {
    e.preventDefault();
    const role = newRole.trim();
    if (!role) return;
    if (await onSave({ targetRoles: [...profile.targetRoles, role] })) {
      setNewRole("");
      setAddingRole(false);
    }
  };

  const removeRole = (role) =>
    onSave({ targetRoles: profile.targetRoles.filter((r) => r !== role) });

  const saveLinks = async (e) => {
    e.preventDefault();
    if (await onSave({ links })) setEditingLinks(false);
  };

  const present = LINKS.filter((l) => profile.links?.[l.key]);

  return (
    <section className="card animate-in" style={{ "--i": 1 }}>
      <p className="card-label">Target roles</p>
      <div className="chips">
        {profile.targetRoles.map((role) => (
          <span key={role} className="chip chip-blue">
            {role}
            <button type="button" className="chip-remove" onClick={() => removeRole(role)} aria-label={`Remove ${role}`}>×</button>
          </span>
        ))}
        {addingRole ? (
          <form onSubmit={addRole} className="row">
            <input
              className="input"
              style={{ width: 180 }}
              autoFocus
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="e.g. Frontend developer"
              aria-label="New target role"
            />
            <button type="submit" className="btn btn-sm btn-primary">Add</button>
            <button type="button" className="btn btn-sm" onClick={() => setAddingRole(false)}>Cancel</button>
          </form>
        ) : (
          profile.targetRoles.length < 5 && (
            <button type="button" className="chip chip-dashed" onClick={() => setAddingRole(true)}>+ Add role</button>
          )
        )}
      </div>

      <p className="card-label" style={{ marginTop: 24 }}>
        Links{" "}
        {!editingLinks && (
          <button
            type="button"
            className="btn-link small"
            onClick={() => {
              setLinks(Object.fromEntries(LINKS.map((l) => [l.key, profile.links?.[l.key] || ""])));
              setEditingLinks(true);
            }}
          >
            Edit
          </button>
        )}
      </p>
      {editingLinks ? (
        <form onSubmit={saveLinks}>
          {LINKS.map(({ key, label }) => (
            <label key={key} className="field">
              <span>{label}</span>
              <input
                className="input"
                value={links[key]}
                onChange={(e) => setLinks((s) => ({ ...s, [key]: e.target.value }))}
                placeholder={`https://…`}
              />
            </label>
          ))}
          <div className="row">
            <button type="submit" className="btn btn-primary">Save links</button>
            <button type="button" className="btn" onClick={() => setEditingLinks(false)}>Cancel</button>
          </div>
        </form>
      ) : present.length ? (
        <div className="links-row">
          {present.map(({ key, label, Icon }) => (
            <a key={key} href={profile.links[key]} target="_blank" rel="noopener noreferrer">
              <Icon /> {label}
            </a>
          ))}
        </div>
      ) : (
        <p className="muted small">No links yet. Add your GitHub, LinkedIn or LeetCode.</p>
      )}
    </section>
  );
};

/* ---------- Skills ---------- */
const SkillsCard = ({ skills, onChanged }) => {
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: "", level: "beginner" });
  const [error, setError] = useState("");

  const call = async (fn) => {
    setError("");
    try {
      await fn();
      await onChanged();
      return true;
    } catch (err) {
      setError(getErrorMessage(err, "Could not update skills."));
      return false;
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (await call(() => api.post("/skills", form))) setForm({ name: "", level: "beginner" });
  };

  const fromResume = skills.some((s) => s.source === "resume");
  const current = skills.find((s) => s.name === selected);

  return (
    <section className="card animate-in" style={{ "--i": 2 }}>
      <p className="card-label">
        Skills{fromResume && <> · from resume <SparkleIcon size={15} /></>}
      </p>
      {skills.length === 0 && <p className="muted small">Upload your resume or add skills below.</p>}
      <div className="chips">
        {skills.map((s) => (
          <button
            key={s.name}
            type="button"
            className={`chip ${levelChipClass(s.level)}`}
            onClick={() => setSelected(selected === s.name ? null : s.name)}
            aria-pressed={selected === s.name}
            title={s.source === "resume" ? "Found in your resume. Click to edit" : "Click to edit"}
          >
            <span className="chip-dot" />
            {s.name} · {s.level}
          </button>
        ))}
      </div>

      {current && (
        <div className="row" style={{ marginTop: 14 }}>
          <strong>{current.name}</strong>
          <select
            className="select"
            style={{ width: 160 }}
            value={current.level}
            aria-label={`Level for ${current.name}`}
            onChange={(e) => call(() => api.put("/skills", { name: current.name, level: e.target.value }))}
          >
            {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => call(() => api.delete("/skills", { data: { name: current.name } })).then((ok) => ok && setSelected(null))}
          >
            Remove
          </button>
        </div>
      )}

      <form onSubmit={add} className="row" style={{ marginTop: 18 }}>
        <input
          className="input grow"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Add a skill, e.g. TypeScript"
          aria-label="Skill name"
          required
        />
        <select
          className="select"
          style={{ width: 150 }}
          value={form.level}
          onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
          aria-label="Skill level"
        >
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <button type="submit" className="btn">Add</button>
      </form>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
    </section>
  );
};

/* ---------- Projects ---------- */
const ProjectsCard = ({ projects, onSave }) => {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: "", techStack: "", link: "" });

  const add = async (e) => {
    e.preventDefault();
    if (await onSave({ projects: [...projects, form] })) {
      setForm({ title: "", techStack: "", link: "" });
      setAdding(false);
    }
  };

  const remove = (id) => onSave({ projects: projects.filter((p) => p._id !== id) });
  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.value }));

  return (
    <section className="card animate-in" style={{ "--i": 3 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <p className="card-label" style={{ margin: 0 }}>Projects</p>
        {!adding && <button type="button" className="btn btn-sm" onClick={() => setAdding(true)}>+ Add project</button>}
      </div>
      {projects.length === 0 && !adding && <p className="muted small">Projects are the strongest proof of your skills. Add one.</p>}
      <ul style={{ listStyle: "none", padding: 0, margin: "12px 0 0" }}>
        {projects.map((p) => (
          <li key={p._id} className="project-item">
            <div className="row" style={{ gap: 10 }}>
              <span className="icon-badge" style={{ background: "var(--brand-soft)", color: "var(--brand)" }}><FolderIcon size={17} /></span>
              <div>
              {p.link ? <a href={p.link} target="_blank" rel="noopener noreferrer"><strong>{p.title}</strong></a> : <strong>{p.title}</strong>}
              {p.techStack?.length > 0 && <div className="muted small">{p.techStack.join(" · ")}</div>}
              </div>
            </div>
            <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(p._id)} aria-label={`Remove ${p.title}`}>Remove</button>
          </li>
        ))}
      </ul>
      {adding && (
        <form onSubmit={add} style={{ marginTop: 12 }}>
          <label className="field"><span>Title</span><input className="input" value={form.title} onChange={set("title")} required /></label>
          <div className="row">
            <label className="field grow"><span>Tech stack (comma separated)</span><input className="input" value={form.techStack} onChange={set("techStack")} placeholder="React, Node.js, MongoDB" /></label>
            <label className="field grow"><span>Link</span><input className="input" value={form.link} onChange={set("link")} placeholder="https://github.com/…" /></label>
          </div>
          <div className="row">
            <button type="submit" className="btn btn-primary">Save project</button>
            <button type="button" className="btn" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
};

/* ---------- Page ---------- */
const ProfilePage = () => {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    try {
      setProfile((await api.get("/profile")).data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your profile."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Saves a partial update; returns true on success
  const save = async (changes) => {
    setError("");
    try {
      const res = await api.put("/profile", changes);
      setProfile(res.data);
      if (changes.name && user) login({ ...user, username: res.data.name });
      return true;
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your profile."));
      return false;
    }
  };

  const uploadResume = async (file) => {
    setUploading(true);
    setError("");
    setNotice("");
    try {
      const body = new FormData();
      body.append("resume", file);
      const res = await api.post("/profile/resume", body);
      setProfile(res.data.profile);
      setNotice(
        res.data.added
          ? `Found ${res.data.found} skills in your resume and added ${res.data.added} new ones.`
          : `Found ${res.data.found} skills in your resume; all were already on your profile.`
      );
    } catch (err) {
      setError(getErrorMessage(err, "Could not read your resume."));
    } finally {
      setUploading(false);
    }
  };

  if (!profile) {
    return (
      <div className="container">
        {error ? <div className="alert alert-error" role="alert">{error}</div> : <p className="empty">Loading…</p>}
      </div>
    );
  }

  return (
    <div className="container">
      <PageHead title="Career profile" subtitle="Tell us about yourself once. Readiness and roadmaps build on it." />
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      <div className="stack">
        <ProfileHeader profile={profile} onSave={save} onResume={uploadResume} uploading={uploading} />
        <div className="grid-2">
          <RolesAndLinks profile={profile} onSave={save} />
          <SkillsCard skills={profile.skills} onChanged={load} />
        </div>
        <ProjectsCard projects={profile.projects} onSave={save} />
      </div>
    </div>
  );
};

export default ProfilePage;
