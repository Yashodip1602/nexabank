import React, { useEffect, useState } from "react";
import { adminAPI } from "../../services/api";
import toast from "react-hot-toast";
import { Users, DollarSign, Landmark, BarChart3 } from "lucide-react";

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [pendingLoans, setPendingLoans] = useState([]);
  const [tab, setTab] = useState("stats");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminAPI.getStats(), adminAPI.getUsers(), adminAPI.getPendingLoans()])
      .then(([s, u, l]) => { setStats(s.data); setUsers(u.data); setPendingLoans(l.data); })
      .catch(() => toast.error("Failed to load admin data"))
      .finally(() => setLoading(false));
  }, []);

  const toggleUser = async (id, isActive) => {
    try {
      await adminAPI.updateUserStatus(id, { isActive: !isActive });
      toast.success(`User ${!isActive ? "activated" : "suspended"}`);
      setUsers(users.map((u) => u.id === id ? { ...u, is_active: !isActive } : u));
    } catch { toast.error("Action failed"); }
  };

  const handleLoan = async (id, action) => {
    try {
      await adminAPI.approveLoan(id, { status: action });
      toast.success(`Loan ${action}`);
      setPendingLoans(pendingLoans.filter((l) => l.id !== id));
    } catch { toast.error("Action failed"); }
  };

  if (loading) return <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Loading…</div>;

  const tabs = [
    { key: "stats", label: "Overview", icon: BarChart3 },
    { key: "users", label: "Users", icon: Users },
    { key: "loans", label: `Pending Loans (${pendingLoans.length})`, icon: Landmark },
  ];

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: "#f59e0b" }}>Admin Panel</h1>
        <p style={{ color: "#64748b", marginTop: 4 }}>Manage the NexaBank platform</p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, background: "#f1f5f9", padding: 4, borderRadius: 10, marginBottom: 24, width: "fit-content" }}>
        {tabs.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setTab(key)} style={{
            padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 14,
            background: tab === key ? "#fff" : "transparent",
            color: tab === key ? "#0f172a" : "#64748b",
            boxShadow: tab === key ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
            display: "flex", alignItems: "center", gap: 6,
          }}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      {/* Stats Tab */}
      {tab === "stats" && stats && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 20, marginBottom: 24 }}>
            {[
              { label: "Total Users", value: stats.users?.total, sub: `${stats.users?.active} active`, color: "#3b82f6", icon: Users },
              { label: "Total Accounts", value: stats.accounts?.total, sub: `$${parseFloat(stats.accounts?.total_balance || 0).toLocaleString()} total balance`, color: "#10b981", icon: DollarSign },
              { label: "30-day Transactions", value: stats.recentTransactions?.total, sub: `$${parseFloat(stats.recentTransactions?.total_volume || 0).toLocaleString()} volume`, color: "#f59e0b", icon: BarChart3 },
              { label: "Pending Loans", value: pendingLoans.length, sub: "Awaiting approval", color: "#ef4444", icon: Landmark },
            ].map(({ label, value, sub, color, icon: Icon }) => (
              <div key={label} style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.08)", borderLeft: `4px solid ${color}` }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div>
                    <p style={{ margin: "0 0 4px", fontSize: 12, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>{label}</p>
                    <p style={{ margin: "0 0 4px", fontSize: 30, fontWeight: 800, color: "#0f172a" }}>{value || 0}</p>
                    <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>{sub}</p>
                  </div>
                  <div style={{ background: `${color}18`, padding: 12, borderRadius: 10 }}><Icon size={24} color={color} /></div>
                </div>
              </div>
            ))}
          </div>

          {/* Loan Status Breakdown */}
          {stats.loans?.length > 0 && (
            <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
              <h2 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700 }}>Loan Portfolio</h2>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                {stats.loans.map((l) => (
                  <div key={l.status} style={{ flex: 1, minWidth: 120, padding: 16, background: "#f8fafc", borderRadius: 10, textAlign: "center" }}>
                    <p style={{ margin: "0 0 4px", fontWeight: 600, textTransform: "capitalize", color: "#374151" }}>{l.status}</p>
                    <p style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 800 }}>{l.total}</p>
                    <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>${parseFloat(l.total_amount || 0).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                {["Name","Email","Role","Status","Last Login","Actions"].map((h) => (
                  <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={tdS}>{u.first_name} {u.last_name}</td>
                  <td style={tdS}>{u.email}</td>
                  <td style={tdS}><span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: u.role === "super_admin" ? "#fef3c7" : "#f0f9ff", color: u.role === "super_admin" ? "#92400e" : "#0369a1", textTransform: "capitalize" }}>{u.role}</span></td>
                  <td style={tdS}><span style={{ padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, background: u.is_active ? "#d1fae5" : "#fee2e2", color: u.is_active ? "#065f46" : "#991b1b" }}>{u.is_active ? "Active" : "Suspended"}</span></td>
                  <td style={tdS}>{u.last_login ? new Date(u.last_login).toLocaleDateString() : "Never"}</td>
                  <td style={tdS}>
                    <button onClick={() => toggleUser(u.id, u.is_active)} style={{ padding: "6px 14px", borderRadius: 6, border: "none", cursor: "pointer", fontWeight: 600, fontSize: 12, background: u.is_active ? "#fee2e2" : "#d1fae5", color: u.is_active ? "#991b1b" : "#065f46" }}>
                      {u.is_active ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pending Loans Tab */}
      {tab === "loans" && (
        <div>
          {pendingLoans.length === 0 ? (
            <div style={{ background: "#fff", borderRadius: 12, padding: 40, textAlign: "center", color: "#64748b", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
              No pending loans 🎉
            </div>
          ) : pendingLoans.map((loan) => (
            <div key={loan.id} style={{ background: "#fff", borderRadius: 12, padding: 24, marginBottom: 16, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16, textTransform: "capitalize" }}>{loan.loan_type} Loan</div>
                  <div style={{ color: "#64748b", fontSize: 13 }}>{loan.first_name} {loan.last_name} · {loan.email}</div>
                  <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16 }}>
                    <div><p style={{ margin: "0 0 2px", fontSize: 11, color: "#64748b", fontWeight: 600 }}>AMOUNT</p><p style={{ margin: 0, fontWeight: 700 }}>${parseFloat(loan.amount).toFixed(2)}</p></div>
                    <div><p style={{ margin: "0 0 2px", fontSize: 11, color: "#64748b", fontWeight: 600 }}>RATE</p><p style={{ margin: 0, fontWeight: 700 }}>{loan.interest_rate}%</p></div>
                    <div><p style={{ margin: "0 0 2px", fontSize: 11, color: "#64748b", fontWeight: 600 }}>TERM</p><p style={{ margin: 0, fontWeight: 700 }}>{loan.term_months} mo.</p></div>
                    <div><p style={{ margin: "0 0 2px", fontSize: 11, color: "#64748b", fontWeight: 600 }}>APPLIED</p><p style={{ margin: 0, fontWeight: 700 }}>{new Date(loan.created_at).toLocaleDateString()}</p></div>
                  </div>
                  {loan.purpose && <p style={{ margin: "10px 0 0", fontSize: 13, color: "#64748b" }}>Purpose: {loan.purpose}</p>}
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button onClick={() => handleLoan(loan.id, "approved")} style={{ padding: "10px 20px", background: "#10b981", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>Approve</button>
                  <button onClick={() => handleLoan(loan.id, "rejected")} style={{ padding: "10px 20px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>Reject</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const tdS = { padding: "14px 16px", fontSize: 14, color: "#374151" };
