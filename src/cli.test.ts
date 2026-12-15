import { parseCliArgs } from "./cli.js";

describe("parseCliArgs", () => {
  test("defaults", () => {
    expect(parseCliArgs([])).toEqual({
      kind: "generate",
      options: { out: "rails.tsp", schema: undefined, force: false, append: false },
    });
  });

  test("options", () => {
    expect(
      parseCliArgs(["--out", "types/rails.tsp", "--schema", "../api/db/schema.rb", "--force"]),
    ).toEqual({
      kind: "generate",
      options: {
        out: "types/rails.tsp",
        schema: "../api/db/schema.rb",
        force: true,
        append: false,
      },
    });
  });

  test.each([["--help"], ["-h"]])("%s shows help without generating", (flag) => {
    expect(parseCliArgs([flag])).toEqual({ kind: "help" });
  });

  test.each([["--version"], ["-v"]])("%s shows the version", (flag) => {
    expect(parseCliArgs([flag])).toEqual({ kind: "version" });
  });

  test("rejects unknown options", () => {
    const command = parseCliArgs(["--frce"]);
    expect(command.kind).toBe("error");
    expect(command.kind === "error" && command.message).toMatch(/^Unknown option: --frce/);
  });

  test("rejects positional arguments", () => {
    expect(parseCliArgs(["rails.tsp"]).kind).toBe("error");
  });

  test.each([["--out"], ["--schema"]])("rejects %s without a path", (flag) => {
    expect(parseCliArgs([flag])).toEqual({ kind: "error", message: `${flag} needs a path` });
  });
});
