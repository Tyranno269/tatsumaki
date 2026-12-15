#!/usr/bin/env node
import { readFileSync } from "fs";

import { parseCliArgs, USAGE } from "./cli.js";
import { generateRailsTsp } from "./commands/generate.js";

function errorMessage(e: unknown): string {
  return e instanceof Error
    ? e.message
    : e && typeof e === "object" && "message" in e
      ? String((e as { message: unknown }).message)
      : String(e);
}

function packageVersion(): string {
  // dist/index.mjs and src/index.ts both sit one level below package.json.
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf-8"));
  return String(pkg.version);
}

async function main(): Promise<void> {
  const command = parseCliArgs(process.argv.slice(2));

  switch (command.kind) {
    case "help":
      console.log(USAGE);
      return;
    case "version":
      console.log(packageVersion());
      return;
    case "error":
      console.error(command.message);
      process.exit(1);
      return;
    case "generate":
      await generateRailsTsp({ cwd: process.cwd(), ...command.options });
  }
}

void main().catch((e: unknown) => {
  console.error?.(errorMessage(e));
  process.exit(1);
});
