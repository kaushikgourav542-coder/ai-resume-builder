import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Sparkles, ShieldCheck } from "lucide-react";
import API from "../services/api";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password.length < 6) {
      alert("Password must contain at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/auth/register", form);

      localStorage.setItem("token", response.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      navigate("/dashboard");
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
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
            <Sparkles size={15} />
            START YOUR JOURNEY
          </span>

          <h1>
            Your next career
            <br />
            opportunity starts <span>here.</span>
          </h1>

          <p>
            Create your account and start building
            professional resumes that make you stand out.
          </p>

          <div className="hero-feature">
            <ShieldCheck size={20} />
            <span>Build your future with confidence.</span>
          </div>

        </div>

        <div className="hero-footer">
          © 2026 ResumeAI. All rights reserved.
        </div>

      </section>

      <section className="login-form-section">

        <form className="login-card" onSubmit={handleSubmit}>

          <span className="form-label">
            CREATE ACCOUNT
          </span>

          <h2>Create your account</h2>

          <p className="form-description">
            Join ResumeAI and start creating your professional resume.
          </p>

          <label htmlFor="name">
            Full Name
          </label>

          <input
            type="text"
            id="name"
            name="name"
            placeholder="Enter your full name"
            value={form.name}
            onChange={handleChange}
            required
            autoComplete="name"
          />

          <label htmlFor="email">
            Email Address
          </label>

          <input
            type="email"
            id="email"
            name="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={handleChange}
            required
            autoComplete="email"
          />

          <label htmlFor="password">
            Password
          </label>

          <input
            type="password"
            id="password"
            name="password"
            placeholder="Minimum 6 characters"
            value={form.password}
            onChange={handleChange}
            required
            minLength={6}
            autoComplete="new-password"
          />

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
            {!loading && <span>→</span>}
          </button>

          <div className="register-text">
            Already have an account?
            <Link to="/login"> Sign In</Link>
          </div>

        </form>

      </section>

    </div>
  );
}

export default Register;