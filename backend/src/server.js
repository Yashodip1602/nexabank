require("dotenv").config();
const app = require("./app");
const logger = require("./config/logger");
const { connectDB, initializeSchema } = require("./config/database");
const { connectRedis } = require("./config/redis");

const PORT = process.env.PORT || 5000;

async function bootstrap() {
  try {
    await connectDB();
    await initializeSchema();
    await connectRedis();

    app.listen(PORT, "0.0.0.0", () => {
      logger.info(`🏦 NexaBank API running on port ${PORT}`);
      logger.info(`🌐 Environment: ${process.env.NODE_ENV}`);
      logger.info(`📖 GitHub: https://github.com/sufyanwithcode/nexabank`);
    });
  } catch (err) {
    logger.error("Fatal startup error:", err);
    process.exit(1);
  }
}

bootstrap();
