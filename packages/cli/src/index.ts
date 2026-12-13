#!/usr/bin/env node
import { formatSafeError, toSafeError } from "@changetrace/contracts";
import { runCli } from "./run.js";

runCli(process.argv.slice(2))
  .then((code) => { process.exitCode = code; })
  .catch((error: unknown) => {
    process.stderr.write(`${formatSafeError(toSafeError(error, "INTERNAL_ERROR"))}\n`);
    process.exitCode = 5;
  });
