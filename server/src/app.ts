// Fabrique de l'application Express. Exportée séparément du bootstrap pour
// être instanciable dans les tests (supertest) sans ouvrir de port.

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { authenticate } from './middleware/authenticate.js';
import { errorHandler } from './middleware/error-handler.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { treeRouter } from './modules/tree/tree.routes.js';

export function buildApp(): express.Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '10mb' }));

  const api = express.Router();

  api.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  api.use('/auth', authRouter);
  api.use('/trees', authenticate, treeRouter);

  app.use('/api', api);

  app.use(errorHandler);

  return app;
}
