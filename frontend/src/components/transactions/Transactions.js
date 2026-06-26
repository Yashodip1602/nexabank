import React, { useEffect, useState } from "react";
import { transactionAPI, accountAPI } from "../../services/api";
import toast from "react-hot-toast";
import { ArrowLeftRight, Search } from "lucide-react";

const typeColor = {
  deposit: "#10b981", transfer_in: "#10b981",
  withdrawal: "#ef4444", transfer_out: "#ef4444",
  loan_payment: "#f59e0b", fee: "#64748b", interest: "#6366f1",
};

export default function Transactions() {
  const [txns, setTxns] = useState([]);
  const [pagination, setPagination] = useState({});
  const [accounts, setAccounts] = useState([]);
  const [filters, setFilters] = useState({ accountId: "", type: "", page: 1 });
  const [modal, setModal] = useState(false);
  const [transferForm, setTransferForm] = useState({ fromAccountId: "", toAccountNumber: "", amount: "", description: "" });
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    transactionAPI.getAll({ ...filters, limit: 15 })
      .then((r) => { setTxns(r.data.transactions); setPagination(r.data.pagination); })
      .catch(() => toast.error("Failed to load transactions"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filters]);
  useEffect(() => { accountAPI.getAll().then((r) => setAccounts(r.data)); }, []);

  const handleTransfer = async () => {
    try {
      const res = await transactionAPI.transfer({ ...transferForm, amount: parseFloat(transferForm.amount) });
      toast.success(`Transfer successful! Ref: ${res.data.reference}`);
      setModal(false);
      load();
    } catch (err) { toast.error(err.response?.data?.error || "Transfer failed"); }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>Transactions</h1>
          <p style={{ color: "#64748b", marginTop: 4 }}>View and manage your transactions</p>
        </div>
        <button onClick={() => setModal(true)} style={btnPrimary}>
          <ArrowLeftRight size={16} /> Transfer
        </button>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", borderRadius: 12, padding: 20, marginBottom: 20, display: "flex", gap: 16, flexWrap: "wrap", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <select value={filters.accountId} onChange={(e) => setFilters({ ...filters, accountId: e.target.value, page: 1 })} style={selectStyle}>
          <option value="">All Accounts</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.account_number} ({a.account_type})</option>)}
        </select>
        <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 1 })} style={selectStyle}>
          <option value="">All Types</option>
          {["deposit","withdrawal","transfer_in","transfer_out","loan_payment"].map((t) => <option key={t} value={t}>{t.replace("_"," ")}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: "#fff", borderRadius: 12, boxShadow: "0 1px 3px rgba(0,0,0,0.08)", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              {["Date","Type","Description","Reference","Amount","Balance After","Status"].map((h) => (
                <th key={h} style={{ padding: "14px 16px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} style={{ textAlign: "center", padding: 40, color: "#64748b" }}>Loading…</td></tr>
            ) : txns.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: "center", padding: 40, color: "#64748b" }}>No transactions found</td></tr>
            ) : txns.map((t) => (
              <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={tdStyle}>{new Date(t.created_at).toLocaleDateString()}</td>
                <td style={tdStyle}>
                  <span style={{
                    padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                    background: `${typeColor[t.type] || "#64748b"}18`,
                    color: typeColor[t.type] || "#64748b",
                  }}>{t.type.replace(/_/g, " ")}</span>
                </td>
                <td style={{ ...tdStyle, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.description || "—"}</td>
                <td style={{ ...tdStyle, fontFamily: "monospace", fontSize: 12, color: "#64748b" }}>{t.reference || "—"}</td>
                <td style={{ ...tdStyle, fontWeight: 700, color: ["deposit","transfer_in"].includes(t.type) ? "#10b981" : "#ef4444" }}>
                  {["deposit","transfer_in"].includes(t.type) ? "+" : "-"}${parseFloat(t.amount).toFixed(2)}
                </td>
                <td style={tdStyle}>${parseFloat(t.balance_after).toFixed(2)}</td>
                <td style={tdStyle}>
                  <span style={{ padding: "3px 8px", borderRadius: 20, fontSize: 11, fontWeight: 600, background: t.status === "completed" ? "#d1fae5" : "#fee2e2", color: t.status === "completed" ? "#065f46" : "#991b1b" }}>
                    {t.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div style={{ padding: "16px", display: "flex", justifyContent: "center", gap: 8 }}>
            {Array.from({ length: pagination.pages }, (_, i) => (
              <button key={i} onClick={() => setFilters({ ...filters, page: i + 1 })} style={{
                padding: "6px 14px", borderRadius: 6, border: "1px solid #d1d5db",
                background: filters.page === i + 1 ? "#3b82f6" : "#fff",
                color: filters.page === i + 1 ? "#fff" : "#374151", cursor: "pointer", fontWeight: 600,
              }}>{i + 1}</button>
            ))}
          </div>
        )}
      </div>

      {/* Transfer Modal */}
      {modal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ background: "#fff", borderRadius: 16, padding: 32, width: 440, boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
            <h2 style={{ margin: "0 0 20px", fontWeight: 800, fontSize: 20 }}>Transfer Money</h2>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>From Account</label>
              <select value={transferForm.fromAccountId}
                onChange={(e) => setTransferForm({ ...transferForm, fromAccountId: e.target.value })}
                style={inputStyle}>
                <option value="">Select account</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.account_number} (${parseFloat(a.balance).toFixed(2)})</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>To Account Number</label>
              <input type="text" value={transferForm.toAccountNumber}
                onChange={(e) => setTransferForm({ ...transferForm, toAccountNumber: e.target.value })}
                placeholder="NXB1234567890" style={inputStyle} />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Amount ($)</label>
              <input type="number" min="0.01" step="0.01" value={transferForm.amount}
                onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })} style={inputStyle} />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Description</label>
              <input type="text" value={transferForm.description}
                onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })} style={inputStyle} />
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setModal(false)} style={{ flex: 1, padding: 12, border: "1px solid #d1d5db", borderRadius: 8, background: "#fff", cursor: "pointer", fontWeight: 600 }}>Cancel</button>
              <button onClick={handleTransfer} style={{ flex: 1, ...btnPrimary, justifyContent: "center" }}>Transfer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const btnPrimary = { display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", background: "#3b82f6", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 14 };
const tdStyle = { padding: "14px 16px", fontSize: 14, color: "#374151" };
const selectStyle = { padding: "9px 12px", border: "1px solid #d1d5db", borderRadius: 8, background: "#fff", cursor: "pointer", fontSize: 14 };
const labelStyle = { display: "block", fontWeight: 600, marginBottom: 6, color: "#374151", fontSize: 14 };
const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 15, outline: "none", boxSizing: "border-box" };
