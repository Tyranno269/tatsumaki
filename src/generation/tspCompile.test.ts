import { compile, NodeHost } from "@typespec/compiler";
import { mkdir, mkdtemp, rm, writeFile } from "fs/promises";
import * as path from "path";

import { defaultRailsTspTemplate } from "./tspTemplates.js";
import { parseRailsEnums } from "../parsing/enumParser.js";
import { parseSchema } from "../parsing/schemaParser.js";

// The generated file imports @typespec/http and @typespec/openapi3, so it is
// compiled from a directory whose ancestors include this project's node_modules.
const workRoot = path.resolve("node_modules/.cache/tatsumaki-tsp");

async function compileErrors(source: string): Promise<string[]> {
  await mkdir(workRoot, { recursive: true });
  const dir = await mkdtemp(path.join(workRoot, "case-"));
  try {
    const file = path.join(dir, "main.tsp");
    await writeFile(file, source, "utf-8");
    const program = await compile(NodeHost, file, { noEmit: true });
    return program.diagnostics
      .filter((d) => d.severity === "error")
      .map((d) => `${d.code}: ${d.message}`);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

function generate(schema: string, models: Record<string, string> = {}): string {
  const enums = Object.entries(models).flatMap(([modelName, content]) =>
    parseRailsEnums(content, modelName),
  );
  return defaultRailsTspTemplate(parseSchema(schema), enums);
}

describe("generated TypeSpec compiles", () => {
  test("reports errors for invalid TypeSpec", async () => {
    expect(await compileErrors("model Broken { a b: string; }")).not.toEqual([]);
  });

  test("template without models", async () => {
    expect(await compileErrors(defaultRailsTspTemplate())).toEqual([]);
  });

  test("README example schema", async () => {
    const schema = `
      create_table "accounts", primary_key: "account_id", comment: "User accounts" do |t|
        t.string "name", limit: 100, null: false, comment: "Account name"
        t.string "status", default: "active", null: false
        t.boolean "enabled", default: true
        t.integer "max_users", default: 10
        t.references "company", type: :uuid, null: false
        t.references "organization", foreign_key: { to_table: :companies }, null: false
        t.decimal "balance", precision: 10, scale: 2
        t.timestamps null: false
      end

      create_table "posts", id: :uuid do |t|
        t.string "title", null: false
        t.references "account", null: false
        t.timestamps
      end

      create_table "logs", id: false do |t|
        t.string "message"
        t.jsonb "metadata"
      end
    `;
    expect(await compileErrors(generate(schema))).toEqual([]);
  });

  test("enums in hash and array formats", async () => {
    const schema = `
      create_table "companies" do |t|
        t.integer "company_status"
        t.string "plan"
      end
    `;
    const company = `
      class Company < ApplicationRecord
        enum :company_status, { disabled: 0, enabled: 1, suspended: 9 }
        enum :plan, [ :free, :pro ]
      end
    `;
    expect(await compileErrors(generate(schema, { Company: company }))).toEqual([]);
  });
});
