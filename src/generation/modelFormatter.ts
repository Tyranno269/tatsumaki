import { getEnumType } from "./enumGenerator.js";
import type { EnumDefinition } from "../parsing/enumParser.js";
import type { TableModel } from "../parsing/schemaParser.js";
import { toTspIdentifier } from "../utils/typespecIdentifier.js";

// A "*/" in the text would end the doc comment early.
const docComment = (text: string, indent: string): string =>
  `${indent}/** ${text.replace(/\*\//g, "*\\/")} */\n`;

export function formatModelDefinition(model: TableModel, enums: EnumDefinition[] = []): string {
  const tableComment = model.comment ? docComment(model.comment, "  ") : "";
  const fields = model.fields
    .map((field) => {
      const fieldDescription = field.description ? docComment(field.description, "    ") : "";

      // Check if field has enum type
      const enumType = getEnumType(field.name, model.name, enums);
      const baseType = enumType || field.type;
      const fieldType = field.nullable ? `${baseType} | null` : baseType;

      const metadataComment = field.metadata ? ` // ${field.metadata}` : "";
      const fieldLine = `    ${toTspIdentifier(field.name)}: ${fieldType};${metadataComment}`;
      return fieldDescription + fieldLine;
    })
    .join("\n");

  return `${tableComment}  model ${model.name} {\n${fields}\n  }`;
}

export function formatModelDefinitions(models: TableModel[], enums: EnumDefinition[] = []): string {
  return models.map((model) => formatModelDefinition(model, enums)).join("\n\n");
}
