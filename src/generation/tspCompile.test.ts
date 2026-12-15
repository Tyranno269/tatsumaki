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

  // Inputs that used to generate invalid or incomplete TypeSpec (#32, #34, #36, #38, #40).
  test("schema with columns, enums and constraints that used to break the output", async () => {
    const schema = `
      create_table "accounts", force: :cascade do |t|
        t.string "name", null: false
        t.string "backend_url"
        t.datetime "ended_at"
        t.timestamps
      end

      create_table "products", force: :cascade do |t|
        t.string "title", null: false
        t.integer "price", null: false
        t.string "model"
        t.string "alias"
        t.check_constraint "price > 0", name: "price_positive"
        t.index "lower((title)::text)", name: "index_products_on_lower_title"
      end

      create_table "movies", force: :cascade do |t|
        t.string "status"
        t.integer "visibility"
      end
    `;
    const movie = `
      class Movie < ApplicationRecord
        enum :status, %i[draft published archived]
        enum :visibility, { public: 0, private: 1 }
      end
    `;
    const output = generate(schema, { Movie: movie });

    expect(await compileErrors(output)).toEqual([]);
    expect(output).toContain("backend_url: string | null;");
    expect(output).toContain("created_at: utcDateTime | null;");
    expect(output).toContain("model Movie {");
    expect(output).toContain("status: MovieEnums.Status | null;");
    expect(output).not.toContain("price > 0");
  });

  test("comments with quotes and */, and string defaults with spaces", async () => {
    const schema = String.raw`
      create_table "products", comment: "Items \"for sale\" */ here" do |t|
        t.string "title", comment: "Shown as \"title\" */ in lists"
        t.string "label", default: "on sale, now"
      end
    `;
    const output = generate(schema);

    expect(await compileErrors(output)).toEqual([]);
    expect(output).toContain('label: string | null; // default: "on sale, now"');
  });

  test("array columns, polymorphic references and serial primary keys", async () => {
    const schema = `
      create_table "products", id: :serial do |t|
        t.string "tags", default: [], array: true
        t.references "owner", polymorphic: true, null: false
      end
    `;
    const output = generate(schema);

    expect(await compileErrors(output)).toEqual([]);
    expect(output).toContain("tags: string[] | null;");
    expect(output).toContain("owner_type: string;");
  });
});
