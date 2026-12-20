import 'dotenv/config';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { getClientOrigin } from './config/runtimeConfig.js';
import authRouter from './routes/auth.js';
import dashboardRouter from './routes/dashboard.js';
import healthRouter from './routes/health.js';
import ticketsRouter from './routes/tickets.js';

const app = express();
const clientOrigin = getClientOrigin();

app.use(helmet());
app.use(cors({
  origin: clientOrigin,
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/tickets', ticketsRouter);

app.locals.clientOrigin = clientOrigin;
app.use(notFound);
app.use(errorHandler);

export default app;
