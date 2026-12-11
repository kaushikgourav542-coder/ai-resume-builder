import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download, ExternalLink } from "lucide-react";
import { jsPDF } from "jspdf";
import API from "../services/api";
import "./publicResume.css";

const text = (value) => value == null ? "" : String(value);

export default function publicResume() {
  const { shareToken } = useParams();
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    API.get(`/resumes/public/${shareToken}`)
      .then((response) => {
        const data = response.data?.resume || response.data?.data?.resume || response.data?.data || response.data;
        if (!data?._id) throw new Error("Resume data nahi mila.");
        if (active) setResume(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "This resume link is invalid or sharing has been disabled.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [shareToken]);

  const downloadPDF = () => {
    if (!resume) return;
    const doc = new jsPDF();
    const margin = 18;
    const width = doc.internal.pageSize.getWidth() - margin * 2;
    let y = 22;
    const add = (heading, value) => {
      if (!value) return;
      const lines = doc.splitTextToSize(text(value), width);
      if (y + lines.length * 6 + 12 > 280) { doc.addPage(); y = 22; }
      doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text(heading.toUpperCase(), margin, y); y += 7;
      doc.setFont("helvetica", "normal"); doc.setFontSize(10);
      lines.forEach((line) => { if (y > 280) { doc.addPage(); y = 22; } doc.text(line, margin, y); y += 5; });
      y += 7;
    };
    const info = resume.personalInfo || {};
    doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.text(text(info.fullName) || "Resume", margin, y); y += 9;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9);
    const contact = [info.email, info.phone, info.address, info.linkedin, info.github].filter(Boolean).join(" | ");
    doc.splitTextToSize(contact, width).forEach((line) => { doc.text(line, margin, y); y += 5; }); y += 5;
    add("Professional Summary", resume.summary);
    (resume.experience || []).forEach((item) => add(item.position || "Experience", [item.company, item.startDate, item.endDate || item.duration, item.description].filter(Boolean).join(" | ")));
    (resume.education || []).forEach((item) => add(item.degree || "Education", [item.institution, item.year].filter(Boolean).join(" | ")));
    (resume.projects || []).forEach((item) => add(item.name || "Project", [item.description, Array.isArray(item.technologies) ? item.technologies.join(", ") : item.technologies, item.link].filter(Boolean).join(" | ")));
    add("Skills", Array.isArray(resume.skills) ? resume.skills.join(", ") : resume.skills);
    const filename = (text(info.fullName) || "Resume").replace(/[^a-z0-9_-]/gi, "_");
    doc.save(`${filename}_Resume.pdf`);
  };

  if (loading) return <main className="public-resume-state">Loading resume...</main>;
  if (error || !resume) return <main className="public-resume-state"><h2>Resume unavailable</h2><p>{error}</p></main>;

  const info = resume.personalInfo || {};
  const skills = Array.isArray(resume.skills) ? resume.skills : text(resume.skills).split(",").map((s) => s.trim()).filter(Boolean);
  return <main className="public-resume-page">
    <header className="public-resume-toolbar"><div><strong>Resume Preview</strong><span>Public link · No sign-in required</span></div><button onClick={downloadPDF}><Download size={17}/> Download PDF</button></header>
    <article className={`public-resume-paper template-${resume.template || "ats-friendly"}`}>
      <header className="public-resume-header"><h1>{info.fullName || "Candidate"}</h1><p>{[info.email, info.phone, info.address, info.linkedin, info.github].filter(Boolean).join("  |  ")}</p></header>
      {resume.summary && <section><h2>Professional Summary</h2><p>{resume.summary}</p></section>}
      {!!resume.experience?.length && <section><h2>Experience</h2>{resume.experience.map((item,i)=><div className="public-resume-item" key={item._id || i}><div><strong>{item.position || "Position"}</strong><span>{[item.startDate,item.endDate || item.duration].filter(Boolean).join(" – ")}</span></div>{item.company && <small>{item.company}</small>}{item.description && <p>{item.description}</p>}</div>)}</section>}
      {!!resume.education?.length && <section><h2>Education</h2>{resume.education.map((item,i)=><div className="public-resume-item" key={item._id || i}><div><strong>{item.degree || "Education"}</strong><span>{item.year}</span></div>{item.institution && <small>{item.institution}</small>}</div>)}</section>}
      {!!resume.projects?.length && <section><h2>Projects</h2>{resume.projects.map((item,i)=><div className="public-resume-item" key={item._id || i}><strong>{item.name || "Project"}</strong>{item.description && <p>{item.description}</p>}{item.technologies && <small>{Array.isArray(item.technologies) ? item.technologies.join(", ") : item.technologies}</small>}{item.link && <a href={item.link} target="_blank" rel="noreferrer"><ExternalLink size={13}/> Project link</a>}</div>)}</section>}
      {!!skills.length && <section><h2>Skills</h2><p>{skills.join(" • ")}</p></section>}
    </article>
    <footer className="public-resume-footer">Shared resume · Information displayed as provided by the candidate</footer>
  </main>;
}
