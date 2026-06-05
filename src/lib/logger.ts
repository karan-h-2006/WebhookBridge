import winston from 'winston';
import { config } from '../config';
import { getRequestId } from '../middleware/requestContext';

const requestIdFormat = winston.format((info) => {
  const requestId = getRequestId();
  if (requestId) {
    info.requestId = requestId;
  }
  return info;
});

export const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  format: winston.format.combine(
    requestIdFormat(),
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  transports: [new winston.transports.Console()],
});
