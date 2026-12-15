import { parseHashContent, parseArrayContent, toPascalCase } from "../utils/enumUtils.js";

export interface EnumDefinition {
  fieldName: string;
  values: string[];
  modelName: string;
}

export interface EnumField {
  name: string;
  enumType: string;
  modelName: string;
}

/**
 * Extract enum values from hash format (with do block support)
 */
const extractHashEnum = (line: string, lines: string[], startIndex: number): string[] => {
  let content = line;
  let braceCount = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;

  let i = startIndex + 1;
  while (braceCount > 0 && i < lines.length) {
    const nextLine = lines[i];
    content += " " + nextLine.trim();
    braceCount += (nextLine.match(/\{/g) || []).length - (nextLine.match(/\}/g) || []).length;

    if (nextLine.includes("} do")) {
      break;
    }
    i++;
  }

  const hashMatch = content.match(/\{([^}]+)\}/);
  return hashMatch ? parseHashContent(hashMatch[1]) : [];
};

/**
 * Extract enum values from array format
 */
const extractArrayEnum = (line: string, lines: string[], startIndex: number): string[] => {
  let content = line;
  let bracketCount = (line.match(/\[/g) || []).length - (line.match(/\]/g) || []).length;

  let i = startIndex + 1;
  while (bracketCount > 0 && i < lines.length) {
    const nextLine = lines[i];
    content += " " + nextLine.trim();
    bracketCount += (nextLine.match(/\[/g) || []).length - (nextLine.match(/\]/g) || []).length;
    i++;
  }

  const arrayMatch = content.match(/\[([^\]]+)\]/);
  return arrayMatch ? parseArrayContent(arrayMatch[1]) : [];
};

// %i and %w literals, with any of the bracket pairs Ruby allows: %i[a b], %w(a b), %i{a b}, %w<a b>.
const PERCENT_LITERAL = /%[iw](?:\[([^\]]*)\]|\(([^)]*)\)|\{([^}]*)\}|<([^>]*)>)/;

/**
 * Extract enum values from %i and %w formats
 */
const extractPercentEnum = (line: string): string[] => {
  const match = PERCENT_LITERAL.exec(line);
  if (!match) return [];

  const body = match[1] ?? match[2] ?? match[3] ?? match[4] ?? "";
  return body
    .trim()
    .split(/\s+/)
    .filter((item) => item.length > 0);
};

/**
 * Extract enum values from keyword argument format
 */
const extractKeywordEnum = (line: string): string[] => {
  const afterComma = line.split(",").slice(1).join(",").trim();

  if (afterComma.includes("{") || afterComma.includes("[") || PERCENT_LITERAL.test(afterComma)) {
    return [];
  }

  return parseHashContent(afterComma);
};

/**
 * Extract enum values based on format
 */
const extractEnumValues = (line: string, lines: string[], startIndex: number): string[] => {
  // Before the bracket checks, which would read %i[a b] as an array of one value "a b".
  if (PERCENT_LITERAL.test(line)) {
    return extractPercentEnum(line);
  }
  if (line.includes("{")) {
    return extractHashEnum(line, lines, startIndex);
  }
  if (line.includes("[")) {
    return extractArrayEnum(line, lines, startIndex);
  }
  return extractKeywordEnum(line);
};

/**
 * Parse Rails model content for enum definitions
 */
export const parseRailsEnums = (modelContent: string, modelName: string): EnumDefinition[] => {
  const lines = modelContent.split("\n");
  const enums: EnumDefinition[] = [];

  for (let i = 0; i < lines.length; i++) {
    // The keyword syntax used before Rails 7 (`enum status: {...}`) is read as `enum :status, {...}`.
    const line = lines[i].trim().replace(/^enum\s*\(?\s*(\w+):\s+/, "enum :$1, ");
    const enumMatch = line.match(/^enum[\s(]+:(\w+),\s*/);

    if (enumMatch) {
      const fieldName = enumMatch[1];
      const values = extractEnumValues(line, lines, i);

      if (values.length > 0) {
        enums.push({ fieldName, values, modelName });
      }
    }
  }

  return enums;
};

/**
 * Get model name from file path
 */
export const getModelNameFromPath = (filePath: string): string => {
  const fileName = filePath.split("/").pop() || "";
  const baseName = fileName.replace(".rb", "");
  return toPascalCase(baseName);
};
