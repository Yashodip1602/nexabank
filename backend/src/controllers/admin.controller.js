const { query } = require("../config/database");

exports.getDashboardStats = async (req, res) => {
  const [usersRes, accountsRes, transactionsRes, loansRes] = await Promise.all([
    query("SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE is_active) AS active FROM users"),
    query("SELECT COUNT(*) AS total, SUM(balance) AS total_balance FROM accounts"),
    query("SELECT COUNT(*) AS total, SUM(amount) AS total_volume FROM transactions WHERE created_at >= NOW()-INTERVAL '30 days'"),
    query("SELECT COUNT(*) AS total, SUM(amount) AS total_amount, status FROM loans GROUP BY status"),
  ]);

  res.json({
    users: usersRes.rows[0],
    accounts: accountsRes.rows[0],
    recentTransactions: transactionsRes.rows[0],
    loans: loansRes.rows,
  });
};

exports.getAllUsers = async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const offset = (page - 1) * limit;
  let sql = `SELECT id, email, first_name, last_name, phone, role, is_active, last_login, created_at FROM users`;
  const params = [];
  if (search) {
    sql += ` WHERE email ILIKE $1 OR first_name ILIKE $1 OR last_name ILIKE $1`;
    params.push(`%${search}%`);
  }
  sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
  params.push(limit, offset);
  const result = await query(sql, params);
  res.json(result.rows);
};

exports.updateUserStatus = async (req, res) => {
  const { isActive } = req.body;
  await query("UPDATE users SET is_active=$1 WHERE id=$2", [isActive, req.params.id]);
  res.json({ message: `User ${isActive ? "activated" : "suspended"}` });
};

exports.approveLoan = async (req, res) => {
  const { status } = req.body; // 'approved' | 'rejected'
  const result = await query(
    `UPDATE loans SET status=$1, approved_at=NOW(), approved_by=$2
     WHERE id=$3 AND status='pending' RETURNING *`,
    [status, req.user.id, req.params.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Pending loan not found" });
  if (status === "approved") {
    const loan = result.rows[0];
    await query("UPDATE loans SET status='active', outstanding_balance=$1 WHERE id=$2", [loan.amount, loan.id]);
  }
  res.json({ message: `Loan ${status}`, loan: result.rows[0] });
};

exports.getPendingLoans = async (req, res) => {
  const result = await query(
    `SELECT l.*, u.email, u.first_name, u.last_name
     FROM loans l JOIN users u ON u.id=l.user_id
     WHERE l.status='pending' ORDER BY l.created_at DESC`
  );
  res.json(result.rows);
};
