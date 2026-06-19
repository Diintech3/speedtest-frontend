import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) return toast.error("Password must be at least 6 characters");
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success("Account created!");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%", padding: "12px 14px", fontSize: 14,
    border: "1px solid #dadce0", borderRadius: 4, outline: "none",
    color: "#202124", background: "#fff", boxSizing: "border-box",
  };

  return (
    <div style={{ minHeight: "calc(100vh - 56px)", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff", padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 400, border: "1px solid #dadce0", borderRadius: 8, padding: 40 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" style={{ margin: "0 auto 12px" }}>
            <circle cx="12" cy="12" r="10" stroke="#1a73e8" strokeWidth="1.5" />
            <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" stroke="#1a73e8" strokeWidth="1.2" fill="none" />
          </svg>
          <h2 style={{ fontSize: 20, fontWeight: 400, color: "#202124", marginBottom: 8 }}>Create account</h2>
          <p style={{ fontSize: 13, color: "#5f6368" }}>Start testing your internet speed</p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <label style={{ fontSize: 12, color: "#5f6368", display: "block", marginBottom: 6 }}>Full name</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your name" required style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "#1a73e8")}
              onBlur={(e) => (e.target.style.borderColor = "#dadce0")} />
          </div>

          <div>
            <label style={{ fontSize: 12, color: "#5f6368", display: "block", marginBottom: 6 }}>Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com" required style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "#1a73e8")}
              onBlur={(e) => (e.target.style.borderColor = "#dadce0")} />
          </div>

          <div>
            <label style={{ fontSize: 12, color: "#5f6368", display: "block", marginBottom: 6 }}>Password</label>
            <div style={{ position: "relative" }}>
              <input type={showPass ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters" required style={{ ...inputStyle, paddingRight: 44 }}
                onFocus={(e) => (e.target.style.borderColor = "#1a73e8")}
                onBlur={(e) => (e.target.style.borderColor = "#dadce0")} />
              <button type="button" onClick={() => setShowPass(!showPass)}
                style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#5f6368", fontSize: 12 }}>
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading}
            style={{ background: "#1a73e8", color: "#fff", border: "none", padding: "12px", borderRadius: 4, fontSize: 14, fontWeight: 500, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1 }}>
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "#5f6368", marginTop: 24 }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "#1a73e8", textDecoration: "none", fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
