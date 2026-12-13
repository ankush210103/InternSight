import React, { useState, useEffect } from "react";
import { useAuth } from "../authContext";
import api, { getErrorMessage } from "../services/api";

const HomePage = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");
  const [output, setOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        setError("");
        const response = await api.get("/applications");
        setApplications(response.data);
      } catch (err) {
        setError(getErrorMessage(err, "Error fetching applications."));
      }
    };

    if (user && user.userId) {
      fetchApplications();
    }
  }, [user]);

  if (!user || !user.userId) {
    return (
      <div style={styles.centeredContainer}>
        <h2>Please log in to access your applications.</h2>
      </div>
    );
  }

  // Runs one of the AI endpoints for an application and shows the result in the modal
  const runAiAction = async (endpoint, applicationId, toOutput, fallbackError) => {
    setOutput(null);
    setLoading(true);
    setModalVisible(true);
    try {
      const response = await api.post(`/applications/${endpoint}`, {
        applicationId,
      });
      setOutput(toOutput(response.data));
    } catch (err) {
      setOutput({ type: "error", message: getErrorMessage(err, fallbackError) });
    } finally {
      setLoading(false);
    }
  };

  const handleSkillRecommendations = (applicationId) =>
    runAiAction(
      "skillRecommendations",
      applicationId,
      (data) => ({ type: "skills", data: data.skillRecommendations || [] }),
      "Error fetching skill recommendations."
    );

  const handleInterviewPrep = (applicationId) =>
    runAiAction(
      "interviewPrep",
      applicationId,
      (data) => ({ type: "interview", data: data.recommendations || [] }),
      "Error fetching interview prep tips."
    );

  const handleSkillAnalysis = (applicationId) =>
    runAiAction(
      "skillAnalysis",
      applicationId,
      (data) => ({ type: "skillAnalysis", data }),
      "Error fetching skill analysis."
    );

  const handleDeleteApplication = async (applicationId) => {
    if (!window.confirm("Delete this application?")) return;
    try {
      await api.delete(`/applications/${applicationId}`);
      setApplications((apps) => apps.filter((app) => app._id !== applicationId));
    } catch (err) {
      alert(getErrorMessage(err, "Error deleting application."));
    }
  };

  const listOrNone = (items) => (items?.length ? items.join(", ") : "None");

  const truncateText = (text, maxLines = 4) => {
    const lineLimit = 100 * maxLines;
    return text.length > lineLimit ? `${text.substring(0, lineLimit)}...` : text;
  };

  return (
    <div style={styles.container}>
      <h2>Applications</h2>
      {error && <p style={styles.errorText}>{error}</p>}
      {applications.length > 0 ? (
        <ul style={styles.list}>
          {applications.map((app) => (
            <li key={app._id} style={styles.applicationCard}>
              <h4>{app.company}</h4>
              <p><strong>Job:</strong> {app.job}</p>
              <p><strong>Details:</strong> {truncateText(app.jobDetails)}</p>
              <p><strong>Deadline:</strong> {new Date(app.deadline).toLocaleDateString()}</p>
              <p><strong>Contact Info:</strong> {app.contactInfo}</p>
              <div style={styles.buttonGroup}>
                <button
                  onClick={() => handleSkillRecommendations(app._id)}
                  style={styles.buttonPrimary}
                >
                  Get Skill Recommendations
                </button>
                <button
                  onClick={() => handleInterviewPrep(app._id)}
                  style={styles.buttonSuccess}
                >
                  Get Interview Prep Tips
                </button>
                <button
                  onClick={() => handleSkillAnalysis(app._id)}
                  style={styles.buttonSecondary}
                >
                  Skill Analysis for Job
                </button>
                <button
                  onClick={() => handleDeleteApplication(app._id)}
                  style={styles.buttonDanger}
                >
                  Delete Application
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>No applications found.</p>
      )}

      {/* Modal for displaying output */}
      {modalVisible && (
        <div style={styles.modalBackdrop}>
          <div style={styles.modal}>
            <button
              onClick={() => setModalVisible(false)}
              style={styles.closeButton}
            >
              X
            </button>
            {loading ? (
              <p>Loading...</p>
            ) : (
              <>
                {output?.type === "skills" && (
                  <div>
                    <h4>Recommended Skills:</h4>
                    {output.data.length === 0 && (
                      <p>You already have every skill this job asks for. 🎉</p>
                    )}
                    <ul style={styles.scrollableList}>
                      {output.data.map((skill, index) => (
                        <li key={index} style={styles.itemCard}>
                          <strong>{skill.skill}</strong>
                          <p><strong>Course:</strong> {skill.courseName}</p>
                          <p><strong>Provider:</strong> {skill.provider}</p>
                          <p><strong>Description:</strong> {skill.description}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {output?.type === "interview" && (
                  <div>
                    <h4>Interview Prep Tips:</h4>
                    <ul style={styles.scrollableList}>
                      {output.data.map((tip, index) => (
                        <li key={index} style={styles.itemCard}>
                          <p><strong>Platform Name:</strong> {tip.platformName}</p>
                          <p><strong>URL:</strong> <a href={tip.url} target="_blank" rel="noopener noreferrer">{tip.url}</a></p>
                          <p><strong>Focus:</strong> {tip.focus}</p>
                          <p><strong>Category:</strong> {tip.category}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {output?.type === "skillAnalysis" && (
                  <div>
                    <h4>Skill Analysis:</h4>
                    <div style={styles.itemCard}>
                      <p><strong>Matched Skills:</strong> {listOrNone(output.data.matchedSkills)}</p>
                      <p><strong>Improve Skills:</strong> {listOrNone(output.data.improveSkills)}</p>
                      <p><strong>Missing Skills:</strong> {listOrNone(output.data.missingSkills)}</p>
                    </div>
                  </div>
                )}

                {output?.type === "error" && (
                  <p style={styles.errorText}>{output.message}</p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Styles object for the page
const styles = {
  container: {
    maxWidth: "800px",
    margin: "0 auto",
    textAlign: "center",
    padding: "20px",
  },
  centeredContainer: {
    textAlign: "center",
    padding: "20px",
  },
  errorText: {
    color: "red",
    margin: "10px 0",
  },
  list: {
    listStyle: "none",
    padding: 0,
  },
  applicationCard: {
    backgroundColor: "#f9f9f9",
    borderRadius: "8px",
    padding: "15px",
    marginBottom: "15px",
    boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
    textAlign: "left",
  },
  buttonGroup: {
    display: "flex",
    gap: "10px",
    marginTop: "10px",
    flexWrap: "wrap",
  },
  buttonPrimary: {
    background: "#007bff",
    color: "#fff",
    padding: "10px 15px",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  buttonSuccess: {
    background: "#28a745",
    color: "#fff",
    padding: "10px 15px",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  buttonSecondary: {
    background: "#6c757d",
    color: "#fff",
    padding: "10px 15px",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  buttonDanger: {
    background: "#dc3545",
    color: "#fff",
    padding: "10px 15px",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
  modalBackdrop: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  modal: {
    background: "#fff",
    padding: "20px",
    borderRadius: "8px",
    width: "80%",
    maxWidth: "600px",
    position: "relative",
  },
  closeButton: {
    position: "absolute",
    top: "10px",
    right: "10px",
    padding: "5px 10px",
    background: "#007bff",
    color: "#fff",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
  },
  scrollableList: {
    maxHeight: "300px",
    overflowY: "auto",
  },
  itemCard: {
    backgroundColor: "#f1f1f1",
    padding: "15px",
    marginBottom: "10px",
    borderRadius: "8px",
    border: "1px solid #ddd",
    boxShadow: "0 2px 5px rgba(0, 0, 0, 0.1)",
  },
};

export default HomePage;
