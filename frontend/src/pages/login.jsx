import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Sparkles, ShieldCheck } from "lucide-react";
import API from "../services/api";

function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await API.post("/auth/login", form);

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      navigate("/dashboard");
    } catch (error) {
      alert(error.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="login-layout">
      <section className="login-hero">
        <div className="brand">
          <div className="brand-icon">
            <FileText size={25} />
          </div>
          <span>ResumeAI</span>
        </div>

        <div className="hero-content">
          <span className="hero-tag">
            <Sparkles size={15} /> YOUR CAREER, YOUR FUTURE
          </span>

          <h1>
            Build a resume
            <br />
            that gets you <span>hired.</span>
          </h1>

          <p>
            Create professional resumes, highlight your strengths,
            and take the next step in your career.
          </p>

          <div className="hero-feature">
            <ShieldCheck size={20} />
            <span>Your career journey starts here.</span>
          </div>
        </div>

        <div className="hero-footer">
          © 2026 ResumeAI. All rights reserved.
        </div>
      </section>

      <section className="login-form-section">
        <form className="login-card" onSubmit={handleSubmit}>
          <div className="mobile-brand">
            <FileText size={24} /> ResumeAI
          </div>

          <span className="form-label">WELCOME BACK</span>

          <h2>Sign in to your account</h2>

          <p className="form-description">
            Enter your details to continue building your future.
          </p>

          <label>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Enter your password"
            value={form.password}
            onChange={handleChange}
            required
          />

          <button type="submit" className="login-button">
            Sign In <span>→</span>
          </button>

          <div className="register-text">
            Don't have an account?
            <Link to="/register"> Create account</Link>
          </div>
        </form>
      </section>
    </div>
  );
}

export default Login;