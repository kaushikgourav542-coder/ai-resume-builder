import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { jsPDF } from "jspdf";
import { ArrowLeft, Download, Edit3, Check, Copy, Sparkles } from "lucide-react";

import API from "../services/api";
import "./resumeview.css";

const TEMPLATE_OPTIONS = [
  { value: "ats-friendly", label: "ATS-Friendly", description: "Clean layout, easy for applicant tracking systems." },
  { value: "modern", label: "Modern", description: "Contemporary styling with a bold accent." },
  { value: "professional", label: "Professional", description: "A polished, traditional professional look." },
  { value: "minimal", label: "Minimal", description: "Simple typography with minimal decoration." },
];

function safe(value) {
  return value === null || value === undefined ? "" : String(value);
}

  function ResumeView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [templateMessage, setTemplateMessage] = useState("");
  const [atsReport, setAtsReport] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [keywordReport, setKeywordReport] = useState(null);
  const [coverLetterJobDescription, setCoverLetterJobDescription] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [coverLetterLoading, setCoverLetterLoading] = useState(false);
  const [coverLetterError, setCoverLetterError] = useState("");
  const [coverLetterCopied, setCoverLetterCopied] = useState(false);
  const [versions, setVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionsError, setVersionsError] = useState("");
  const [restoringVersion, setRestoringVersion] = useState("");
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    const fetchResume = async () => {
      try {
        setLoading(true);
        setError("");
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login");
          return;
        }

        const response = await API.get(`/resumes/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const resumeData =
          response.data?.resume ||
          response.data?.data?.resume ||
          response.data?.data ||
          response.data;

        if (!resumeData?._id) {
          throw new Error("Resume data nahi mila.");
        }
        setResume(resumeData);
      } catch (err) {
        console.error("Resume loading error:", err);
        setError(
          err.response?.data?.message ||
          err.message ||
          "Resume load nahi ho paya."
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchResume();
    else {
      setError("Invalid resume ID.");
      setLoading(false);
    }
  }, [id, navigate]);

  const changeTemplate = async (event) => {
    const nextTemplate = event.target.value;
    if (!resume || nextTemplate === (resume.template || "ats-friendly")) return;

    const previousTemplate = resume.template || "ats-friendly";
    setResume((current) => ({ ...current, template: nextTemplate }));
    setSavingTemplate(true);
    setTemplateMessage("");

    try {
      const token = localStorage.getItem("token");
      await API.put(
        `/resumes/${resume._id}`,
        { template: nextTemplate },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTemplateMessage("Template saved successfully.");
    } catch (err) {
      console.error("Template update error:", err);
      setResume((current) => ({ ...current, template: previousTemplate }));
      setTemplateMessage(
        err.response?.data?.message || "Template save nahi ho paya. Please try again."
      );
    } finally {
      setSavingTemplate(false);
    }
  };

  const checkATSScore = () => {
    if (!resume) return;

    const info = resume.personalInfo || {};
    const experience = Array.isArray(resume.experience) ? resume.experience : [];
    const education = Array.isArray(resume.education) ? resume.education : [];
    const projects = Array.isArray(resume.projects) ? resume.projects : [];
    const skillList = Array.isArray(resume.skills)
      ? resume.skills.filter(Boolean)
      : safe(resume.skills).split(",").map((item) => item.trim()).filter(Boolean);

    const checks = [
      {
        label: "Full name is provided",
        passed: Boolean(safe(info.fullName).trim()),
        tip: "Add your full name in the personal information section.",
        points: 10,
      },
      {
        label: "Email address is provided",
        passed: Boolean(safe(info.email).trim() && /\\S+@\\S+\\.\\S+/.test(info.email)),
        tip: "Add a valid professional email address.",
        points: 10,
      },
      {
        label: "Phone number is provided",
        passed: Boolean(safe(info.phone).trim()),
        tip: "Add a reachable phone number with country code if relevant.",
        points: 5,
      },
      {
        label: "Professional summary is present",
        passed: safe(resume.summary).trim().length >= 40,
        tip: "Write a concise 2–4 line professional summary relevant to the role.",
        points: 10,
      },
      {
        label: "Education details are present",
        passed: education.some((item) => item.degree || item.institution),
        tip: "Add your degree, institution and graduation year.",
        points: 10,
      },
      {
        label: "Skills section has at least 3 skills",
        passed: skillList.length >= 3,
        tip: "Add at least 3 relevant technical and role-specific skills.",
        points: 10,
      },
      {
        label: "Projects or experience are included",
        passed: experience.some((item) => item.position || item.description) ||
          projects.some((item) => item.name || item.description),
        tip: "Add relevant projects or work experience with clear descriptions.",
        points: 15,
      },
      {
        label: "Project technologies are specified",
        passed: projects.some((item) =>
          Array.isArray(item.technologies)
            ? item.technologies.length > 0
            : Boolean(safe(item.technologies).trim())
        ),
        tip: "Mention the technologies used in each relevant project.",
        points: 10,
      },
      {
        label: "Descriptions use action-oriented language",
        passed: [...experience, ...projects].some((item) =>
          /\\b(built|developed|designed|implemented|created|managed|improved|optimized|deployed|led)\\b/i.test(
            `${safe(item.position)} ${safe(item.description)}`
          )
        ),
        tip: "Start bullet points with action verbs such as Built, Developed, Implemented or Optimized—only where accurate.",
        points: 10,
      },
      {
        label: "Descriptions include measurable outcomes",
        passed: [...experience, ...projects].some((item) =>
          /\\b\\d+(%|\\+|x|\\s*(users|clients|projects|hours|days|months|years))?\\b/i.test(safe(item.description))
        ),
        tip: "Where truthful, add measurable results such as users served, time saved or performance improved. Never invent numbers.",
        points: 10,
      },
    ];

    const total = checks.reduce((sum, item) => sum + item.points, 0);
    const earned = checks.reduce((sum, item) => sum + (item.passed ? item.points : 0), 0);
    const score = Math.round((earned / total) * 100);
    const passedCount = checks.filter((item) => item.passed).length;

    setAtsReport({
      score,
      passedCount,
      totalCount: checks.length,
      checks,
      suggestions: checks.filter((item) => !item.passed).map((item) => item.tip),
    });
  };

  const checkJobKeywords = () => {
    if (!resume || !jobDescription.trim()) {
      setKeywordReport({
        error: "Please paste the job description first.",
      });
      return;
    }

    const info = resume.personalInfo || {};
    const experience = Array.isArray(resume.experience) ? resume.experience : [];
    const education = Array.isArray(resume.education) ? resume.education : [];
    const projects = Array.isArray(resume.projects) ? resume.projects : [];
    const skillList = Array.isArray(resume.skills)
      ? resume.skills
      : safe(resume.skills).split(",").map((item) => item.trim()).filter(Boolean);

    const resumeText = [
      info.fullName, info.email, info.address, info.linkedin, info.github,
      resume.summary,
      ...skillList,
      ...experience.flatMap((item) => [
        item.position, item.company, item.description, item.startDate, item.endDate,
      ]),
      ...education.flatMap((item) => [item.degree, item.institution, item.year]),
      ...projects.flatMap((item) => [
        item.name,
        item.description,
        Array.isArray(item.technologies)
          ? item.technologies.join(" ")
          : item.technologies,
      ]),
    ].filter(Boolean).join(" ").toLowerCase();

    const normalize = (value) =>
      safe(value).toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").replace(/\s+/g, " ").trim();

    const stopWords = new Set([
      "the", "and", "for", "with", "you", "your", "our", "are", "will", "this",
      "that", "from", "have", "has", "had", "was", "were", "can", "all", "any",
      "who", "what", "when", "where", "how", "why", "their", "they", "them",
      "its", "into", "about", "across", "within", "using", "use", "used", "work",
      "working", "role", "team", "job", "candidate", "years", "year", "experience",
      "skills", "ability", "strong", "good", "excellent", "required", "preferred",
      "including", "such", "etc", "must", "should", "would", "more", "least",
      "plus", "also", "both", "other", "new", "based", "related", "ensure",
    ]);

    const rawTerms = jobDescription.match(/[a-zA-Z0-9]+(?:[.+#/-][a-zA-Z0-9+#]+)*/g) || [];
    const keywords = [];
    const seen = new Set();

    rawTerms.forEach((term) => {
      const cleaned = normalize(term);
      if (
        cleaned.length < 3 ||
        stopWords.has(cleaned) ||
        /^\d+$/.test(cleaned) ||
        seen.has(cleaned)
      ) return;

      seen.add(cleaned);
      keywords.push(cleaned);
    });

    const resumeNormalized = normalize(resumeText);
    const results = keywords.map((keyword) => {
      const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matched = new RegExp(`(^| )${escaped}( |$)`, "i").test(resumeNormalized);
      return { keyword, matched };
    });

    const matched = results.filter((item) => item.matched);
    const missing = results.filter((item) => !item.matched);
    const score = results.length
      ? Math.round((matched.length / results.length) * 100)
      : 0;

    setKeywordReport({
      score,
      total: results.length,
      matched,
      missing,
      error: results.length
        ? ""
        : "No useful keywords could be identified. Try pasting a more detailed job description.",
    });
  };

  const generateCoverLetter = async () => {
    if (!resume) return;
    if (!coverLetterJobDescription.trim()) {
      setCoverLetterError("Please paste the job description first.");
      return;
    }

    const info = resume.personalInfo || {};
    const experience = Array.isArray(resume.experience) ? resume.experience : [];
    const education = Array.isArray(resume.education) ? resume.education : [];
    const projects = Array.isArray(resume.projects) ? resume.projects : [];
    const skillList = Array.isArray(resume.skills)
      ? resume.skills
      : safe(resume.skills).split(",").map((item) => item.trim()).filter(Boolean);

    const resumeDetails = [
      `Name: ${safe(info.fullName)}`,
      `Email: ${safe(info.email)}`,
      `Phone: ${safe(info.phone)}`,
      `Professional Summary: ${safe(resume.summary)}`,
      `Skills: ${skillList.join(", ")}`,
      `Education: ${education.map((item) =>
        [item.degree, item.institution, item.year].filter(Boolean).join(" - ")
      ).join("; ")}`,
      `Experience: ${experience.map((item) =>
        [item.position, item.company, item.startDate, item.endDate || item.duration, item.description]
          .filter(Boolean).join(" - ")
      ).join("; ")}`,
      `Projects: ${projects.map((item) =>
        [item.name, item.description, Array.isArray(item.technologies)
          ? item.technologies.join(", ")
          : item.technologies].filter(Boolean).join(" - ")
      ).join("; ")}`,
    ].join("\\n");

    const promptContext = `Create a tailored professional cover letter using the candidate details and job description below.

CANDIDATE RESUME DETAILS:
${resumeDetails}

JOB DESCRIPTION:
${coverLetterJobDescription.trim()}`;

    try {
      setCoverLetterLoading(true);
      setCoverLetterError("");
      setCoverLetterCopied(false);
      const response = await API.post("/ai/improve", {
        text: promptContext,
        type: "coverLetter",
      });
      const generated =
        response.data?.improvedText ||
        response.data?.data?.improvedText ||
        "";
      if (!generated.trim()) {
        throw new Error("AI did not return a cover letter. Please try again.");
      }
      setCoverLetter(generated.trim());
    } catch (err) {
      console.error("Cover letter generation error:", err);
      setCoverLetterError(
        err.response?.data?.message ||
        err.message ||
        "Cover letter generate nahi ho paya. Please try again."
      );
    } finally {
      setCoverLetterLoading(false);
    }
  };

  const copyCoverLetter = async () => {
    if (!coverLetter.trim()) return;
    try {
      await navigator.clipboard.writeText(coverLetter);
      setCoverLetterCopied(true);
      window.setTimeout(() => setCoverLetterCopied(false), 2000);
    } catch (err) {
      console.error("Copy cover letter error:", err);
      setCoverLetterError("Copy nahi ho paya. Text select karke manually copy karein.");
    }
  };

  const downloadCoverLetterPDF = () => {
    if (!coverLetter.trim()) {
      setCoverLetterError("Pehle cover letter generate karein.");
      return;
    }

    try {
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 22;
      const contentWidth = pageWidth - margin * 2;
      const info = resume?.personalInfo || {};
      const fullName = safe(info.fullName).trim() || "Applicant";
      const accent = [55, 65, 145];
      let y = 25;

      const ensureSpace = (height) => {
        if (y + height > pageHeight - 22) {
          doc.addPage();
          y = 25;
        }
      };

      doc.setFont("helvetica", "bold");
      doc.setFontSize(19);
      doc.setTextColor(...accent);
      doc.text(fullName, margin, y);
      y += 8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(90, 100, 115);
      const contact = [info.email, info.phone, info.linkedin].filter(Boolean).join("  |  ");
      if (contact) {
        const contactLines = doc.splitTextToSize(contact, contentWidth);
        contactLines.forEach((line) => {
          ensureSpace(5);
          doc.text(line, margin, y);
          y += 5;
        });
      }

      y += 5;
      doc.setDrawColor(...accent);
      doc.setLineWidth(0.6);
      doc.line(margin, y, pageWidth - margin, y);
      y += 12;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(15);
      doc.setTextColor(35, 45, 65);
      doc.text("COVER LETTER", margin, y);
      y += 12;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(45, 50, 60);

      const paragraphs = coverLetter.replace(/\r\n/g, "\n").split("\n");
      const lineHeight = 5.6;

      paragraphs.forEach((paragraph) => {
        const trimmed = paragraph.trim();
        if (!trimmed) {
          y += 4;
          ensureSpace(4);
          return;
        }

        const lines = doc.splitTextToSize(trimmed, contentWidth);
        lines.forEach((line) => {
          ensureSpace(lineHeight);
          doc.text(line, margin, y);
          y += lineHeight;
        });
        y += 2;
      });

      const fileName = fullName
        .replace(/\s+/g, "_")
        .replace(/[^a-zA-Z0-9_-]/g, "") || "Applicant";
      doc.save(`${fileName}_Cover_Letter.pdf`);
      setCoverLetterError("");
    } catch (err) {
      console.error("Cover letter PDF download error:", err);
      setCoverLetterError("Cover letter PDF download nahi ho paya. Dobara try karein.");
    }
  };

  const loadVersionHistory = async () => {
    try {
      setVersionsLoading(true);
      setVersionsError("");
      const token = localStorage.getItem("token");
      const response = await API.get(`/resumes/${id}/versions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = response.data?.versions || response.data?.data?.versions || response.data?.data || response.data;
      setVersions(Array.isArray(data) ? data : []);
      setVersionsOpen(true);
    } catch (err) {
      console.error("Version history error:", err);
      setVersionsError(err.response?.data?.message || "Version history load nahi ho payi.");
      setVersionsOpen(true);
    } finally {
      setVersionsLoading(false);
    }
  };

  const restoreVersion = async (versionId) => {
    const confirmed = window.confirm("Kya aap is previous version ko restore karna chahte hain? Current resume bhi history mein save ho jayega.");
    if (!confirmed) return;

    try {
      setRestoringVersion(versionId);
      setVersionsError("");
      const token = localStorage.getItem("token");
      const response = await API.post(
        `/resumes/${id}/versions/${versionId}/restore`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const restored = response.data?.resume || response.data?.data?.resume || response.data?.data || response.data;
      if (!restored?._id) throw new Error("Restored resume data nahi mila.");
      setResume(restored);
      await loadVersionHistory();
      setVersionsError("");
    } catch (err) {
      console.error("Version restore error:", err);
      setVersionsError(err.response?.data?.message || err.message || "Version restore nahi ho paya.");
    } finally {
      setRestoringVersion("");
    }
  };

  const managePublicSharing = async (enable) => {
    if (!resume) return;
    try {
      setShareLoading(true);
      setShareMessage("");
      const response = await API.patch(`/resumes/${resume._id}/sharing`, { isPublic: enable });
      const data = response.data?.resume || response.data?.data?.resume || response.data?.data || response.data;
      if (data?.isPublic !== undefined) setResume((current) => ({ ...current, ...data }));
      if (enable) {
        const token = data?.shareToken || response.data?.shareToken;
        if (!token) throw new Error("Share link token response mein nahi mila.");
        const link = `${window.location.origin}/public-resume/${token}`;
        setShareLink(link);
        setShareMessage("Public sharing enabled. Link copy karke share kar sakte hain.");
      } else {
        setShareLink("");
        setShareMessage("Public sharing disabled. Purana link ab kaam nahi karega.");
      }
    } catch (err) {
      console.error("Public sharing error:", err);
      setShareMessage(err.response?.data?.message || err.message || "Sharing setting update nahi ho payi.");
    } finally {
      setShareLoading(false);
    }
  };

  const copyShareLink = async () => {
    if (!shareLink) return;
    try {
      await navigator.clipboard.writeText(shareLink);
      setShareCopied(true);
      setShareMessage("Link copied successfully.");
      window.setTimeout(() => setShareCopied(false), 2000);
    } catch (err) {
      setShareMessage("Link copy nahi hua. Link ko manually select karke copy karein.");
    }
  };

  const downloadPDF = () => {
    if (!resume) return;

    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 18;
      const contentWidth = pageWidth - margin * 2;
      const template = resume.template || "ats-friendly";
      const accent =
        template === "modern" ? [79, 70, 229] :
        template === "professional" ? [15, 118, 110] :
        template === "minimal" ? [71, 85, 105] : [30, 41, 59];

      let y = 20;
      const addPageIfNeeded = (height = 10) => {
        if (y + height > pageHeight - 18) {
          doc.addPage();
          y = 20;
        }
      };

      const addHeading = (heading) => {
        addPageIfNeeded(15);
        y += 5;
        doc.setTextColor(...accent);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.text(heading, margin, y);
        y += 3;
        doc.setDrawColor(...accent);
        doc.setLineWidth(0.3);
        doc.line(margin, y, pageWidth - margin, y);
        y += 7;
        doc.setTextColor(40, 40, 40);
      };

      const addText = (value, fontSize = 10, bold = false) => {
        if (!value) return;
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(fontSize);
        const lines = doc.splitTextToSize(safe(value), contentWidth);
        const lineHeight = fontSize * 0.48 + 2;
        lines.forEach((line) => {
          addPageIfNeeded(lineHeight);
          doc.text(line, margin, y);
          y += lineHeight;
        });
      };

      const info = resume.personalInfo || {};
      doc.setTextColor(...accent);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(template === "minimal" ? 20 : 22);
      doc.text(safe(info.fullName) || "Your Name", margin, y);
      y += 9;

      const contact = [
        info.email, info.phone, info.address, info.linkedin, info.github,
      ].filter(Boolean).join(" | ");
      doc.setTextColor(75, 85, 99);
      addText(contact, 9);

      if (resume.summary) {
        addHeading("Professional Summary");
        addText(resume.summary);
      }

      if (resume.experience?.length) {
        addHeading("Experience");
        resume.experience.forEach((item) => {
          addText(item.position || "Position", 11, true);
          addText(item.company);
          const duration = [item.startDate, item.endDate || item.duration].filter(Boolean).join(" - ");
          addText(duration, 9);
          addText(item.description);
          y += 4;
        });
      }

      if (resume.education?.length) {
        addHeading("Education");
        resume.education.forEach((item) => {
          addText(item.degree || "Degree", 11, true);
          addText(item.institution);
          if (item.year) addText(item.year, 9);
          y += 4;
        });
      }

      if (resume.projects?.length) {
        addHeading("Projects");
        resume.projects.forEach((item) => {
          addText(item.name || "Project", 11, true);
          addText(item.description);
          const technologies = Array.isArray(item.technologies)
            ? item.technologies.join(", ")
            : safe(item.technologies);
          if (technologies) addText(`Technologies: ${technologies}`, 9);
          if (item.link) addText(`Link: ${item.link}`, 9);
          y += 4;
        });
      }

      const skills = Array.isArray(resume.skills)
        ? resume.skills
        : safe(resume.skills).split(",").map((item) => item.trim()).filter(Boolean);

      if (skills.length) {
        addHeading("Skills");
        addText(skills.join(", "));
      }

      const fileName = (safe(info.fullName) || "My_Resume")
        .trim()
        .replace(/\s+/g, "_")
        .replace(/[^a-zA-Z0-9_-]/g, "");
      doc.save(`${fileName}_${template}_Resume.pdf`);
    } catch (err) {
      console.error("PDF download error:", err);
      alert("PDF download nahi ho paya. Dobara try karein.");
    }
  };

  if (loading) {
    return (
      <main className="resume-view-state">
        <h2>Resume load ho raha hai...</h2>
        <p>Please wait.</p>
      </main>
    );
  }

  if (error || !resume) {
    return (
      <main className="resume-view-state">
        <h2>Resume nahi mila</h2>
        <p>{error || "This resume may have been deleted."}</p>
        <button className="rv-primary-button" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={17} /> Dashboard par wapas
        </button>
      </main>
    );
  }

  const info = resume.personalInfo || {};
  const selectedTemplate = resume.template || "ats-friendly";
  const skills = Array.isArray(resume.skills)
    ? resume.skills
    : safe(resume.skills).split(",").map((item) => item.trim()).filter(Boolean);

  return (
    <main className="resume-view-page">
      <header className="resume-view-toolbar">
        <button className="rv-secondary-button" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={17} /><span>Dashboard</span>
        </button>

        <div className="resume-view-actions">
          <button className="rv-secondary-button" onClick={() => navigate(`/edit-resume/${resume._id}`)}>
            <Edit3 size={17} /><span>Edit Resume</span>
          </button>
          <button className="rv-secondary-button" onClick={loadVersionHistory} disabled={versionsLoading}>
            <span>{versionsLoading ? "Loading History..." : "Version History"}</span>
          </button>
          <button className={resume.isPublic ? "rv-secondary-button" : "rv-primary-button"} onClick={() => managePublicSharing(!resume.isPublic)} disabled={shareLoading}>
            <span>{shareLoading ? "Updating..." : resume.isPublic ? "Disable Sharing" : "Share Resume"}</span>
          </button>
          <button className="rv-primary-button" onClick={downloadPDF}>
            <Download size={17} /><span>Download PDF</span>
          </button>
        </div>
      </header>

      <section className="public-sharing-panel" aria-label="Public resume sharing">
        <div>
          <span className="ats-eyebrow">PUBLIC PROFILE LINK</span>
          <h2>{resume.isPublic ? "Your resume is public" : "Share your resume"}</h2>
          <p>{resume.isPublic ? "Anyone with the secure link can view this resume without signing in." : "Enable sharing to create a private, hard-to-guess link. You can disable it anytime."}</p>
        </div>
        {resume.isPublic && shareLink && (
          <div className="public-share-link-row">
            <a className="public-share-url" href={shareLink} target="_blank" rel="noopener noreferrer">{shareLink}</a>
            <button type="button" className="public-share-copy" onClick={copyShareLink}>
              <Copy size={16} /> {shareCopied ? "Copied" : "Copy Link"}
            </button>
            <button
              type="button"
              className="public-share-whatsapp"
              onClick={() => {
                const message = `Here is my resume:\n\n${shareLink}`;
                window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
              }}
            >
              Share on WhatsApp
            </button>
          </div>
        )}
        {resume.isPublic && !shareLink && (
          <button type="button" className="public-share-copy" onClick={async () => {
            try {
              const response = await API.get(`/resumes/${resume._id}/sharing`);
              const token = response.data?.shareToken || response.data?.resume?.shareToken;
              if (token) setShareLink(`${window.location.origin}/public-resume/${token}`);
            } catch (err) { setShareMessage(err.response?.data?.message || "Share link load nahi ho paya."); }
          }}>Show Share Link</button>
        )}
        {shareMessage && <p className="public-share-message" role="status">{shareMessage}</p>}
      </section>

      {versionsOpen && (
        <section className="version-history-panel" aria-label="Resume version history">
          <div className="version-history-heading">
            <div>
              <span className="ats-eyebrow">RESUME BACKUPS</span>
              <h2>Resume Version History</h2>
              <p>Previous saved versions. Restore karne se current resume bhi history mein save ho jayega.</p>
            </div>
            <button type="button" className="version-close-button" onClick={() => setVersionsOpen(false)}>Close</button>
          </div>
          {versionsError && <p className="version-history-error" role="alert">{versionsError}</p>}
          {versionsLoading ? (
            <p className="version-history-empty">Loading versions...</p>
          ) : versions.length === 0 ? (
            <p className="version-history-empty">Abhi koi previous version available nahi hai. Resume edit karne ke baad versions yahan dikhenge.</p>
          ) : (
            <div className="version-history-list">
              {[...versions].reverse().map((version, index) => (
                <article className="version-history-item" key={version._id || index}>
                  <div className="version-history-copy">
                    <strong>{version.title || resume.title || "Resume"} — Version {versions.length - index}</strong>
                    <span>{version.savedAt ? new Date(version.savedAt).toLocaleString() : "Saved date unavailable"}</span>
                    <small>{version.personalInfo?.fullName || "Candidate"} · {version.template || "ats-friendly"} template</small>
                  </div>
                  <button
                    type="button"
                    className="version-restore-button"
                    onClick={() => restoreVersion(version._id)}
                    disabled={!version._id || Boolean(restoringVersion)}
                  >
                    {restoringVersion === version._id ? "Restoring..." : "Restore this version"}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="ats-checker" aria-label="ATS resume checker">
        <div className="ats-checker-intro">
          <div>
            <span className="ats-eyebrow">RESUME ANALYSIS</span>
            <h2>ATS Resume Score Checker</h2>
            <p>Check your resume structure and get practical improvement suggestions.</p>
          </div>
          <button type="button" className="ats-check-button" onClick={checkATSScore}>
            Check ATS Score
          </button>
        </div>

        {atsReport && (
          <div className="ats-report" aria-live="polite">
            <div className="ats-score-wrap">
              <div className="ats-score-circle" style={{ "--ats-score": `${atsReport.score}%` }}>
                <strong>{atsReport.score}</strong>
                <span>/ 100</span>
              </div>
              <div>
                <h3>{atsReport.score >= 80 ? "Strong resume structure" : atsReport.score >= 60 ? "Good start — some improvements needed" : "More improvements recommended"}</h3>
                <p>{atsReport.passedCount} out of {atsReport.totalCount} checks passed.</p>
              </div>
            </div>

            <div className="ats-check-list">
              {atsReport.checks.map((item) => (
                <div className={`ats-check-item ${item.passed ? "passed" : "failed"}`} key={item.label}>
                  <span className="ats-check-icon">{item.passed ? "✓" : "!"}</span>
                  <span>{item.label}</span>
                  <strong>{item.passed ? "Pass" : "Review"}</strong>
                </div>
              ))}
            </div>

            {atsReport.suggestions.length > 0 ? (
              <div className="ats-suggestions">
                <h3>Suggestions to improve</h3>
                <ul>
                  {atsReport.suggestions.map((suggestion) => <li key={suggestion}>{suggestion}</li>)}
                </ul>
              </div>
            ) : (
              <p className="ats-all-passed">Great! All basic resume structure checks passed.</p>
            )}
            <p className="ats-disclaimer">
              This is an indicative checklist score, not a score from a real employer ATS. Actual ATS results vary by employer and job description.
            </p>
          </div>
        )}
      </section>

      <section className="keyword-matcher" aria-label="Job description keyword matcher">
        <div className="keyword-matcher-heading">
          <div>
            <span className="ats-eyebrow">JOB MATCH ANALYSIS</span>
            <h2>Resume Keyword Matcher</h2>
            <p>Paste a job description to find which of its keywords already appear in your resume.</p>
          </div>
        </div>

        <label className="keyword-input-label" htmlFor="job-description-input">
          Job Description
        </label>
        <textarea
          id="job-description-input"
          className="keyword-job-input"
          value={jobDescription}
          onChange={(event) => {
            setJobDescription(event.target.value);
            setKeywordReport(null);
          }}
          placeholder="Paste the complete job description here..."
          rows={7}
        />
        <div className="keyword-matcher-actions">
          <span>{jobDescription.trim().length} characters</span>
          <button type="button" className="keyword-match-button" onClick={checkJobKeywords}>
            Match Keywords
          </button>
        </div>

        {keywordReport && (
          <div className="keyword-report" aria-live="polite">
            {keywordReport.error ? (
              <p className="keyword-error">{keywordReport.error}</p>
            ) : (
              <>
                <div className="keyword-score-row">
                  <div className="keyword-score-circle">
                    <strong>{keywordReport.score}%</strong>
                    <span>keyword match</span>
                  </div>
                  <div>
                    <h3>
                      {keywordReport.score >= 75
                        ? "Good keyword coverage"
                        : keywordReport.score >= 45
                        ? "Some relevant keywords are missing"
                        : "Improve keyword alignment"}
                    </h3>
                    <p>
                      {keywordReport.matched.length} of {keywordReport.total} identified keywords found in your resume.
                    </p>
                  </div>
                </div>

                <div className="keyword-result-columns">
                  <div className="keyword-result-box keyword-found">
                    <h3>Found in your resume ({keywordReport.matched.length})</h3>
                    {keywordReport.matched.length ? (
                      <div className="keyword-chips">
                        {keywordReport.matched.map((item) => (
                          <span key={item.keyword}>{item.keyword}</span>
                        ))}
                      </div>
                    ) : (
                      <p>No matching keywords found yet.</p>
                    )}
                  </div>
                  <div className="keyword-result-box keyword-missing">
                    <h3>Missing keywords ({keywordReport.missing.length})</h3>
                    {keywordReport.missing.length ? (
                      <div className="keyword-chips">
                        {keywordReport.missing.map((item) => (
                          <span key={item.keyword}>{item.keyword}</span>
                        ))}
                      </div>
                    ) : (
                      <p>All identified keywords are present.</p>
                    )}
                  </div>
                </div>
                <p className="keyword-disclaimer">
                  Use only the missing keywords that genuinely describe your skills and experience. Do not add skills you do not have.
                  This is a basic text comparison, not a real ATS ranking or hiring prediction.
                </p>
              </>
            )}
          </div>
        )}
      </section>

      <section className="cover-letter-generator" aria-label="AI cover letter generator">
        <div className="cover-letter-heading">
          <div>
            <span className="ats-eyebrow">AI APPLICATION ASSISTANT</span>
            <h2>AI Cover Letter Generator</h2>
            <p>Apne resume details aur job description ke basis par tailored cover letter generate karein.</p>
          </div>
          <span className="cover-letter-ai-icon"><Sparkles size={21} /></span>
        </div>

        <label className="keyword-input-label" htmlFor="cover-letter-job-description">
          Job Description
        </label>
        <textarea
          id="cover-letter-job-description"
          className="keyword-job-input"
          value={coverLetterJobDescription}
          onChange={(event) => {
            setCoverLetterJobDescription(event.target.value);
            setCoverLetterError("");
          }}
          placeholder="Yahan target job ka complete description paste karein..."
          rows={7}
        />

        <div className="cover-letter-actions">
          <span>{coverLetterJobDescription.trim().length} characters</span>
          <button
            type="button"
            className="cover-letter-generate-button"
            onClick={generateCoverLetter}
            disabled={coverLetterLoading}
          >
            <Sparkles size={16} />
            {coverLetterLoading ? "Generating..." : "Generate Cover Letter"}
          </button>
        </div>

        {coverLetterError && <p className="cover-letter-error" role="alert">{coverLetterError}</p>}

        {coverLetter && (
          <div className="cover-letter-result">
            <div className="cover-letter-result-heading">
              <div>
                <h3>Your Generated Cover Letter</h3>
                <p>You can edit the content below before copying it.</p>
              </div>
              <div className="cover-letter-result-actions">
                <button
                  type="button"
                  className="cover-letter-download-button"
                  onClick={downloadCoverLetterPDF}
                >
                  <Download size={16} />
                  Download PDF
                </button>
                <button type="button" className="cover-letter-copy-button" onClick={copyCoverLetter}>
                  {coverLetterCopied ? <Check size={16} /> : <Copy size={16} />}
                  {coverLetterCopied ? "Copied" : "Copy Letter"}
                </button>
              </div>
            </div>
            <textarea
              className="cover-letter-output"
              aria-label="Edit generated cover letter"
              value={coverLetter}
              onChange={(event) => {
                setCoverLetter(event.target.value);
                setCoverLetterCopied(false);
              }}
              rows={14}
            />
          </div>
        )}
        <p className="cover-letter-disclaimer">
          AI-generated content ko submit karne se pehle check karein. Isme sirf wahi skills aur achievements rakhein jo aapke actual experience se match karti hain.
        </p>
      </section>

      <section className="template-picker" aria-label="Choose resume template">
        <div className="template-picker-heading">
          <div>
            <h2>Choose a Resume Template</h2>
            <p>Template change karne par aapki resume details same rahengi.</p>
          </div>
          {savingTemplate && <span className="template-status">Saving...</span>}
          {!savingTemplate && templateMessage && (
            <span className={`template-status ${templateMessage.includes("nahi") || templateMessage.includes("Please") ? "template-error" : "template-success"}`}>
              {templateMessage.includes("successfully") && <Check size={15} />}
              {templateMessage}
            </span>
          )}
        </div>

        <div className="template-options">
          {TEMPLATE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`template-option ${selectedTemplate === option.value ? "selected" : ""}`}
            >
              <input
                type="radio"
                name="resume-template"
                value={option.value}
                checked={selectedTemplate === option.value}
                onChange={changeTemplate}
                disabled={savingTemplate}
              />
              <span className={`template-swatch swatch-${option.value}`}>
                <span />
                <span />
                <span />
              </span>
              <span className="template-option-copy">
                <strong>{option.label}</strong>
                <small>{option.description}</small>
              </span>
              {selectedTemplate === option.value && <Check className="template-check" size={18} />}
            </label>
          ))}
        </div>
      </section>

      <article className={`resume-paper template-${selectedTemplate}`}>
        <div className="resume-paper-header">
          <h1>{info.fullName || "Your Name"}</h1>
          <p className="resume-paper-contact">
            {[info.email, info.phone, info.address, info.linkedin, info.github].filter(Boolean).join(" • ")}
          </p>
        </div>

        {resume.summary && (
          <section className="resume-paper-section">
            <h2>Professional Summary</h2>
            <p>{resume.summary}</p>
          </section>
        )}

        {!!resume.experience?.length && (
          <section className="resume-paper-section">
            <h2>Experience</h2>
            {resume.experience.map((item, index) => (
              <div className="resume-paper-item" key={item._id || index}>
                <div className="resume-paper-item-heading">
                  <strong>{item.position || "Position"}</strong>
                  <span>{[item.startDate, item.endDate || item.duration].filter(Boolean).join(" – ")}</span>
                </div>
                {item.company && <div className="resume-paper-muted">{item.company}</div>}
                {item.description && <p>{item.description}</p>}
              </div>
            ))}
          </section>
        )}

        {!!resume.education?.length && (
          <section className="resume-paper-section">
            <h2>Education</h2>
            {resume.education.map((item, index) => (
              <div className="resume-paper-item" key={item._id || index}>
                <div className="resume-paper-item-heading">
                  <strong>{item.degree || "Degree"}</strong>
                  <span>{item.year}</span>
                </div>
                {item.institution && <div className="resume-paper-muted">{item.institution}</div>}
              </div>
            ))}
          </section>
        )}

        {!!resume.projects?.length && (
          <section className="resume-paper-section">
            <h2>Projects</h2>
            {resume.projects.map((item, index) => (
              <div className="resume-paper-item" key={item._id || index}>
                <strong>{item.name || "Project"}</strong>
                {item.description && <p>{item.description}</p>}
                {!!item.technologies?.length && (
                  <div className="resume-paper-muted">
                    {Array.isArray(item.technologies) ? item.technologies.join(", ") : item.technologies}
                  </div>
                )}
                {item.link && <a href={item.link} target="_blank" rel="noreferrer">{item.link}</a>}
              </div>
            ))}
          </section>
        )}

        {!!skills.length && (
          <section className="resume-paper-section">
            <h2>Skills</h2>
            <p>{skills.join(" • ")}</p>
          </section>
        )}
      </article>
    </main>
  );
}

export default ResumeView;
