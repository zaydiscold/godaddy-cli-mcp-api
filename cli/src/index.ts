#!/usr/bin/env node
import { formatResult, runGoDaddy } from "./lib.js";

const result = await runGoDaddy(process.argv.slice(2));
process.stdout.write(formatResult(result));
process.exitCode = result.exitCode;

