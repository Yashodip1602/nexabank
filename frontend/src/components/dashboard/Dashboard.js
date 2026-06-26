import React, { useEffect, useState } from "react";
import { accountAPI, transactionAPI } from "../../services/api";
import { TrendingUp, CreditCard, ArrowLeftRight, Landmark, DollarSign } from "lucide-react";
import toast from "react-hot-toast";
import useAuthStore from "../../utils/authStore";

function StatCard({ icon: Icon, title, value, color, subtitle }) {
  return (
    <div style={{
      background: "#fff", borderRadius: 12, padding: 24,
      boxShadow: "0 1px 3px rgba(0,0,0,0.08)", borderLeft: `4px solid ${color}`,
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ color: "#64748b", fontSize: 13, fontWeight: 600, margin: 0 }}>{title}</p>
          <p style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", margin: "8px 0 4px" }}>{value}</p>
          {subtitle && <p style={{ color: "#64748b", fontSize: 12, margin: 0 }}>{subtitle}</p>}
        </div>
        <div style={{ background: `${color}18`, borderRadius: 10, padding: 12 }}>
          <Icon size={24} color={color} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuthStore();
  const [accounts, setAccounts] = useState([]);
  const [txns, setTxns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      accountAPI.getAll(),
      transactionAPI.getAll({ limit: 5 }),
    ]).then(([accRes, txnRes]) => {
      setAccounts(accRes.data);
      setTxns(txnRes.data.transactions || []);
    }).catch(() => toast.error("Failed to load dashboard")).finally(() => setLoading(false));
  }, []);

  const totalBalance = accounts.reduce((s, a) => s + parseFloat(a.balance || 0), 0);

  if (loading) return <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Loading dashboard…</div>;

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", margin: 0 }}>
          Welcome back, {user?.firstName} 👋
        </h1>
        <p style={{ color: "#64748b", marginTop: 4 }}>Here's your financial overview</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 20, marginBottom: 28 }}>
        <StatCard icon={DollarSign} title="Total Balance" value={`$${totalBalance.toLocaleString("en-US", { minimumFractionDigits: 2 })}`} color="#3b82f6" subtitle="Across all accounts" />
        <StatCard icon={CreditCard} title="Active Accounts" value={accounts.filter((a) => a.is_active).length} color="#10b981" subtitle="Checking & Savings" />
        <StatCard icon={ArrowLeftRight} title="Recent Transactions" value={txns.length} color="#f59e0b" subtitle="Last 5 transactions" />
        <StatCard icon={TrendingUp} title="Account Status" value="Good Standing" color="#6366f1" subtitle="Credit score: Excellent" />
      </div>

      {/* Accounts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 16px", color: "#0f172a" }}>Your Accounts</h2>
          {accounts.length === 0 ? (
            <p style={{ color: "#64748b" }}>No accounts yet</p>
          ) : accounts.map((acc) => (
            <div key={acc.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #f1f5f9" }}>
              <div>
                <div style={{ fontWeight: 600, textTransform: "capitalize" }}>{acc.account_type}</div>
                <div style={{ fontSize: 12, color: "#64748b" }}>{acc.account_number}</div>
              </div>
              <div style={{ fontWeight: 700, color: "#10b981", fontSize: 18 }}>
                ${parseFloat(acc.balance).toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </div>
            </div>
          ))}
        </div>

        {/* Recent Transactions */}
        <div style={{ background: "#fff", borderRadius: 12, padding: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 16px", color: "#0f172a" }}>Recent Transactions</h2>
          {txns.length === 0 ? (
            <p style={{ color: "#64748b" }}>No transactions yet</p>
          ) : txns.map((t) => (
            <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
              <div>
                <div style={{ fontWeight: 600, textTransform: "capitalize", fontSize: 14 }}>{t.type.replace("_", " ")}</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>{new Date(t.created_at).toLocaleDateString()}</div>
              </div>
              <div style={{
                fontWeight: 700, fontSize: 15,
                color: ["deposit","transfer_in"].includes(t.type) ? "#10b981" : "#ef4444",
              }}>
                {["deposit","transfer_in"].includes(t.type) ? "+" : "-"}${parseFloat(t.amount).toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
