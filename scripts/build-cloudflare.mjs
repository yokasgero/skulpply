import { spawnSync } from "node:child_process";

const result = spawnSync("opennextjs-cloudflare", ["build"], {
  env: {
    ...process.env,
    GOMAXPROCS: process.env.GOMAXPROCS || "2",
  },
  shell: process.platform === "win32",
  stdio: "inherit",
});

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
