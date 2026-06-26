const { query, getClient } = require("../config/database");
const { delCache } = require("../config/redis");
const { v4: uuidv4 } = require("uuid");

exports.getTransactions = async (req, res) => {
  const { accountId, page = 1, limit = 20, type, startDate, endDate } = req.query;
  const offset = (page - 1) * limit;

  let sql = `
    SELECT t.id, t.type, t.amount, t.balance_after, t.description,
           t.status, t.reference, t.created_at,
           a.account_number
    FROM transactions t
    JOIN accounts a ON a.id = t.account_id
    WHERE a.user_id = $1
  `;
  const params = [req.user.id];
  let idx = 2;

  if (accountId) { sql += ` AND t.account_id=$${idx++}`; params.push(accountId); }
  if (type)      { sql += ` AND t.type=$${idx++}`; params.push(type); }
  if (startDate) { sql += ` AND t.created_at >= $${idx++}`; params.push(startDate); }
  if (endDate)   { sql += ` AND t.created_at <= $${idx++}`; params.push(endDate); }

  sql += ` ORDER BY t.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`;
  params.push(limit, offset);

  const result = await query(sql, params);

  const countRes = await query(
    `SELECT COUNT(*) FROM transactions t JOIN accounts a ON a.id=t.account_id WHERE a.user_id=$1`,
    [req.user.id]
  );

  res.json({
    transactions: result.rows,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: parseInt(countRes.rows[0].count),
      pages: Math.ceil(countRes.rows[0].count / limit),
    },
  });
};

exports.transfer = async (req, res) => {
  const { fromAccountId, toAccountNumber, amount, description } = req.body;
  const reference = `TXN-${uuidv4().slice(0, 8).toUpperCase()}`;

  const client = await getClient();
  try {
    await client.query("BEGIN");

    // Lock source account
    const srcRes = await client.query(
      "SELECT id, balance FROM accounts WHERE id=$1 AND user_id=$2 AND is_active=true FOR UPDATE",
      [fromAccountId, req.user.id]
    );
    if (!srcRes.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Source account not found" });
    }

    const srcBalance = parseFloat(srcRes.rows[0].balance);
    const transferAmount = parseFloat(amount);
    if (srcBalance < transferAmount) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Insufficient funds" });
    }

    // Lock destination account
    const dstRes = await client.query(
      "SELECT id, balance FROM accounts WHERE account_number=$1 AND is_active=true FOR UPDATE",
      [toAccountNumber]
    );
    if (!dstRes.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Destination account not found" });
    }

    const newSrcBalance = srcBalance - transferAmount;
    const newDstBalance = parseFloat(dstRes.rows[0].balance) + transferAmount;

    await client.query("UPDATE accounts SET balance=$1 WHERE id=$2", [newSrcBalance, fromAccountId]);
    await client.query("UPDATE accounts SET balance=$1 WHERE id=$2", [newDstBalance, dstRes.rows[0].id]);

    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, reference, status)
       VALUES ($1,'transfer_out',$2,$3,$4,$5,'completed')`,
      [fromAccountId, transferAmount, newSrcBalance, description || `Transfer to ${toAccountNumber}`, reference]
    );
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, reference, status)
       VALUES ($1,'transfer_in',$2,$3,$4,$5,'completed')`,
      [dstRes.rows[0].id, transferAmount, newDstBalance, description || `Transfer from account`, reference]
    );

    await client.query("COMMIT");
    await delCache(`accounts:${req.user.id}`);

    res.json({ message: "Transfer successful", reference, newBalance: newSrcBalance });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

exports.getTransaction = async (req, res) => {
  const result = await query(
    `SELECT t.*, a.account_number FROM transactions t
     JOIN accounts a ON a.id=t.account_id
     WHERE t.id=$1 AND a.user_id=$2`,
    [req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Transaction not found" });
  res.json(result.rows[0]);
};
