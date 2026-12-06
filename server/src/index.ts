import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();

// Local Node / Render mode starts an HTTP server; Vercel Services wraps `export default app`.
if (!config.isVercel) {
  app.listen(config.port, () => {
    console.log(
      `[server] Proofr Outreach API listening on http://localhost:${config.port} (Safe Mode: ${config.assignmentSafeMode})`,
    );
  });
}

export default app;
