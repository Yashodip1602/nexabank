import React, { useEffect, useState } from "react";
import { accountAPI } from "../../services/api";
import toast from "react-hot-toast";
import { Plus, CreditCard, ArrowDownCircle, ArrowUpCircle } from "lucide-react";

const TYPES = ["checking", "savings", "fixed_deposit", "business"];

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | 'deposit' | 'withdraw'
  const [selectedAcc, setSelectedAcc] = useState(null);
  const [form, setForm] = useState({ accountType: "checking", amount: "", description: "" });

  const load = () => accountAPI.getAll()
    .then((r) => setAccounts(r.data))
    .catch(() => toast.error("Failed to load accounts"))
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    try {
      await accountAPI.create({ accountType: form.accountType });
      toast.success("Account created!");
      setModal(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || "Failed"); }
  };

  const handleDeposit = async () => {
    try {
      await accountAPI.deposit(selectedAcc.id, { amount: parseFloat(form.amount), description: form.description });
      toast.success("Deposit successful!");
      setModal(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || "Failed"); }
  };

  const handleWithdraw = async () => {
    try {
      await accountAPI.withdraw(selectedAcc.id, { amount: parseFloat(form.amount), description: form.description });
      toast.success("Withdrawal successful!");
      setModal(null);
      load();
    } catch (err) { toast.error(err.response?.data?.error || "Failed"); }
  };

  if (loading) return <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Loading…</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>My Accounts</h1>
          <p style={{ color: "#64748b", marginTop: 4 }}>Manage your bank accounts</p>
        </div>
        <button onClick={() => { setModal("create"); setForm({ accountType: "checking" }); }} style={btnPrimary}>
          <Plus size={16} /> New Account
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 20 }}>
        {accounts.map((acc) => (
          <div key={acc.id} style={{
            background: "linear-gradient(135deg,#0f172a,#1e3a5f)", color: "#fff",
            borderRadius: 16, padding: 28, boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <p style={{ margin: "0 0 4px", fontSize: 13, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1 }}>
                  {acc.account_type}
                </p>
                <p style={{ margin: 0, fontFamily: "monospace", fontSize: 13, color: "#64748b" }}>{acc.account_number}</p>
              </div>
              <CreditCard size={28} color="#3b82f6" />
            </div>
            <div style={{ marginTop: 24, marginBottom: 20 }}>
              <p style={{ margin: "0 0 4px", fontSize: 12, color: "#94a3b8" }}>Available Balance</p>
              <p style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>
                ${parseFloat(acc.balance).toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { setSelectedAcc(acc); setModal("deposit"); setForm({ amount: "", description: "" }); }}
                style={{ flex: 1, padding: "10px 0", background: "#10b981", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <ArrowDownCircle size={16} /> Deposit
              </button>
              <button onClick={() => { setSelectedAcc(acc); setModal("withdraw"); setForm({ amount: "", description: "" }); }}
                style={{ flex: 1, padding: "10px 0", background: "#ef4444", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <ArrowUpCircle size={16} /> Withdraw
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ background: "#fff", borderRadius: 16, padding: 32, width: 400, boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
            <h2 style={{ margin: "0 0 20px", fontWeight: 800, fontSize: 20, textTransform: "capitalize" }}>
              {modal === "create" ? "Open New Account" : modal}
            </h2>

            {modal === "create" && (
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Account Type</label>
                <select value={form.accountType} onChange={(e) => setForm({ ...form, accountType: e.target.value })} style={inputStyle}>
                  {TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
                </select>
              </div>
            )}

            {(modal === "deposit" || modal === "withdraw") && <>
              <div style={{ marginBottom: 16 }}>
                <label style={labelStyle}>Amount ($)</label>
                <input type="number" min="0.01" step="0.01" value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={labelStyle}>Description (optional)</label>
                <input type="text" value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} style={inputStyle} />
              </div>
            </>}

            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setModal(null)} style={{ flex: 1, padding: 12, border: "1px solid #d1d5db", borderRadius: 8, background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                Cancel
              </button>
              <button
                onClick={modal === "create" ? handleCreate : modal === "deposit" ? handleDeposit : handleWithdraw}
                style={{ flex: 1, ...btnPrimary, justifyContent: "center" }}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const btnPrimary = { display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 14 };
const labelStyle = { display: "block", fontWeight: 600, marginBottom: 6, color: "#374151", fontSize: 14 };
const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 15, outline: "none", boxSizing: "border-box" };
