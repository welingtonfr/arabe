import { loadEnv } from "./config/env.js";
import { startBot } from "./composition-root.js";

const stop = await startBot(loadEnv());

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => void stop().then(() => process.exit(0)));
}
