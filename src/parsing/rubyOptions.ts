/**
 * Readers for the keyword options that schema.rb writes after a table or column name,
 * such as `, null: false, default: "on sale", comment: "Shown as \"title\""`.
 */

/**
 * Split option text at top-level commas, skipping commas inside
 * string literals, hashes, arrays, parentheses and lambdas.
 */
function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === "{" || c === "[" || c === "(") depth++;
    else if (c === "}" || c === "]" || c === ")") depth--;
    else if (c === "," && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

/**
 * Parse `key: value` options into a map from key to the value's source text.
 */
export function parseRubyOptions(text: string): Map<string, string> {
  const options = new Map<string, string>();
  for (const part of splitTopLevel(text)) {
    const match = /^\s*([A-Za-z_]\w*):\s+([\s\S]*?)\s*$/.exec(part);
    if (match) options.set(match[1], match[2]);
  }
  return options;
}

const RUBY_ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", s: " ", "0": "\0" };

/**
 * The value of a double-quoted Ruby string literal, as String#inspect writes it.
 */
export function readRubyString(source: string | undefined): string | undefined {
  const match = /^"((?:[^"\\]|\\.)*)"$/s.exec(source ?? "");
  if (!match) return undefined;
  return match[1].replace(/\\(.)/gs, (_, c: string) => RUBY_ESCAPES[c] ?? c);
}

/**
 * A column default: a string, a number or a boolean. Other defaults, such as
 * lambdas (`-> { "now()" }`), are not values the schema can show.
 */
export function readRubyDefault(source: string | undefined): string | number | boolean | undefined {
  if (source === undefined) return undefined;
  const text = readRubyString(source);
  if (text !== undefined) return text;
  if (/^-?\d+(\.\d+)?$/.test(source)) return Number(source);
  if (source === "true" || source === "false") return source === "true";
  return undefined;
}
