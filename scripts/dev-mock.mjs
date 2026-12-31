// Runs the site with the mock backend. The address is passed to this process only, never
// saved to a file, so it cannot end up in a production build.
import { spawn } from "node:child_process";

const env = { ...process.env, NEXT_PUBLIC_BOOKING_API: "http://localhost:8787/exec" };
const children = [
  spawn("node", ["scripts/mock-backend.mjs"], { stdio: "inherit", env }),
  spawn("npx", ["next", "dev", ...process.argv.slice(2)], { stdio: "inherit", env }),
];
const stop = () => children.forEach((child) => child.kill());
for (const child of children) child.on("exit", stop);
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
