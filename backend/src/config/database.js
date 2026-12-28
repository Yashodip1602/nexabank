const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");
const logger = require("./logger");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on("error", (err) => {
  logger.error("Unexpected PostgreSQL error:", err);
});

async function connectDB() {
  const client = await pool.connect();
  try {
    await client.query("SELECT NOW()");
    logger.info("✅ PostgreSQL connected");
  } finally {
    client.release();
  }
}

async function initializeSchema() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(schema);
  logger.info("PostgreSQL tables are ready");
}

async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  logger.debug(`Query executed in ${duration}ms: ${text.substring(0, 80)}`);
  return res;
}

async function getClient() {
  return pool.connect();
}

module.exports = { connectDB, initializeSchema, query, getClient, pool };
