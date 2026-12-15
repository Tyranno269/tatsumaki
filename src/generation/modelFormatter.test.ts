import { generateEnumNamespaces } from "./enumGenerator.js";
import { formatModelDefinition } from "./modelFormatter.js";

describe("TypeSpec identifiers", () => {
  test("escapes field names that are TypeSpec keywords", () => {
    const output = formatModelDefinition({
      name: "Article",
      tableName: "articles",
      fields: [
        { name: "model", type: "string", nullable: false },
        { name: "metadata", type: "unknown", nullable: true },
        { name: "type", type: "string", nullable: true },
      ],
    });

    expect(output).toContain("    `model`: string;");
    expect(output).toContain("    `metadata`: unknown | null;");
    expect(output).toContain("    type: string | null;");
  });

  test("escapes enum values that are TypeSpec keywords", () => {
    const output = generateEnumNamespaces([
      { modelName: "Article", fieldName: "visibility", values: ["public", "private", "unlisted"] },
    ]);

    expect(output).toContain("      `public`,");
    expect(output).toContain("      `private`,");
    expect(output).toContain("      unlisted,");
  });
});
