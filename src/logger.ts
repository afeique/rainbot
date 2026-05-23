import pino from "pino";
import { config } from "./config.js";

/**
 * Structured logger. In development we pretty-print with colors; in production
 * we emit newline-delimited JSON (cheap to parse and ship to a log collector,
 * mirroring the Rust MP server's structured tracing logs).
 */
export const logger = pino({
  level: config.LOG_LEVEL,
  ...(config.NODE_ENV === "development"
    ? {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:HH:MM:ss" },
        },
      }
    : {}),
});
