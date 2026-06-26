import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuthStore from "../../utils/authStore";
import { Building2, Eye, EyeOff } from "lucide-react";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form);
      toast.success(`Welcome back, ${user.firstName}!`);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)",
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <div style={{
        background: "#fff", borderRadius: 16, padding: 40, width: "100%", maxWidth: 420,
        boxShadow: "0 25px 50px rgba(0,0,0,0.3)",
      }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <Building2 size={48} color="#3b82f6" style={{ marginBottom: 12 }} />
          <h1 style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", margin: 0 }}>NexaBank</h1>
          <p style={{ color: "#64748b", marginTop: 4 }}>Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 6, color: "#374151" }}>
              Email Address
            </label>
            <input
              type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: 24, position: "relative" }}>
            <label style={{ display: "block", fontWeight: 600, marginBottom: 6, color: "#374151" }}>
              Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showPw ? "text" : "password"} required value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                style={{ ...inputStyle, paddingRight: 44 }}
              />
              <button type="button" onClick={() => setShowPw(!showPw)}
                style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#64748b" }}>
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} style={btnStyle}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 20, color: "#64748b" }}>
          Don't have an account?{" "}
          <Link to="/register" style={{ color: "#3b82f6", fontWeight: 600, textDecoration: "none" }}>
            Create one
          </Link>
        </p>

        <div style={{ marginTop: 24, padding: 16, background: "#f0f9ff", borderRadius: 8, fontSize: 13, color: "#0369a1" }}>
          <strong>Demo Admin:</strong> admin@nexabank.com / Admin@2024
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "12px 14px", border: "1px solid #d1d5db",
  borderRadius: 8, fontSize: 15, outline: "none", boxSizing: "border-box",
  transition: "border-color 0.2s",
};

const btnStyle = {
  width: "100%", padding: "14px", background: "#3b82f6", color: "#fff",
  border: "none", borderRadius: 8, fontSize: 16, fontWeight: 700,
  cursor: "pointer", transition: "background 0.2s",
};
