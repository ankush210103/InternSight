export const STATUSES = [
  { key: "applied", label: "Applied" },
  { key: "online_test", label: "Online test" },
  { key: "interview", label: "Interview" },
  { key: "offer", label: "Offer" },
  { key: "rejected", label: "Rejected" },
];

export const statusLabel = (key) =>
  STATUSES.find((s) => s.key === key)?.label || key;

export const LEVELS = ["beginner", "intermediate", "advanced"];

export const levelChipClass = (level) =>
  level === "advanced" ? "chip-green" : level === "intermediate" ? "chip-blue" : "chip-grey";

const DAY = 24 * 60 * 60 * 1000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Whole calendar days from today to the date (negative = past)
export const daysFromToday = (date) =>
  Math.round((startOfDay(new Date(date)) - startOfDay(new Date())) / DAY);

export const shortDate = (date) =>
  new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export const timeOfDay = (date) =>
  new Date(date).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });

// "today", "1d ago", "8d ago"
export const ago = (date) => {
  const d = -daysFromToday(date);
  return d <= 0 ? "today" : `${d}d ago`;
};

// "today", "tomorrow", "in 3 days", or "Dec 18"
export const relativeDay = (date) => {
  const d = daysFromToday(date);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  if (d > 1 && d < 7) return `in ${d} days`;
  return shortDate(date);
};

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

// Value for <input type="datetime-local"> in the user's local time
export const toLocalInput = (date) => {
  if (!date) return "";
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Value for <input type="date">
export const toDateInput = (date) => (date ? toLocalInput(date).slice(0, 10) : "");
