const { query, getClient } = require("../config/database");
const { setCache, getCache, delCache } = require("../config/redis");

exports.getAccounts = async (req, res) => {
  const cached = await getCache(`accounts:${req.user.id}`);
  if (cached) return res.json(cached);

  const result = await query(
    `SELECT id, account_number, account_type, balance, currency, is_active, created_at
     FROM accounts WHERE user_id=$1 ORDER BY created_at DESC`,
    [req.user.id]
  );
  await setCache(`accounts:${req.user.id}`, result.rows, 120);
  res.json(result.rows);
};

exports.getAccount = async (req, res) => {
  const result = await query(
    "SELECT * FROM accounts WHERE id=$1 AND user_id=$2",
    [req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Account not found" });
  res.json(result.rows[0]);
};

exports.createAccount = async (req, res) => {
  const { accountType, currency = "USD" } = req.body;
  const accountNumber = `NXB${Date.now().toString().slice(-10)}`;

  const result = await query(
    `INSERT INTO accounts (user_id, account_number, account_type, currency)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [req.user.id, accountNumber, accountType, currency]
  );
  await delCache(`accounts:${req.user.id}`);
  res.status(201).json(result.rows[0]);
};

exports.getBalance = async (req, res) => {
  const result = await query(
    "SELECT balance, currency FROM accounts WHERE id=$1 AND user_id=$2",
    [req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Account not found" });
  res.json(result.rows[0]);
};

exports.deposit = async (req, res) => {
  const { amount, description } = req.body;
  const client = await getClient();
  try {
    await client.query("BEGIN");
    const accRes = await client.query(
      "SELECT id, balance FROM accounts WHERE id=$1 AND user_id=$2 AND is_active=true FOR UPDATE",
      [req.params.id, req.user.id]
    );
    if (!accRes.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Account not found or inactive" });
    }
    const newBalance = parseFloat(accRes.rows[0].balance) + parseFloat(amount);
    await client.query("UPDATE accounts SET balance=$1 WHERE id=$2", [newBalance, req.params.id]);
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, status)
       VALUES ($1,'deposit',$2,$3,$4,'completed')`,
      [req.params.id, amount, newBalance, description || "Deposit"]
    );
    await client.query("COMMIT");
    await delCache(`accounts:${req.user.id}`);
    res.json({ message: "Deposit successful", newBalance });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

exports.withdraw = async (req, res) => {
  const { amount, description } = req.body;
  const client = await getClient();
  try {
    await client.query("BEGIN");
    const accRes = await client.query(
      "SELECT id, balance FROM accounts WHERE id=$1 AND user_id=$2 AND is_active=true FOR UPDATE",
      [req.params.id, req.user.id]
    );
    if (!accRes.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Account not found or inactive" });
    }
    const current = parseFloat(accRes.rows[0].balance);
    if (current < parseFloat(amount)) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Insufficient funds" });
    }
    const newBalance = current - parseFloat(amount);
    await client.query("UPDATE accounts SET balance=$1 WHERE id=$2", [newBalance, req.params.id]);
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, status)
       VALUES ($1,'withdrawal',$2,$3,$4,'completed')`,
      [req.params.id, amount, newBalance, description || "Withdrawal"]
    );
    await client.query("COMMIT");
    await delCache(`accounts:${req.user.id}`);
    res.json({ message: "Withdrawal successful", newBalance });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
