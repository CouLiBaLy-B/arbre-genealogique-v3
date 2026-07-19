// Point d'entrée : démarre le serveur HTTP.

import { env } from './config/env.js';
import { buildApp } from './app.js';

const app = buildApp();

app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`🌳 API arbre généalogique — http://localhost:${env.PORT}`);
});
