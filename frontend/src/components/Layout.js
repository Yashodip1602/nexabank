import React, { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, CreditCard, ArrowLeftRight,
  Landmark, Shield, LogOut, Menu, X, Building2
} from "lucide-react";
import useAuthStore from "../utils/authStore";
import toast from "react-hot-toast";

const navItems = [
  { to: "/dashboard",    icon: LayoutDashboard, label: "Dashboard" },
  { to: "/accounts",     icon: CreditCard,       label: "Accounts" },
  { to: "/transactions", icon: ArrowLeftRight,   label: "Transactions" },
  { to: "/loans",        icon: Landmark,         label: "Loans" },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const isAdmin = ["admin", "super_admin"].includes(user?.role);

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8fafc" }}>
      {/* Sidebar */}
      <aside style={{
        width: 260, background: "#0f172a", color: "#fff",
        display: "flex", flexDirection: "column",
        position: "fixed", height: "100vh", zIndex: 100,
        transform: sidebarOpen ? "translateX(0)" : "translateX(0)",
      }}>
        {/* Logo */}
        <div style={{ padding: "24px 20px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", gap: 10 }}>
          <Building2 size={32} color="#3b82f6" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 20 }}>NexaBank</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Core Banking System</div>
          </div>
        </div>

        {/* User info */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #1e293b" }}>
          <div style={{ fontWeight: 600 }}>{user?.firstName} {user?.lastName}</div>
          <div style={{ fontSize: 12, color: "#64748b", textTransform: "capitalize" }}>{user?.role}</div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "12px 0" }}>
          {navItems.map(({ to, icon: Icon, label }) => (
            <Link key={to} to={to} style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: "12px 20px", textDecoration: "none",
              color: location.pathname === to ? "#3b82f6" : "#94a3b8",
              background: location.pathname === to ? "#1e293b" : "transparent",
              borderLeft: location.pathname === to ? "3px solid #3b82f6" : "3px solid transparent",
              transition: "all 0.2s",
            }}>
              <Icon size={18} /><span style={{ fontWeight: 500 }}>{label}</span>
            </Link>
          ))}
          {isAdmin && (
            <Link to="/admin" style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: "12px 20px", textDecoration: "none",
              color: location.pathname === "/admin" ? "#f59e0b" : "#94a3b8",
              background: location.pathname === "/admin" ? "#1e293b" : "transparent",
              borderLeft: location.pathname === "/admin" ? "3px solid #f59e0b" : "3px solid transparent",
            }}>
              <Shield size={18} /><span style={{ fontWeight: 500 }}>Admin Panel</span>
            </Link>
          )}
        </nav>

        {/* Logout */}
        <button onClick={handleLogout} style={{
          margin: 16, padding: "12px 16px", background: "#dc2626",
          color: "#fff", border: "none", borderRadius: 8, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 8, fontWeight: 600,
        }}>
          <LogOut size={16} /> Logout
        </button>
      </aside>

      {/* Main Content */}
      <main style={{ marginLeft: 260, flex: 1, padding: 32, minHeight: "100vh" }}>
        <Outlet />
      </main>
    </div>
  );
}
