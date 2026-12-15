import minimist from "minimist";

export const USAGE = `Usage: tatsumaki [options]

Generate TypeSpec models from a Rails db/schema.rb.

Options:
  --out <path>     Output file (default: rails.tsp)
  --schema <path>  Path to schema.rb (default: search ./db/schema.rb, then the parent directories)
  --force          Overwrite the output file if it exists
  --append         Append models that are not in the output file yet
  -h, --help       Show this help
  -v, --version    Show the version
`;

export type CliCommand =
  | { kind: "help" }
  | { kind: "version" }
  | { kind: "error"; message: string }
  | {
      kind: "generate";
      options: { out: string; schema?: string; force: boolean; append: boolean };
    };

const STRING_OPTIONS = ["out", "schema"];
const BOOLEAN_OPTIONS = ["force", "append", "help", "version"];
const ALIASES = { h: "help", v: "version" };
const KNOWN = new Set([...STRING_OPTIONS, ...BOOLEAN_OPTIONS, ...Object.keys(ALIASES), "_"]);

export function parseCliArgs(argv: string[]): CliCommand {
  const args = minimist(argv, { string: STRING_OPTIONS, boolean: BOOLEAN_OPTIONS, alias: ALIASES });

  const unknown = Object.keys(args).filter((key) => !KNOWN.has(key));
  if (unknown.length > 0) {
    const names = unknown.map((key) => (key.length === 1 ? `-${key}` : `--${key}`)).join(", ");
    return { kind: "error", message: `Unknown option: ${names}\n\n${USAGE}` };
  }
  if (args._.length > 0) {
    return { kind: "error", message: `Unexpected argument: ${args._.join(" ")}\n\n${USAGE}` };
  }
  if (args.help) return { kind: "help" };
  if (args.version) return { kind: "version" };

  for (const name of STRING_OPTIONS) {
    if (name in args && args[name] === "") {
      return { kind: "error", message: `--${name} needs a path` };
    }
  }
  return {
    kind: "generate",
    options: {
      out: args.out || "rails.tsp",
      schema: args.schema || undefined,
      force: args.force,
      append: args.append,
    },
  };
}
