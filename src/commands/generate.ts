import fg from "fast-glob";
import { promises as fs } from "fs";
import * as path from "path";

import { parseRelevantRailsEnums } from "../discovery/modelFinder.js";
import { formatModelDefinitions } from "../generation/modelFormatter.js";
import { defaultRailsTspTemplate } from "../generation/tspTemplates.js";
import type { EnumDefinition } from "../parsing/enumParser.js";
import { parseSchema, type TableModel } from "../parsing/schemaParser.js";
import { ensureDir, fileExists, readFile } from "../utils/fs.js";
import { resolvePath } from "../utils/path.js";

type GenerateOptions = {
  cwd: string;
  force?: boolean;
  append?: boolean;
  out?: string;
  schema?: string;
};

export async function generateRailsTsp({
  cwd,
  force = false,
  append = false,
  out = "rails.tsp",
  schema,
}: GenerateOptions) {
  const targetPath = resolvePath(cwd, out);

  const exists = await fileExists(targetPath);

  // Handle existing file based on options
  if (exists && !force && !append) {
    throw new Error("Output file already exists. Use --force to overwrite or --append to append.");
  }

  const schemaPath = schema ? resolvePath(cwd, schema) : await findSchemaRb(cwd);
  if (!schemaPath) {
    throw new Error("rails schema.rb not found. Pass its path with --schema.");
  }
  if (!(await fileExists(schemaPath))) {
    throw new Error(`schema.rb not found at: ${schemaPath}`);
  }

  const schemaContent = await readFile(schemaPath);
  const models = parseSchema(schemaContent);

  // Extract table names from schema.rb
  const tableNames = models.map((model) => model.tableName);

  // Parse Rails model files for enum definitions (only for relevant tables)
  // The Rails root is the directory that contains db/.
  const projectRoot = path.dirname(path.dirname(schemaPath));
  const enums = await parseRelevantRailsEnums(projectRoot, tableNames);

  // Sort models alphabetically for stable output
  models.sort((a, b) => a.name.localeCompare(b.name));

  if (append && exists) {
    await appendToFile(targetPath, models, enums);
  } else {
    const content = defaultRailsTspTemplate(models, enums);
    await ensureDir(path.dirname(targetPath));
    await fs.writeFile(targetPath, content, "utf-8");
    console.log?.(
      `${exists ? "Overwritten" : "Created"} ${path.basename(targetPath)} at: ${targetPath}`,
    );
  }
}

async function appendToFile(targetPath: string, models: TableModel[], enums: EnumDefinition[]) {
  const existing = await fs.readFile(targetPath, "utf-8");

  const existingModels = extractExistingModels(existing);
  const newModels = models.filter((model) => !existingModels.has(model.name));

  if (newModels.length === 0) {
    console.log?.("No new models to append.");
    return;
  }

  const appendContent = generateAppendContent(newModels, enums);
  const updatedContent = existing.replace(/(}\s*)$/, appendContent + "\n$1");

  await fs.writeFile(targetPath, updatedContent, "utf-8");
  console.log?.(`Appended ${newModels.length} models to: ${targetPath}`);
}

function extractExistingModels(content: string): Set<string> {
  const existingModels = new Set<string>();
  const modelRegex = /model\s+(\w+)\s*{/g;
  let match;
  while ((match = modelRegex.exec(content)) !== null) {
    existingModels.add(match[1]);
  }
  return existingModels;
}

function generateAppendContent(models: TableModel[], enums: EnumDefinition[]): string {
  const timestamp = new Date().toISOString().split("T")[0];
  const separator = `\n  // ---- appended at ${timestamp} ----`;
  const modelDefinitions = formatModelDefinitions(models, enums);

  return separator + "\n\n" + modelDefinitions;
}

async function findSchemaRb(cwd: string): Promise<string | null> {
  // The current directory first, then the usual places next to it.
  const priorityPaths = ["db/schema.rb", "../backend/db/schema.rb", "../api/db/schema.rb"];

  for (const candidate of priorityPaths) {
    const fullPath = resolvePath(cwd, candidate);
    if (await fileExists(fullPath)) {
      return fullPath;
    }
  }

  // Glob search
  const patterns = ["../**/db/schema.rb", "../../**/db/schema.rb"];

  for (const pattern of patterns) {
    const matches = (
      await fg(pattern, {
        cwd,
        ignore: ["**/node_modules/**", "**/.git/**", "**/dist/**", "**/build/**"],
        absolute: true,
      })
    ).sort();

    if (matches.length > 1) {
      console.warn?.(
        `Found ${matches.length} schema.rb files:\n${matches.map((m) => `  ${m}`).join("\n")}\n` +
          `Using ${matches[0]}. Pass --schema to choose another.`,
      );
    }
    if (matches.length > 0) {
      return matches[0];
    }
  }

  return null;
}
