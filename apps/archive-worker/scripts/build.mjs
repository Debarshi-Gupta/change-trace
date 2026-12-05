import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const localConfig = resolve("node_modules/.cache/changetrace-wrangler");
const env = {
  ...process.env,
  XDG_CONFIG_HOME: resolve(localConfig, "config"),
  XDG_CACHE_HOME: resolve(localConfig, "cache"),
  XDG_DATA_HOME: resolve(localConfig, "data")
};
const result = spawnSync(process.execPath, [require.resolve("wrangler/bin/wrangler.js"), "deploy", "--dry-run", "--outdir", "dist"], { stdio: "inherit", env });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
