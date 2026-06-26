const logger = require("../config/logger");

exports.errorHandler = (err, req, res, _next) => {
  logger.error(`${req.method} ${req.path} - ${err.message}`, { stack: err.stack });

  if (err.code === "23505") { // Postgres unique violation
    return res.status(409).json({ error: "Duplicate entry" });
  }
  if (err.code === "23503") { // FK violation
    return res.status(400).json({ error: "Referenced record not found" });
  }

  const status = err.status || 500;
  const message = process.env.NODE_ENV === "production" && status === 500
    ? "Internal server error"
    : err.message;

  res.status(status).json({ error: message });
};
