import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();

app.listen(config.port, () => {
  console.log(
    `[server] Proofr Outreach API listening on http://localhost:${config.port} (Safe Mode: ${config.assignmentSafeMode})`,
  );
});
