// Shared helpers for comparing skill names and computing profile/readiness scores.

const LEVELS = ["beginner", "intermediate", "advanced"];

// "Node.js", "node js" and "NodeJS" should all match, so compare on a key
// with case, spaces and punctuation removed.
const skillKey = (name) =>
  String(name || "")
    .toLowerCase()
    .replace(/[\s._\-/]+/g, "");

// Older data stored proficiency as 0/1/2.
const levelFromProficiency = (p) => LEVELS[Number(p)] || "beginner";

// Weighted checklist that drives the profile strength meter.
const STRENGTH_ITEMS = [
  { key: "resume", points: 20, hint: "upload your resume", done: (u) => !!u.resumeUploadedAt },
  { key: "targetRole", points: 15, hint: "add a target role", done: (u) => u.targetRoles?.length > 0 },
  { key: "details", points: 10, hint: "add your college details", done: (u) => !!(u.college && u.gradYear) },
  { key: "github", points: 10, hint: "add a GitHub link", done: (u) => !!u.links?.github },
  { key: "otherLink", points: 5, hint: "add a LinkedIn or LeetCode link", done: (u) => !!(u.links?.linkedin || u.links?.leetcode) },
  { key: "skills", points: 20, hint: "add at least 3 skills", done: (u) => (u.skills?.length || 0) >= 3 },
  { key: "project", points: 20, hint: "add one project", done: (u) => u.projects?.length > 0 },
];

function profileStrength(user) {
  let score = 0;
  const missing = [];
  STRENGTH_ITEMS.forEach((item) => {
    if (item.done(user)) score += item.points;
    else missing.push(item);
  });

  // Suggest the two most valuable missing items
  const next = [...missing].sort((a, b) => b.points - a.points).slice(0, 2);
  const gain = next.reduce((sum, i) => sum + i.points, 0);
  const hint = next.length
    ? `${capitalize(joinWithAnd(next.map((i) => i.hint)))} to reach ${score + gain}%.`
    : "Your profile is complete.";

  return { score, hint };
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const joinWithAnd = (parts) =>
  parts.length <= 1 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

module.exports = { LEVELS, skillKey, levelFromProficiency, profileStrength };
