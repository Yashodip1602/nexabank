const Redis = require("ioredis");
const logger = require("./logger");

let redisClient;

async function connectRedis() {
  redisClient = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => Math.min(times * 50, 2000),
  });

  redisClient.on("connect", () => logger.info("✅ Redis connected"));
  redisClient.on("error", (err) => logger.error("Redis error:", err));

  await redisClient.ping();
}

function getRedis() {
  if (!redisClient) throw new Error("Redis not initialized");
  return redisClient;
}

async function setCache(key, value, ttlSeconds = 3600) {
  return getRedis().setex(key, ttlSeconds, JSON.stringify(value));
}

async function getCache(key) {
  const data = await getRedis().get(key);
  return data ? JSON.parse(data) : null;
}

async function delCache(key) {
  return getRedis().del(key);
}

async function blacklistToken(token, ttl) {
  return getRedis().setex(`blacklist:${token}`, ttl, "1");
}

async function isTokenBlacklisted(token) {
  return getRedis().exists(`blacklist:${token}`);
}

module.exports = {
  connectRedis,
  getRedis,
  setCache,
  getCache,
  delCache,
  blacklistToken,
  isTokenBlacklisted,
};
