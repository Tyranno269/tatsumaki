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
});
