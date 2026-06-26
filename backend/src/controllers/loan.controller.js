const { query, getClient } = require("../config/database");

function calculateMonthlyPayment(principal, annualRate, months) {
  const r = annualRate / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

exports.applyForLoan = async (req, res) => {
  const { amount, termMonths, loanType, purpose } = req.body;

  const rateMap = { personal: 12.5, home: 7.5, auto: 9.0, education: 5.5, business: 14.0 };
  const interestRate = rateMap[loanType] || 12.5;
  const monthlyPayment = calculateMonthlyPayment(parseFloat(amount), interestRate, parseInt(termMonths));

  const result = await query(
    `INSERT INTO loans (user_id, amount, term_months, interest_rate, monthly_payment, loan_type, purpose, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
    [req.user.id, amount, termMonths, interestRate, monthlyPayment.toFixed(2), loanType, purpose]
  );
  res.status(201).json({
    loan: result.rows[0],
    summary: {
      monthlyPayment: monthlyPayment.toFixed(2),
      totalPayment: (monthlyPayment * termMonths).toFixed(2),
      totalInterest: (monthlyPayment * termMonths - amount).toFixed(2),
      interestRate,
    },
  });
};

exports.getLoans = async (req, res) => {
  const result = await query(
    "SELECT * FROM loans WHERE user_id=$1 ORDER BY created_at DESC",
    [req.user.id]
  );
  res.json(result.rows);
};

exports.getLoan = async (req, res) => {
  const result = await query(
    "SELECT * FROM loans WHERE id=$1 AND user_id=$2",
    [req.params.id, req.user.id]
  );
  if (!result.rows.length) return res.status(404).json({ error: "Loan not found" });
  res.json(result.rows[0]);
};

exports.repayLoan = async (req, res) => {
  const { accountId, amount } = req.body;
  const client = await getClient();
  try {
    await client.query("BEGIN");

    const loanRes = await client.query(
      "SELECT * FROM loans WHERE id=$1 AND user_id=$2 AND status='active' FOR UPDATE",
      [req.params.id, req.user.id]
    );
    if (!loanRes.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Active loan not found" });
    }

    const accRes = await client.query(
      "SELECT balance FROM accounts WHERE id=$1 AND user_id=$2 AND is_active=true FOR UPDATE",
      [accountId, req.user.id]
    );
    if (!accRes.rows.length || parseFloat(accRes.rows[0].balance) < parseFloat(amount)) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Insufficient funds" });
    }

    const loan = loanRes.rows[0];
    const newOutstanding = Math.max(0, parseFloat(loan.outstanding_balance) - parseFloat(amount));
    const newStatus = newOutstanding === 0 ? "paid_off" : "active";
    const newBalance = parseFloat(accRes.rows[0].balance) - parseFloat(amount);

    await client.query(
      "UPDATE loans SET outstanding_balance=$1, status=$2 WHERE id=$3",
      [newOutstanding, newStatus, req.params.id]
    );
    await client.query("UPDATE accounts SET balance=$1 WHERE id=$2", [newBalance, accountId]);
    await client.query(
      `INSERT INTO transactions (account_id, type, amount, balance_after, description, status)
       VALUES ($1,'loan_payment',$2,$3,$4,'completed')`,
      [accountId, amount, newBalance, `Loan repayment - Loan #${req.params.id}`]
    );

    await client.query("COMMIT");
    res.json({ message: "Repayment successful", newOutstanding, loanStatus: newStatus });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
