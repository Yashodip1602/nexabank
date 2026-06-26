import React, { useEffect, useState } from "react";
import { loanAPI, accountAPI } from "../../services/api";
import toast from "react-hot-toast";
import { Landmark, Plus } from "lucide-react";

const LOAN_TYPES = [
  { value: "personal", label: "Personal Loan", rate: 12.5 },
  { value: "home", label: "Home Loan", rate: 7.5 },
  { value: "auto", label: "Auto Loan", rate: 9.0 },
  { value: "education", label: "Education Loan", rate: 5.5 },
  { value: "business", label: "Business Loan", rate: 14.0 },
];

const statusColor = {
  pending: { bg: "#fef3c7", text: "#92400e" },
  approved: { bg: "#dbeafe", text: "#1e40af" },
  active: { bg: "#d1fae5", text: "#065f46" },
  paid_off: { bg: "#f3f4f6", text: "#374151" },
  rejected: { bg: "#fee2e2", text: "#991b1b" },
};

export default function Loans() {
  const [loans, setLoans] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ amount: "", termMonths: 12, loanType: "personal", purpose: "" });
  const [repayForm, setRepayForm] = useState({ accountId: "", amount: "" });
  const [selectedLoan, setSelectedLoan] = useState(null);

  const load = () => Promise.all([loanAPI.getAll(), accountAPI.getAll()])
    .then(([l, a]) => { setLoans(l.data); setAccounts(a.data); });

  useEffect(() => { load(); }, []);

  const preview = () => {
    const { amount, termMonths, loanType } = form;
    if (!amount || !termMonths) return null;
    const rate = LOAN_TYPES.find((t) => t.value === loanType)?.rate || 12.5;
    const r = rate / 100 / 12;
    const n = parseInt(termMonths);
    const monthly = r === 0 ? amount / n : (amount * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    return { monthly: monthly.toFixed(2), total: (monthly * n).toFixed(2), interest: (monthly * n - amount).toFixed(2), rate };
  };

  const handleApply = async () => {
    try {
      const res = await loanAPI.apply({ ...form, amount: parseFloat(form.amount), termMonths: parseInt(form.termMonths) });
      toast.success("Loan application submitted!");
      setModal(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || "Application failed"); }
  };

  const handleRepay = async () => {
    try {
      await loanAPI.repay(selectedLoan.id, { accountId: repayForm.accountId, amount: parseFloat(repayForm.amount) });
      toast.success("Repayment successful!");
      setModal(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || "Repayment failed"); }
  };

  const calc = preview();

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>Loans</h1>
          <p style={{ color: "#64748b", marginTop: 4 }}>Apply for and manage your loans</p>
        </div>
        <button onClick={() => setModal("apply")} style={btnPrimary}>
          <Plus size={16} /> Apply for Loan
        </button>
      </div>

      {/* Loan Types Info */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 12, marginBottom: 24 }}>
        {LOAN_TYPES.map((t) => (
          <div key={t.value} style={{ background: "#fff", borderRadius: 10, padding: 16, textAlign: "center", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
            <Landmark size={24} color="#3b82f6" style={{ marginBottom: 8 }} />
            <div style={{ fontWeight: 700, fontSize: 13 }}>{t.label}</div>
            <div style={{ color: "#10b981", fontWeight: 800, fontSize: 18, marginTop: 4 }}>{t.rate}%</div>
            <div style={{ color: "#64748b", fontSize: 11 }}>Annual Rate</div>
          </div>
        ))}
      </div>

      {/* Loans List */}
      {loans.length === 0 ? (
        <div style={{ background: "#fff", borderRadius: 12, padding: 40, textAlign: "center", color: "#64748b", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          No loans yet. Apply for your first loan!
        </div>
      ) : loans.map((loan) => (
        <div key={loan.id} style={{ background: "#fff", borderRadius: 12, padding: 24, marginBottom: 16, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <h3 style={{ margin: 0, fontWeight: 800, textTransform: "capitalize" }}>{loan.loan_type} Loan</h3>
                <span style={{ padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, ...statusColor[loan.status] }}>
                  {loan.status}
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
                <div><p style={statLabel}>Principal</p><p style={statVal}>${parseFloat(loan.amount).toFixed(2)}</p></div>
                <div><p style={statLabel}>Outstanding</p><p style={{ ...statVal, color: "#ef4444" }}>${parseFloat(loan.outstanding_balance || 0).toFixed(2)}</p></div>
                <div><p style={statLabel}>Monthly Payment</p><p style={statVal}>${parseFloat(loan.monthly_payment || 0).toFixed(2)}</p></div>
                <div><p style={statLabel}>Interest Rate</p><p style={statVal}>{loan.interest_rate}%</p></div>
                <div><p style={statLabel}>Term</p><p style={statVal}>{loan.term_months} months</p></div>
                <div><p style={statLabel}>Applied</p><p style={statVal}>{new Date(loan.created_at).toLocaleDateString()}</p></div>
              </div>
            </div>
            {loan.status === "active" && (
              <button onClick={() => { setSelectedLoan(loan); setRepayForm({ accountId: "", amount: loan.monthly_payment || "" }); setModal("repay"); }}
                style={{ ...btnPrimary, background: "#10b981", alignSelf: "flex-start" }}>
                Make Payment
              </button>
            )}
          </div>
        </div>
      ))}

      {/* Apply Modal */}
      {modal === "apply" && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <h2 style={{ margin: "0 0 20px", fontWeight: 800 }}>Apply for a Loan</h2>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Loan Type</label>
              <select value={form.loanType} onChange={(e) => setForm({ ...form, loanType: e.target.value })} style={inputStyle}>
                {LOAN_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label} – {t.rate}% p.a.</option>)}
              </select>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
              <div><label style={labelStyle}>Amount ($)</label><input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} style={inputStyle} /></div>
              <div><label style={labelStyle}>Term (months)</label><input type="number" min={1} max={360} value={form.termMonths} onChange={(e) => setForm({ ...form, termMonths: e.target.value })} style={inputStyle} /></div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Purpose</label>
              <input type="text" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} style={inputStyle} />
            </div>
            {calc && (
              <div style={{ background: "#f0f9ff", borderRadius: 10, padding: 16, marginBottom: 16 }}>
                <p style={{ margin: "0 0 8px", fontWeight: 700, color: "#0369a1" }}>Loan Summary</p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  <div><p style={statLabel}>Monthly</p><p style={{ ...statVal, color: "#3b82f6" }}>${calc.monthly}</p></div>
                  <div><p style={statLabel}>Total Repay</p><p style={statVal}>${calc.total}</p></div>
                  <div><p style={statLabel}>Total Interest</p><p style={{ ...statVal, color: "#ef4444" }}>${calc.interest}</p></div>
                </div>
              </div>
            )}
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setModal(null)} style={btnCancel}>Cancel</button>
              <button onClick={handleApply} style={{ flex: 1, ...btnPrimary, justifyContent: "center" }}>Submit Application</button>
            </div>
          </div>
        </div>
      )}

      {/* Repay Modal */}
      {modal === "repay" && (
        <div style={overlayStyle}>
          <div style={modalStyle}>
            <h2 style={{ margin: "0 0 20px", fontWeight: 800 }}>Make Loan Payment</h2>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Payment Account</label>
              <select value={repayForm.accountId} onChange={(e) => setRepayForm({ ...repayForm, accountId: e.target.value })} style={inputStyle}>
                <option value="">Select account</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.account_number} (${parseFloat(a.balance).toFixed(2)})</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Amount ($)</label>
              <input type="number" min="0.01" value={repayForm.amount} onChange={(e) => setRepayForm({ ...repayForm, amount: e.target.value })} style={inputStyle} />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setModal(null)} style={btnCancel}>Cancel</button>
              <button onClick={handleRepay} style={{ flex: 1, padding: 12, background: "#10b981", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700 }}>Pay Now</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const btnPrimary = { display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 14 };
const btnCancel = { flex: 1, padding: 12, border: "1px solid #d1d5db", borderRadius: 8, background: "#fff", cursor: "pointer", fontWeight: 600 };
const labelStyle = { display: "block", fontWeight: 600, marginBottom: 6, color: "#374151", fontSize: 14 };
const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 15, outline: "none", boxSizing: "border-box" };
const statLabel = { margin: "0 0 2px", fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase" };
const statVal = { margin: 0, fontWeight: 700, fontSize: 15 };
const overlayStyle = { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 };
const modalStyle = { background: "#fff", borderRadius: 16, padding: 32, width: 480, boxShadow: "0 20px 60px rgba(0,0,0,0.3)", maxHeight: "90vh", overflowY: "auto" };
