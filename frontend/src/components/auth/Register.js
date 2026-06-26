import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuthStore from "../../utils/authStore";
import { Building2 } from "lucide-react";

export default function Register() {
  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", password: "", phone: "",
    nationalId: "", dateOfBirth: "",
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuthStore();
  const navigate = useNavigate();

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      toast.success("Account created successfully!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
    }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 40, width: "100%", maxWidth: 520, boxShadow: "0 25px 50px rgba(0,0,0,0.3)" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <Building2 size={40} color="#3b82f6" />
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: "8px 0 4px" }}>Open an Account</h1>
          <p style={{ color: "#64748b" }}>Join NexaBank today</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { key: "firstName", label: "First Name", type: "text" },
              { key: "lastName", label: "Last Name", type: "text" },
            ].map(({ key, label, type }) => (
              <div key={key}>
                <label style={labelStyle}>{label}</label>
                <input type={type} required value={form[key]} onChange={set(key)} style={inputStyle} />
              </div>
            ))}
          </div>
          {[
            { key: "email", label: "Email Address", type: "email" },
            { key: "password", label: "Password (min 8 chars)", type: "password" },
            { key: "phone", label: "Phone Number", type: "tel" },
            { key: "nationalId", label: "National ID / CNIC", type: "text" },
            { key: "dateOfBirth", label: "Date of Birth", type: "date" },
          ].map(({ key, label, type }) => (
            <div key={key} style={{ marginTop: 12 }}>
              <label style={labelStyle}>{label}</label>
              <input type={type} required={key !== "nationalId" && key !== "dateOfBirth"} value={form[key]} onChange={set(key)} style={inputStyle} />
            </div>
          ))}

          <button type="submit" disabled={loading} style={{ ...btnStyle, marginTop: 24 }}>
            {loading ? "Creating Account…" : "Create Account"}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: 16, color: "#64748b" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "#3b82f6", fontWeight: 600, textDecoration: "none" }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}

const labelStyle = { display: "block", fontWeight: 600, marginBottom: 4, color: "#374151", fontSize: 13 };
const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, outline: "none", boxSizing: "border-box" };
const btnStyle = { width: "100%", padding: 14, background: "#3b82f6", color: "#fff", border: "none", borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: "pointer" };
