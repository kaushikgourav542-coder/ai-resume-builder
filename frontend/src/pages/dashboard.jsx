import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Plus,
  LogOut,
  Trash2,
  Sparkles,
  Eye,
} from "lucide-react";
import API from "../services/api";

function Dashboard() {
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const fetchResumes = async () => {
    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const response = await API.get("/resumes", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = response.data;

      setResumes(Array.isArray(data) ? data : data.resumes || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load resumes."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  const openResume = (id) => {
    navigate(`/resume/${id}`);
  };

  const deleteResume = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this resume?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      await API.delete(`/resumes/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setResumes((previous) =>
        previous.filter((resume) => resume._id !== id)
      );
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to delete resume."
      );
    }
  };

  return (
    <div className="dashboard">
      <nav className="dashboard-navbar">
        <div className="dashboard-brand">
          <div className="dashboard-brand-icon">
            <FileText size={23} />
          </div>
          <span>ResumeAI</span>
        </div>

        <button className="logout-button" onClick={logout}>
          <LogOut size={17} />
          Logout
        </button>
      </nav>

      <main className="dashboard-content">
        <div className="dashboard-heading">
          <div>
            <span className="dashboard-tag">
              <Sparkles size={15} />
              YOUR WORKSPACE
            </span>

            <h1>Welcome back, {user.name || "User"}!</h1>

            <p>Manage your resumes and build your career.</p>
          </div>

          <button
            className="create-resume-button"
            onClick={() => navigate("/create-resume")}
          >
            <Plus size={19} />
            Create New Resume
          </button>
        </div>

        <div className="dashboard-stats">
          <div className="stat-card">
            <div className="stat-icon">
              <FileText size={23} />
            </div>

            <div>
              <h2>{resumes.length}</h2>
              <p>Total Resumes</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">
              <Sparkles size={23} />
            </div>

            <div>
              <h2>AI</h2>
              <p>Smart Resume Builder</p>
            </div>
          </div>
        </div>

        <section className="resume-section">
          <div className="resume-section-heading">
            <div>
              <h2>My Resumes</h2>
              <p>Double-click any resume to open it.</p>
            </div>

            <span className="resume-count">
              {resumes.length} Resumes
            </span>
          </div>

          {loading ? (
            <div className="dashboard-message">
              Loading your resumes...
            </div>
          ) : error ? (
            <div className="dashboard-message error-message">
              {error}
              <button onClick={fetchResumes}>Try Again</button>
            </div>
          ) : resumes.length === 0 ? (
            <div className="empty-resume">
              <div className="empty-icon">
                <FileText size={35} />
              </div>

              <h3>No resumes yet</h3>

              <p>
                You haven't created any resumes.
                Start building your first professional resume!
              </p>

              <button
                className="create-resume-button"
                onClick={() => navigate("/create-resume")}
              >
                <Plus size={18} />
                Create Your First Resume
              </button>
            </div>
          ) : (
            <div className="resume-grid">
              {resumes.map((resume) => (
                <div
                  className="resume-card resume-card-clickable"
                  key={resume._id}
                  onDoubleClick={() => openResume(resume._id)}
                  title="Double-click to open resume"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      openResume(resume._id);
                    }
                  }}
                >
                  <div className="resume-card-top">
                    <div className="resume-file-icon">
                      <FileText size={25} />
                    </div>

                    <span className="resume-template">
                      {resume.template || "Modern"}
                    </span>
                  </div>

                  <h3>{resume.title || "Untitled Resume"}</h3>

                  <p>
                    Last updated:{" "}
                    {resume.updatedAt
                      ? new Date(resume.updatedAt).toLocaleDateString()
                      : "Recently"}
                  </p>

                  <div className="resume-card-actions">
                    <button
                      className="edit-resume-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openResume(resume._id);
                      }}
                    >
                      <Eye size={16} />
                      Open
                    </button>

                    <button
                      className="delete-resume-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        deleteResume(resume._id);
                      }}
                      aria-label="Delete resume"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;