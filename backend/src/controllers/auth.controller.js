const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { query } = require("../config/database");
const { blacklistToken, isTokenBlacklisted, setCache, getCache } = require("../config/redis");
const logger = require("../config/logger");

const ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 12;

function signTokens(userId, role) {
  const accessToken = jwt.sign(
    { sub: userId, role },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
  const refreshToken = jwt.sign(
    { sub: userId, role, jti: uuidv4() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: "7d" }
  );
  return { accessToken, refreshToken };
}

exports.register = async (req, res) => {
  const { firstName, lastName, email, password, phone, nationalId, dateOfBirth } = req.body;

  const existing = await query("SELECT id FROM users WHERE email=$1", [email]);
  if (existing.rows.length) {
    return res.status(409).json({ error: "Email already registered" });
  }

  const passwordHash = await bcrypt.hash(password, ROUNDS);
  const accountNumber = `NXB${Date.now().toString().slice(-10)}`;

  const client = await require("../config/database").getClient();
  try {
    await client.query("BEGIN");

    const userRes = await client.query(
      `INSERT INTO users (first_name, last_name, email, password_hash, phone, national_id, date_of_birth)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, email, first_name, last_name, role`,
      [firstName, lastName, email, passwordHash, phone, nationalId, dateOfBirth]
    );
    const user = userRes.rows[0];

    await client.query(
      `INSERT INTO accounts (user_id, account_number, account_type, balance)
       VALUES ($1,$2,'checking',0)`,
      [user.id, accountNumber]
    );

    await client.query("COMMIT");

    const { accessToken, refreshToken } = signTokens(user.id, user.role);
    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      message: "Registration successful",
      user: { id: user.id, email: user.email, firstName: user.first_name, lastName: user.last_name, role: user.role },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const result = await query(
    "SELECT id, email, password_hash, first_name, last_name, role, is_active FROM users WHERE email=$1",
    [email]
  );
  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: "Account suspended. Contact support." });
  }

  await query("UPDATE users SET last_login=NOW() WHERE id=$1", [user.id]);

  const { accessToken, refreshToken } = signTokens(user.id, user.role);
  logger.info(`User login: ${email}`);

  res.json({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
    },
    accessToken,
    refreshToken,
  });
};

exports.logout = async (req, res) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (token) {
    const decoded = jwt.decode(token);
    const ttl = decoded?.exp ? decoded.exp - Math.floor(Date.now() / 1000) : 900;
    if (ttl > 0) await blacklistToken(token, ttl);
  }
  res.json({ message: "Logged out successfully" });
};

exports.refreshToken = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ error: "Refresh token required" });

  const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  const { accessToken, refreshToken: newRefresh } = signTokens(decoded.sub, decoded.role);

  res.json({ accessToken, refreshToken: newRefresh });
};

exports.getMe = async (req, res) => {
  const cached = await getCache(`user:${req.user.id}`);
  if (cached) return res.json(cached);

  const result = await query(
    `SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.role, u.created_at,
            json_agg(json_build_object('id',a.id,'accountNumber',a.account_number,'type',a.account_type,'balance',a.balance)) AS accounts
     FROM users u
     LEFT JOIN accounts a ON a.user_id = u.id
     WHERE u.id=$1 GROUP BY u.id`,
    [req.user.id]
  );
  const user = result.rows[0];
  await setCache(`user:${req.user.id}`, user, 300);
  res.json(user);
};
