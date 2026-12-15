// Keywords of the TypeSpec scanner (@typespec/compiler 1.19, `Keywords` in core/scanner.ts),
// including those reserved for future use. Any of them used as a name must be escaped.
const KEYWORDS = new Set([
  "alias",
  "arg",
  "array",
  "async",
  "auto",
  "const",
  "context",
  "dec",
  "declare",
  "else",
  "enum",
  "env",
  "extends",
  "extern",
  "false",
  "flag",
  "fn",
  "if",
  "impl",
  "implements",
  "import",
  "init",
  "interface",
  "internal",
  "is",
  "keyof",
  "local",
  "macro",
  "metadata",
  "mod",
  "model",
  "module",
  "namespace",
  "never",
  "op",
  "package",
  "partial",
  "private",
  "projection",
  "prop",
  "property",
  "protected",
  "pub",
  "public",
  "record",
  "return",
  "satisfies",
  "scalar",
  "scenario",
  "sealed",
  "self",
  "statemachine",
  "struct",
  "sub",
  "super",
  "sym",
  "this",
  "trait",
  "true",
  "typeof",
  "union",
  "unknown",
  "using",
  "valueof",
  "void",
  "with",
]);

const PLAIN_IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/**
 * Print a name as a TypeSpec identifier, escaping it with backticks
 * when it is a keyword or is not a plain identifier.
 */
export function toTspIdentifier(name: string): string {
  if (PLAIN_IDENTIFIER.test(name) && !KEYWORDS.has(name)) {
    return name;
  }
  return "`" + name.replace(/\\/g, "\\\\").replace(/`/g, "\\`") + "`";
}
