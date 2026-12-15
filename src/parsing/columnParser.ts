import { mapRailsType } from "../mapping/railsTypeMapper.js";
import { buildColumnComment, buildReferenceComment } from "../processing/columnOptionProcessor.js";
import { parseRubyOptions, readRubyDefault, readRubyString } from "./rubyOptions.js";

export interface Field {
  name: string;
  type: string;
  nullable: boolean;
  description?: string;
  metadata?: string;
  default?: string | number | boolean;
}

// Statements in a create_table block that define indexes or constraints, not columns.
const NON_COLUMN_METHODS = new Set([
  "index",
  "check_constraint",
  "unique_constraint",
  "exclusion_constraint",
]);

export function parseColumns(tableBody: string): Field[] {
  const fields: Field[] = [];
  const lines = tableBody.split("\n");

  for (const line of lines) {
    const trimmed = line.trim();

    if (/t\.timestamps\b/.test(trimmed)) {
      fields.push(...parseTimestamps(trimmed));
      continue;
    }

    const fieldMatch = /t\.(\w+)\s+"([^"]+)"(.*)/.exec(trimmed);
    if (!fieldMatch) continue;

    const [, type, name, rest] = fieldMatch;
    if (NON_COLUMN_METHODS.has(type)) continue;

    if (type === "references" || type === "belongs_to") {
      fields.push(...parseReference(name, rest));
    } else {
      fields.push(parseColumn(type, name, rest));
    }
  }

  return fields;
}

function parseTimestamps(line: string): Field[] {
  const nullable = /null:\s*false/.test(line) ? false : true;
  return [
    {
      name: "created_at",
      type: "utcDateTime",
      nullable,
      description: undefined,
      metadata: undefined,
    },
    {
      name: "updated_at",
      type: "utcDateTime",
      nullable,
      description: undefined,
      metadata: undefined,
    },
  ];
}

function parseReference(name: string, rest: string): Field[] {
  const options = parseRubyOptions(rest);
  const nullable = options.get("null") !== "false";
  const refType = /type:\s*:(\w+)/.exec(rest)?.[1];
  const fieldType = refType ? mapRailsType(refType) : mapRailsType("references");
  const baseComment = readRubyString(options.get("comment"));
  const toTableMatch = /foreign_key:\s*{[^}]*to_table:\s*:(\w+)/.exec(rest);
  const refTable = toTableMatch?.[1] || name;

  const commentData = buildReferenceComment(baseComment, refTable);

  const idField: Field = {
    name: `${name}_id`,
    type: fieldType,
    nullable,
    description: commentData.description,
    metadata: commentData.metadata,
  };

  // A polymorphic reference also stores the class name of the record it points to.
  if (options.get("polymorphic") === "true") {
    return [idField, { name: `${name}_type`, type: "string", nullable }];
  }
  return [idField];
}

function parseColumn(type: string, name: string, rest: string): Field {
  const options = parseRubyOptions(rest);
  const nullable = options.get("null") !== "false";
  const baseComment = readRubyString(options.get("comment"));
  const defaultValue = readRubyDefault(options.get("default"));

  const precision = /^\d+$/.exec(options.get("precision") ?? "")?.[0];
  const scale = /^\d+$/.exec(options.get("scale") ?? "")?.[0];
  const limit = /^\d+$/.exec(options.get("limit") ?? "")?.[0];

  const commentData = buildColumnComment(baseComment, defaultValue, precision, scale, limit);

  const baseType = mapRailsType(type);
  const field: Field = {
    name,
    type: options.get("array") === "true" ? `${baseType}[]` : baseType,
    nullable,
    description: commentData.description,
    metadata: commentData.metadata,
  };

  if (defaultValue !== undefined) {
    field.default = defaultValue;
  }

  return field;
}
