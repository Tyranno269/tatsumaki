import { mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import * as path from "path";

import { generateRailsTsp } from "./generate.js";

describe("generateRailsTsp", () => {
  let root: string;
  let docs: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), "tatsumaki-generate-"));
    docs = path.join(root, "docs");
    await mkdir(path.join(root, "backend", "db"), { recursive: true });
    await mkdir(docs);
    await writeFile(
      path.join(root, "backend", "db", "schema.rb"),
      `create_table "users" do |t|\n  t.string "name"\nend\n`,
    );
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { recursive: true, force: true });
  });

  test("creates the directories of --out", async () => {
    await generateRailsTsp({ cwd: docs, out: "types/api/rails.tsp" });

    const output = await readFile(path.join(docs, "types", "api", "rails.tsp"), "utf-8");
    expect(output).toContain("model User {");
  });

  test("reports the path it wrote", async () => {
    await generateRailsTsp({ cwd: docs, out: "api-models.tsp" });

    expect(console.log).toHaveBeenCalledWith(
      `Created api-models.tsp at: ${path.join(docs, "api-models.tsp")}`,
    );
  });

  test("uses --schema instead of searching", async () => {
    await mkdir(path.join(root, "other", "db"), { recursive: true });
    await writeFile(
      path.join(root, "other", "db", "schema.rb"),
      `create_table "orders" do |t|\n  t.string "code"\nend\n`,
    );

    await generateRailsTsp({ cwd: docs, schema: "../other/db/schema.rb" });

    const output = await readFile(path.join(docs, "rails.tsp"), "utf-8");
    expect(output).toContain("model Order {");
    expect(output).not.toContain("model User {");
  });

  test("fails when --schema does not exist", async () => {
    await expect(generateRailsTsp({ cwd: docs, schema: "missing/schema.rb" })).rejects.toThrow(
      /schema.rb not found at: /,
    );
  });

  test("finds db/schema.rb in the current directory first", async () => {
    const app = path.join(root, "app");
    await mkdir(path.join(app, "db"), { recursive: true });
    await writeFile(
      path.join(app, "db", "schema.rb"),
      `create_table "orders" do |t|\n  t.string "code"\nend\n`,
    );

    await generateRailsTsp({ cwd: app });

    const output = await readFile(path.join(app, "rails.tsp"), "utf-8");
    expect(output).toContain("model Order {");
  });

  test("warns when the search finds several schema.rb files", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const work = path.join(root, "work");
    await mkdir(work);
    for (const app of ["a", "b"]) {
      await mkdir(path.join(root, app, "db"), { recursive: true });
      await writeFile(
        path.join(root, app, "db", "schema.rb"),
        `create_table "${app}s" do |t|\nend\n`,
      );
    }
    await rm(path.join(root, "backend"), { recursive: true });

    await generateRailsTsp({ cwd: work });

    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/^Found 2 schema.rb files:/));
    const output = await readFile(path.join(work, "rails.tsp"), "utf-8");
    expect(output).toContain("model A {");
  });
});
