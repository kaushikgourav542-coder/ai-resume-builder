import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import {
  ArrowLeft,
  Download,
  Save,
  Plus,
  FileText,
  Eye,
  Trash2,
  Sparkles,
  Check,
  X,
} from "lucide-react";

import API from "../services/api";
import "./ResumeBuilder.css";
import "./ResumeAI.css";

const initialForm = {
  title: "My Professional Resume",

  personalInfo: {
    fullName: "",
    email: "",
    phone: "",
    address: "",
    linkedin: "",
    github: "",
  },

  summary: "",

  education: [
    {
      institution: "",
      degree: "",
      year: "",
    },
  ],

  experience: [],

  projects: [],

  skills: "",

  template: "ats-friendly",
};

function ResumeBuilder() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [loadingResume, setLoadingResume] = useState(isEditMode);
  const [form, setForm] = useState(initialForm);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [aiTarget, setAiTarget] = useState(null);
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    if (!id) {
      setForm(initialForm);
      setLoadingResume(false);
      return;
    }

    let cancelled = false;

    const fetchResume = async () => {
      try {
        setLoadingResume(true);
        const token = localStorage.getItem("token");

        const response = await API.get(`/resumes/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const resume =
          response.data?.resume ||
          response.data?.data?.resume ||
          response.data?.data ||
          response.data;

        if (!resume || !resume._id) {
          throw new Error("Resume data was not found in the server response.");
        }

        if (!cancelled) {
          setForm({
            ...initialForm,
            ...resume,
            personalInfo: {
              ...initialForm.personalInfo,
              ...(resume.personalInfo || {}),
            },
            education:
              Array.isArray(resume.education) && resume.education.length
                ? resume.education.map((item) => ({
                    institution: item.institution || "",
                    degree: item.degree || "",
                    year: item.year || "",
                  }))
                : [],
            experience: Array.isArray(resume.experience)
              ? resume.experience.map((item) => ({
                  company: item.company || "",
                  position: item.position || "",
                  startDate: item.startDate || "",
                  endDate: item.endDate || "",
                  description: item.description || "",
                }))
              : [],
            projects: Array.isArray(resume.projects)
              ? resume.projects.map((item) => ({
                  name: item.name || "",
                  description: item.description || "",
                  technologies: Array.isArray(item.technologies)
                    ? item.technologies.join(", ")
                    : item.technologies || "",
                  link: item.link || "",
                }))
              : [],
            skills: Array.isArray(resume.skills)
              ? resume.skills.join(", ")
              : resume.skills || "",
            summary: resume.summary || "",
            template: resume.template || "ats-friendly",
          });
        }
      } catch (error) {
        console.error("Failed to load resume for editing:", error);
        if (!cancelled) {
          alert(
            error.response?.data?.message ||
              error.message ||
              "Unable to load this resume. Please try again."
          );
          navigate("/dashboard");
        }
      } finally {
        if (!cancelled) setLoadingResume(false);
      }
    };

    fetchResume();

    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handlePersonalInfo = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      personalInfo: {
        ...prev.personalInfo,
        [name]: value,
      },
    }));
  };

  // AI CONTENT IMPROVEMENT
  const getAiText = (section, index) => {
    if (section === "summary") return form.summary;
    if (section === "experience") return form.experience[index]?.description || "";
    if (section === "project") return form.projects[index]?.description || "";
    return "";
  };

  const improveWithAI = async (section, index = null) => {
    const text = getAiText(section, index).trim();
    if (!text) {
      alert("Please enter some content before using AI improvement.");
      return;
    }

    try {
      setAiLoading(true);
      setAiError("");
      setAiSuggestion("");
      setAiTarget({ section, index });

      // Backend expects: { text, type } and returns: { improvedText }
      const response = await API.post("/ai/improve", {
        text,
        type: section,
      });

      const suggestion =
        response.data?.improvedText ||
        response.data?.data?.improvedText ||
        "";

      if (!suggestion.trim()) {
        throw new Error("AI did not return an improved version. Please try again.");
      }

      setAiSuggestion(suggestion.trim());
    } catch (error) {
      console.error("AI improvement failed:", error);
      setAiError(
        error.response?.data?.message ||
          error.message ||
          "Unable to improve this content right now."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const acceptAiSuggestion = () => {
    if (!aiTarget || !aiSuggestion) return;

    if (aiTarget.section === "summary") {
      setForm((prev) => ({ ...prev, summary: aiSuggestion }));
    } else if (aiTarget.section === "experience") {
      setForm((prev) => ({
        ...prev,
        experience: prev.experience.map((item, index) =>
          index === aiTarget.index
            ? { ...item, description: aiSuggestion }
            : item
        ),
      }));
    } else if (aiTarget.section === "project") {
      setForm((prev) => ({
        ...prev,
        projects: prev.projects.map((item, index) =>
          index === aiTarget.index
            ? { ...item, description: aiSuggestion }
            : item
        ),
      }));
    }

    setAiSuggestion("");
    setAiTarget(null);
    setAiError("");
  };

  const rejectAiSuggestion = () => {
    setAiSuggestion("");
    setAiTarget(null);
    setAiError("");
  };

  const renderAiSuggestion = (section, index = null) => {
    const isTarget =
      aiTarget?.section === section && aiTarget?.index === index;

    if (!isTarget || (!aiSuggestion && !aiError && !aiLoading)) return null;

    return (
      <div className="ai-suggestion-card" aria-live="polite">
        <div className="ai-suggestion-title">
          <Sparkles size={16} />
          <strong>AI Improved Version</strong>
        </div>
        {aiLoading && <p className="ai-status">Improving your content...</p>}
        {aiError && <p className="ai-error">{aiError}</p>}
        {aiSuggestion && (
          <>
            <p className="ai-suggestion-text">{aiSuggestion}</p>
            <div className="ai-suggestion-actions">
              <button type="button" onClick={acceptAiSuggestion}>
                <Check size={15} /> Accept
              </button>
              <button type="button" className="ai-reject-button" onClick={rejectAiSuggestion}>
                <X size={15} /> Reject
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  // EDUCATION

  const handleEducation = (index, e) => {
    const { name, value } = e.target;

    const updated = [...form.education];

    updated[index] = {
      ...updated[index],
      [name]: value,
    };

    setForm((prev) => ({
      ...prev,
      education: updated,
    }));
  };

  const addEducation = () => {
    setForm((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          institution: "",
          degree: "",
          year: "",
        },
      ],
    }));
  };

  const removeEducation = (index) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== index),
    }));
  };

  // EXPERIENCE

  const handleExperience = (index, e) => {
    const { name, value } = e.target;

    const updated = [...form.experience];

    updated[index] = {
      ...updated[index],
      [name]: value,
    };

    setForm((prev) => ({
      ...prev,
      experience: updated,
    }));
  };

  const addExperience = () => {
    setForm((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        {
          company: "",
          position: "",
          startDate: "",
          endDate: "",
          description: "",
        },
      ],
    }));
  };

  const removeExperience = (index) => {
    setForm((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== index),
    }));
  };

  // PROJECTS

  const handleProject = (index, e) => {
    const { name, value } = e.target;

    const updated = [...form.projects];

    updated[index] = {
      ...updated[index],
      [name]: value,
    };

    setForm((prev) => ({
      ...prev,
      projects: updated,
    }));
  };

  const addProject = () => {
    setForm((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          name: "",
          description: "",
          technologies: "",
          link: "",
        },
      ],
    }));
  };

  const removeProject = (index) => {
    setForm((prev) => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index),
    }));
  };

  // PREPARE DATA

  const prepareResumeData = () => ({
    ...form,

    skills: form.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean),

    projects: form.projects.map((project) => ({
      ...project,
      technologies: project.technologies
        .split(",")
        .map((technology) => technology.trim())
        .filter(Boolean),
    })),
  });

  // SAVE RESUME

  const handleSave = async () => {
    if (!form.personalInfo.fullName.trim()) {
      alert("Please enter your full name.");
      return;
    }

    if (!form.personalInfo.email.trim()) {
      alert("Please enter your email.");
      return;
    }

    try {
      setLoading(true);

      const token = localStorage.getItem("token");

      const resumeData = prepareResumeData();

      if (isEditMode) {
        await API.put(`/resumes/${id}`, resumeData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        alert("Resume updated successfully!");
      } else {
        await API.post("/resumes", resumeData, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        alert("Resume saved successfully!");
      }

      navigate("/dashboard");
    } catch (error) {
      console.error(error);

      alert(
        error.response?.data?.message ||
          "Unable to save resume."
      );
    } finally {
      setLoading(false);
    }
  };

  // PDF DOWNLOAD

  const downloadPDF = () => {
    if (!form.personalInfo.fullName.trim()) {
      alert("Please enter your full name first.");
      return;
    }

    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 18;
    const contentWidth = pageWidth - margin * 2;

    const primaryColors = {
      "ats-friendly": [31, 41, 55],
      modern: [37, 99, 235],
      professional: [31, 41, 55],
      minimal: [75, 85, 99],
    };

    const primary =
      primaryColors[form.template] ||
      primaryColors["ats-friendly"];

    let y = 20;

    const checkPage = (height = 8) => {
      if (y + height > pageHeight - 18) {
        pdf.addPage();
        y = 20;
      }
    };

    const writeText = (text, options = {}) => {
      const {
        size = 10,
        bold = false,
        color = [55, 65, 81],
        spacing = 5,
      } = options;

      pdf.setFont("helvetica", bold ? "bold" : "normal");
      pdf.setFontSize(size);
      pdf.setTextColor(...color);

      const lines = pdf.splitTextToSize(
        String(text),
        contentWidth
      );

      lines.forEach((line) => {
        checkPage(spacing);
        pdf.text(line, margin, y);
        y += spacing;
      });
    };

    const addSection = (heading) => {
      checkPage(18);

      y += 5;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.setTextColor(...primary);

      pdf.text(heading.toUpperCase(), margin, y);

      y += 3;

      pdf.setDrawColor(...primary);
      pdf.line(
        margin,
        y,
        pageWidth - margin,
        y
      );

      y += 7;
    };

    // NAME

    writeText(form.personalInfo.fullName, {
      size: 22,
      bold: true,
      color: primary,
      spacing: 9,
    });

    // CONTACT

    const contact = [
      form.personalInfo.email,
      form.personalInfo.phone,
      form.personalInfo.address,
      form.personalInfo.linkedin,
      form.personalInfo.github,
    ].filter(Boolean);

    if (contact.length) {
      writeText(contact.join(" | "), {
        size: 9,
        color: [90, 90, 90],
        spacing: 5,
      });
    }

    // SUMMARY

    if (form.summary.trim()) {
      addSection("Professional Summary");

      writeText(form.summary);
    }

    // EXPERIENCE

    const experiences = form.experience.filter(
      (item) =>
        item.company ||
        item.position ||
        item.description
    );

    if (experiences.length) {
      addSection("Work Experience");

      experiences.forEach((item) => {
        if (item.position) {
          writeText(item.position, {
            bold: true,
            size: 11,
          });
        }

        const companyAndDate = [
          item.company,
          [item.startDate, item.endDate]
            .filter(Boolean)
            .join(" - "),
        ]
          .filter(Boolean)
          .join(" | ");

        if (companyAndDate) {
          writeText(companyAndDate, {
            size: 9,
            color: [90, 90, 90],
          });
        }

        if (item.description) {
          writeText(item.description);
        }

        y += 3;
      });
    }

    // PROJECTS

    const projects = form.projects.filter(
      (item) =>
        item.name ||
        item.description ||
        item.link ||
        item.technologies
    );

    if (projects.length) {
      addSection("Projects");

      projects.forEach((item) => {
        if (item.name) {
          writeText(item.name, {
            bold: true,
            size: 11,
          });
        }

        if (item.description) {
          writeText(item.description);
        }

        if (item.technologies) {
          writeText(
            `Technologies: ${item.technologies}`,
            { size: 9 }
          );
        }

        if (item.link) {
          writeText(`Project Link: ${item.link}`, {
            size: 9,
          });
        }

        y += 3;
      });
    }

    // EDUCATION

    const education = form.education.filter(
      (item) =>
        item.institution ||
        item.degree ||
        item.year
    );

    if (education.length) {
      addSection("Education");

      education.forEach((item) => {
        writeText(
          [item.degree, item.institution, item.year]
            .filter(Boolean)
            .join(" | "),
          { size: 10 }
        );

        y += 2;
      });
    }

    // SKILLS

    const skills = form.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (skills.length) {
      addSection("Skills");

      writeText(skills.join(", "));
    }

    pdf.save("My-ATS-Friendly-Resume.pdf");
  };

  const skillsList = form.skills
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);

  if (loadingResume) {
    return (
      <div className="builder-page" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px" }}>
        <p style={{ fontSize: "16px", fontWeight: 600 }}>Loading your resume...</p>
      </div>
    );
  }

  return (
    <div className="builder-page">
      <header className="builder-navbar">
        <button
          className="builder-back-button"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Dashboard
        </button>

        <div className="builder-brand">
          <FileText size={23} />
          <span>ResumeAI</span>
        </div>

        <button
          className="builder-download-button"
          onClick={downloadPDF}
        >
          <Download size={17} />
          Download PDF
        </button>
      </header>

      <main className="builder-main">
        <div className="builder-heading">
          <div>
            <span className="builder-eyebrow">
              RESUME CREATOR
            </span>

            <h1>{isEditMode ? "Edit Your Resume" : "Create Your Resume"}</h1>

            <p>
              Build a professional and ATS-friendly resume.
            </p>
          </div>
        </div>

        <div className="builder-workspace">

          {/* FORM */}

          <section className="builder-form-panel">
            <div className="builder-panel-heading">
              <div>
                <h2>Resume Details</h2>
                <p>Enter your professional information.</p>
              </div>

              <FileText size={22} />
            </div>

            <div className="builder-field">
              <label>Resume Title</label>

              <input
                name="title"
                value={form.title}
                onChange={handleChange}
              />
            </div>

            <div className="builder-divider" />

            <h3 className="builder-section-title">
              Personal Information
            </h3>

            {[
              {
                label: "Full Name *",
                name: "fullName",
                placeholder: "Your full name",
              },
              {
                label: "Email Address *",
                name: "email",
                placeholder: "you@example.com",
              },
              {
                label: "Phone Number",
                name: "phone",
                placeholder: "+91 9876543210",
              },
              {
                label: "Address",
                name: "address",
                placeholder: "City, State, Country",
              },
              {
                label: "LinkedIn Profile",
                name: "linkedin",
                placeholder: "LinkedIn URL",
              },
              {
                label: "GitHub Profile",
                name: "github",
                placeholder: "GitHub URL",
              },
            ].map((field) => (
              <div className="builder-field" key={field.name}>
                <label>{field.label}</label>

                <input
                  type="text"
                  name={field.name}
                  value={form.personalInfo[field.name]}
                  onChange={handlePersonalInfo}
                  placeholder={field.placeholder}
                />
              </div>
            ))}

            <div className="builder-divider" />

            <h3 className="builder-section-title">
              Professional Summary
            </h3>

            <div className="builder-field">
              <div className="ai-field-heading">
                <label>About Yourself</label>
                <button
                  type="button"
                  className="ai-improve-button"
                  onClick={() => improveWithAI("summary")}
                  disabled={aiLoading}
                >
                  <Sparkles size={15} />
                  {aiLoading && aiTarget?.section === "summary" ? "Improving..." : "Improve with AI"}
                </button>
              </div>

              <textarea
                name="summary"
                value={form.summary}
                onChange={handleChange}
                rows={5}
                placeholder="Write your professional summary..."
              />
              {renderAiSuggestion("summary")}
            </div>

            {/* EXPERIENCE */}

            <div className="builder-divider" />

            <div className="builder-section-heading">
              <h3 className="builder-section-title">
                Work Experience
              </h3>

              <button
                type="button"
                className="builder-add-button"
                onClick={addExperience}
              >
                <Plus size={16} />
                Add Experience
              </button>
            </div>

            {form.experience.length === 0 && (
              <p className="builder-helper">
                Fresher ho toh is section ko empty chhod sakte ho.
              </p>
            )}

            {form.experience.map((item, index) => (
              <div className="builder-education-card" key={index}>
                <div className="builder-education-top">
                  <strong>Experience {index + 1}</strong>

                  <button
                    type="button"
                    className="builder-remove-button"
                    onClick={() => removeExperience(index)}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>

                <div className="builder-field">
                  <label>Job Title</label>

                  <input
                    name="position"
                    value={item.position}
                    onChange={(e) =>
                      handleExperience(index, e)
                    }
                    placeholder="Frontend Developer"
                  />
                </div>

                <div className="builder-field">
                  <label>Company Name</label>

                  <input
                    name="company"
                    value={item.company}
                    onChange={(e) =>
                      handleExperience(index, e)
                    }
                    placeholder="Company name"
                  />
                </div>

                <div className="builder-two-columns">
                  <div className="builder-field">
                    <label>Start Date</label>

                    <input
                      type="month"
                      name="startDate"
                      value={item.startDate}
                      onChange={(e) =>
                        handleExperience(index, e)
                      }
                    />
                  </div>

                  <div className="builder-field">
                    <label>End Date</label>

                    <input
                      type="month"
                      name="endDate"
                      value={item.endDate}
                      onChange={(e) =>
                        handleExperience(index, e)
                      }
                    />
                  </div>
                </div>

                <div className="builder-field">
                  <div className="ai-field-heading">
                    <label>Responsibilities</label>
                    <button
                      type="button"
                      className="ai-improve-button"
                      onClick={() => improveWithAI("experience", index)}
                      disabled={aiLoading}
                    >
                      <Sparkles size={15} />
                      {aiLoading && aiTarget?.section === "experience" && aiTarget?.index === index ? "Improving..." : "Improve with AI"}
                    </button>
                  </div>

                  <textarea
                    name="description"
                    value={item.description}
                    onChange={(e) =>
                      handleExperience(index, e)
                    }
                    rows={4}
                    placeholder="Describe your work and achievements..."
                  />
                  {renderAiSuggestion("experience", index)}
                </div>
              </div>
            ))}

            {/* PROJECTS */}

            <div className="builder-divider" />

            <div className="builder-section-heading">
              <h3 className="builder-section-title">
                Projects
              </h3>

              <button
                type="button"
                className="builder-add-button"
                onClick={addProject}
              >
                <Plus size={16} />
                Add Project
              </button>
            </div>

            {form.projects.length === 0 && (
              <p className="builder-helper">
                Apne portfolio ke important projects add karo.
              </p>
            )}

            {form.projects.map((item, index) => (
              <div className="builder-education-card" key={index}>
                <div className="builder-education-top">
                  <strong>Project {index + 1}</strong>

                  <button
                    type="button"
                    className="builder-remove-button"
                    onClick={() => removeProject(index)}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>

                <div className="builder-field">
                  <label>Project Name</label>

                  <input
                    name="name"
                    value={item.name}
                    onChange={(e) =>
                      handleProject(index, e)
                    }
                    placeholder="AI Resume Builder"
                  />
                </div>

                <div className="builder-field">
                  <label>Technologies Used</label>

                  <input
                    name="technologies"
                    value={item.technologies}
                    onChange={(e) =>
                      handleProject(index, e)
                    }
                    placeholder="React, Node.js, MongoDB"
                  />

                  <small>Separate technologies with commas.</small>
                </div>

                <div className="builder-field">
                  <label>Project Link</label>

                  <input
                    type="url"
                    name="link"
                    value={item.link}
                    onChange={(e) =>
                      handleProject(index, e)
                    }
                    placeholder="https://github.com/..."
                  />
                </div>

                <div className="builder-field">
                  <div className="ai-field-heading">
                    <label>Project Description</label>
                    <button
                      type="button"
                      className="ai-improve-button"
                      onClick={() => improveWithAI("project", index)}
                      disabled={aiLoading}
                    >
                      <Sparkles size={15} />
                      {aiLoading && aiTarget?.section === "project" && aiTarget?.index === index ? "Improving..." : "Improve with AI"}
                    </button>
                  </div>

                  <textarea
                    name="description"
                    value={item.description}
                    onChange={(e) =>
                      handleProject(index, e)
                    }
                    rows={4}
                    placeholder="Explain what the project does and your contribution..."
                  />
                  {renderAiSuggestion("project", index)}
                </div>
              </div>
            ))}

            {/* EDUCATION */}

            <div className="builder-divider" />

            <div className="builder-section-heading">
              <h3 className="builder-section-title">
                Education
              </h3>

              <button
                type="button"
                className="builder-add-button"
                onClick={addEducation}
              >
                <Plus size={16} />
                Add Education
              </button>
            </div>

            {form.education.map((item, index) => (
              <div className="builder-education-card" key={index}>
                <div className="builder-education-top">
                  <strong>Education {index + 1}</strong>

                  {form.education.length > 1 && (
                    <button
                      type="button"
                      className="builder-remove-button"
                      onClick={() => removeEducation(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="builder-field">
                  <label>Institution / University</label>

                  <input
                    name="institution"
                    value={item.institution}
                    onChange={(e) =>
                      handleEducation(index, e)
                    }
                    placeholder="College or University"
                  />
                </div>

                <div className="builder-field">
                  <label>Degree / Course</label>

                  <input
                    name="degree"
                    value={item.degree}
                    onChange={(e) =>
                      handleEducation(index, e)
                    }
                    placeholder="B.Tech, BCA, MCA etc."
                  />
                </div>

                <div className="builder-field">
                  <label>Passing Year</label>

                  <input
                    name="year"
                    value={item.year}
                    onChange={(e) =>
                      handleEducation(index, e)
                    }
                    placeholder="2026"
                  />
                </div>
              </div>
            ))}

            {/* SKILLS */}

            <div className="builder-divider" />

            <h3 className="builder-section-title">
              Skills
            </h3>

            <div className="builder-field">
              <label>Your Skills</label>

              <textarea
                name="skills"
                value={form.skills}
                onChange={handleChange}
                rows={3}
                placeholder="React, Node.js, MongoDB, Express, JavaScript..."
              />

              <small>
                Separate each skill with a comma.
              </small>
            </div>

            {/* TEMPLATES */}

            <div className="builder-divider" />

            <h3 className="builder-section-title">
              Choose Resume Template
            </h3>

            <div className="builder-template-options">
              {[
                "ats-friendly",
                "modern",
                "professional",
                "minimal",
              ].map((template) => (
                <button
                  type="button"
                  key={template}
                  className={`builder-template-option ${
                    form.template === template ? "active" : ""
                  }`}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      template,
                    }))
                  }
                >
                  <span
                    className={`template-sample ${template}`}
                  >
                    <span />
                    <span />
                    <span />
                  </span>

                  <strong>
                    {template === "ats-friendly"
                      ? "ATS Friendly"
                      : template.charAt(0).toUpperCase() +
                        template.slice(1)}
                  </strong>

                  {template === "ats-friendly" && (
                    <small>Recommended</small>
                  )}
                </button>
              ))}
            </div>

            <button
              className="builder-save-button"
              onClick={handleSave}
              disabled={loading}
            >
              <Save size={18} />
              {loading ? (isEditMode ? "Updating Resume..." : "Saving Resume...") : (isEditMode ? "Update Resume" : "Save Resume")}
            </button>
          </section>

          {/* LIVE PREVIEW */}

          <section className="builder-preview-panel">
            <div className="builder-preview-heading">
              <div>
                <Eye size={19} />
                <h2>Live Preview</h2>
              </div>

              <span>LIVE</span>
            </div>

            <div className="resume-preview-wrapper">
              <article
                className={`resume-paper resume-${form.template}`}
              >
                <div className="resume-preview-header">
                  <h1>
                    {form.personalInfo.fullName || "Your Name"}
                  </h1>

                  <div className="resume-contact">
                    {[
                      form.personalInfo.email,
                      form.personalInfo.phone,
                      form.personalInfo.address,
                      form.personalInfo.linkedin,
                      form.personalInfo.github,
                    ]
                      .filter(Boolean)
                      .map((value, index) => (
                        <span key={index}>{value}</span>
                      ))}
                  </div>
                </div>

                {form.summary && (
                  <div className="resume-preview-section">
                    <h3>Professional Summary</h3>
                    <p>{form.summary}</p>
                  </div>
                )}

                {form.experience.some(
                  (item) =>
                    item.company ||
                    item.position ||
                    item.description
                ) && (
                  <div className="resume-preview-section">
                    <h3>Work Experience</h3>

                    {form.experience.map((item, index) => (
                      <div
                        className="resume-preview-item"
                        key={index}
                      >
                        <strong>{item.position}</strong>

                        <p>
                          {item.company}
                          {item.startDate &&
                            ` | ${item.startDate}`}
                          {item.endDate &&
                            ` - ${item.endDate}`}
                        </p>

                        <p>{item.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                {form.projects.some(
                  (item) =>
                    item.name ||
                    item.description ||
                    item.technologies ||
                    item.link
                ) && (
                  <div className="resume-preview-section">
                    <h3>Projects</h3>

                    {form.projects.map((item, index) => (
                      <div
                        className="resume-preview-item"
                        key={index}
                      >
                        <strong>{item.name}</strong>

                        <p>{item.description}</p>

                        {item.technologies && (
                          <p>
                            Technologies: {item.technologies}
                          </p>
                        )}

                        {item.link && (
                          <p>{item.link}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {form.education.some(
                  (item) =>
                    item.institution ||
                    item.degree ||
                    item.year
                ) && (
                  <div className="resume-preview-section">
                    <h3>Education</h3>

                    {form.education.map((item, index) => (
                      <div
                        className="resume-preview-item"
                        key={index}
                      >
                        <strong>{item.degree}</strong>

                        <p>
                          {item.institution}
                          {item.year && ` | ${item.year}`}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {skillsList.length > 0 && (
                  <div className="resume-preview-section">
                    <h3>Skills</h3>

                    <div className="resume-skill-list">
                      {skillsList.map((skill, index) => (
                        <span key={index}>{skill}</span>
                      ))}
                    </div>
                  </div>
                )}

                {!form.summary &&
                  form.experience.length === 0 &&
                  form.projects.length === 0 &&
                  !form.education.some(
                    (item) =>
                      item.institution ||
                      item.degree ||
                      item.year
                  ) &&
                  skillsList.length === 0 && (
                    <div className="resume-preview-empty">
                      <FileText size={35} />

                      <p>
                        Your resume preview will appear here
                        as you enter your details.
                      </p>
                    </div>
                  )}
              </article>
            </div>

            <p className="builder-preview-note">
              <Eye size={15} />
              Changes appear here automatically.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}

export default ResumeBuilder;