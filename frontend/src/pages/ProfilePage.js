import React, { useState, useEffect } from "react";
import { useAuth } from "../authContext"; // Hook for user authentication
import api, { getErrorMessage } from "../services/api";

const PROFICIENCY_LABELS = ["Beginner", "Intermediate", "Expert"];

const ProfilePage = () => {
  const { user } = useAuth(); // Get the logged-in user's information
  const [skills, setSkills] = useState([]); // List of skills
  const [newSkill, setNewSkill] = useState({ skill: "", proficiency: 0, dateGained: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch skills from the backend
  useEffect(() => {
    if (!user) return;
    const fetchSkills = async () => {
      try {
        setError("");
        const res = await api.get("/skills");
        setSkills(res.data || []);
      } catch (err) {
        setError(getErrorMessage(err, "Error fetching skills."));
      }
    };

    fetchSkills();
  }, [user]);

  if (!user || !user.userId) {
    return (
      <div style={{ textAlign: "center", padding: "20px" }}>
        <h2>Please log in to view your profile.</h2>
      </div>
    );
  }
  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewSkill({ ...newSkill, [name]: value });
  };

  // Add a new skill
  const handleAddSkill = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      const res = await api.post("/skills", {
        ...newSkill,
        proficiency: Number(newSkill.proficiency),
      });
      setSkills(res.data.skills);
      setMessage("Skill added successfully!");
      setNewSkill({ skill: "", proficiency: 0, dateGained: "" });
    } catch (err) {
      setError(getErrorMessage(err, "Error adding skill."));
    }
  };

  const handleProficiencyChange = async (skillName, proficiency) => {
    setError("");
    setMessage("");
    try {
      const res = await api.put("/skills", {
        skill: skillName,
        proficiency: Number(proficiency),
      });
      setSkills(res.data.skills);
      setMessage(`Updated "${skillName}".`);
    } catch (err) {
      setError(getErrorMessage(err, "Error updating skill."));
    }
  };

  const handleDeleteSkill = async (skillName) => {
    if (!window.confirm(`Remove "${skillName}" from your skills?`)) return;
    setError("");
    setMessage("");
    try {
      await api.delete("/skills", { data: { skill: skillName } });
      setSkills((list) => list.filter((s) => s.skill !== skillName));
      setMessage(`Removed "${skillName}".`);
    } catch (err) {
      setError(getErrorMessage(err, "Error deleting skill."));
    }
  };

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", textAlign: "center" }}>
      <h2>Name: {user.username}</h2>
      <h2>Skills</h2>
      <form onSubmit={handleAddSkill} style={{ marginBottom: "1rem" }}>
        <input
          type="text"
          name="skill"
          placeholder="Skill Name"
          value={newSkill.skill}
          onChange={handleChange}
          required
          style={{ padding: "0.5rem", width: "100%", marginBottom: "0.5rem" }}
        />
        <select
          name="proficiency"
          value={newSkill.proficiency}
          onChange={handleChange}
          required
          style={{ padding: "0.5rem", width: "100%", marginBottom: "0.5rem" }}
        >
          <option value="0">Beginner</option>
          <option value="1">Intermediate</option>
          <option value="2">Expert</option>
        </select>
        <input
          type="date"
          name="dateGained"
          placeholder="Date Gained"
          value={newSkill.dateGained}
          onChange={handleChange}
          style={{ padding: "0.5rem", width: "100%", marginBottom: "0.5rem" }}
        />
        <button
          type="submit"
          style={{
            padding: "0.5rem 1rem",
            backgroundColor: "#007bff",
            color: "#fff",
            border: "none",
            cursor: "pointer",
          }}
        >
          Add Skill
        </button>
      </form>
      {message && <p style={{ color: "green" }}>{message}</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}
      <h3>Your Skills</h3>
      <ul style={{ listStyle: "none", padding: 0 }}>
        {skills.length > 0 ? (
          skills.map((skill) => (
            <li
              key={skill.skill}
              style={{
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                textAlign: "left",
              }}
            >
              <span style={{ flex: 1 }}>
                <strong>{skill.skill}</strong> (
                {new Date(skill.dateGained).toLocaleDateString()})
              </span>
              <select
                aria-label={`Proficiency for ${skill.skill}`}
                value={skill.proficiency}
                onChange={(e) => handleProficiencyChange(skill.skill, e.target.value)}
                style={{ padding: "0.25rem" }}
              >
                {PROFICIENCY_LABELS.map((label, value) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <button
                onClick={() => handleDeleteSkill(skill.skill)}
                style={{
                  padding: "0.25rem 0.75rem",
                  backgroundColor: "#dc3545",
                  color: "#fff",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            </li>
          ))
        ) : (
          <li>No skills added yet.</li>
        )}
      </ul>
    </div>
  );
};

export default ProfilePage;