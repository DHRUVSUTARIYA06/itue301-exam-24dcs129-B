import 'dotenv/config';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { connectDB } from './config/db.js';
import { registerReminderListener } from './listeners/reminderListener.js';
import { globalErrorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import v1Routes from './routes/index.js';
import { seedDoctorsIfEmpty } from './utils/seedDoctors.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  }),
);
app.use(express.json());
app.use(requestLogger);
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/', (_req, res) => {
  res.json({ message: 'MediSlot API server is running' });
});

app.use('/api/v1', v1Routes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

async function startServer() {
  try {
    await connectDB();
    await seedDoctorsIfEmpty();
    registerReminderListener();
    app.listen(PORT, () => {
      console.log(`Backend server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
