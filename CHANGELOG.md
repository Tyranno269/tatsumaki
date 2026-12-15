# Changelog

## [1.3.0] - 2026-12-16

### Changed output

Regenerating with this version can change an existing `rails.tsp`:

- **Model names follow Rails**: table names are singularized with the same rules and priority as ActiveSupport, so some model names change, e.g. `movies` → `Movie` (was `Movy`), `wolves` → `Wolf` (was `Wolfe`), `shoes` → `Shoe` (was `Sho`), `databases` → `Database` (was `Databasis`). Enums of those models are now attached ([#40](https://github.com/Tyranno269/tatsumaki/issues/40)).
- **Keyword names are escaped**: column names and enum values that are TypeSpec keywords are written with backticks, e.g. `` `model`: string; `` ([#36](https://github.com/Tyranno269/tatsumaki/issues/36)).
- **Unknown CLI options are errors**: a typo such as `--frce`, or a positional argument, now exits with an error instead of being ignored ([#52](https://github.com/Tyranno269/tatsumaki/issues/52)).

### Added

- **`--schema <path>`**: use a specific `schema.rb` instead of searching for one ([#52](https://github.com/Tyranno269/tatsumaki/issues/52)).
- **`--help` and `--version`** ([#52](https://github.com/Tyranno269/tatsumaki/issues/52)).
- **Schema search**: `db/schema.rb` in the current directory is checked first, and a warning lists the files when the search finds more than one ([#52](https://github.com/Tyranno269/tatsumaki/issues/52)).
- **Array columns**: `array: true` gives `type[]` ([#54](https://github.com/Tyranno269/tatsumaki/issues/54)).
- **Polymorphic references**: `polymorphic: true` also gives `<name>_type: string` ([#54](https://github.com/Tyranno269/tatsumaki/issues/54)).
- **Enum syntax**: `%i[...]`, `%w[...]` and other `%i`/`%w` delimiters ([#34](https://github.com/Tyranno269/tatsumaki/issues/34)), and the keyword syntax `enum status: {...}` used before Rails 7 ([#50](https://github.com/Tyranno269/tatsumaki/issues/50)).

### Fixed

- **Columns after a name containing "end"** (`backend_url`, `ended_at`, `friend_id`, ...) were dropped with the rest of the table ([#32](https://github.com/Tyranno269/tatsumaki/issues/32)).
- **Constraints and expression indexes** (`t.check_constraint`, `t.unique_constraint`, `t.exclusion_constraint`, `t.index "lower(...)"`) were read as columns and broke compilation ([#38](https://github.com/Tyranno269/tatsumaki/issues/38)).
- **Comments and defaults** with escaped quotes, spaces, commas or negative numbers were cut or dropped, and `*/` in a comment ended the doc comment ([#48](https://github.com/Tyranno269/tatsumaki/issues/48)).
- **Serial primary keys** (`id: :serial`, `id: :bigserial`) became `string` ([#54](https://github.com/Tyranno269/tatsumaki/issues/54)).
- **`--out` into a missing directory** failed with `ENOENT`, and the message always named `rails.tsp` ([#44](https://github.com/Tyranno269/tatsumaki/issues/44)).

### Technical

- **CI and Dependabot**: GitHub Actions runs test on Node.js 22, 24 and 26, and format check, lint, typecheck and build; Dependabot updates npm packages and actions weekly ([#20](https://github.com/Tyranno269/tatsumaki/issues/20)).
- **pnpm only**: `package-lock.json` removed, pnpm pinned with `packageManager` ([#20](https://github.com/Tyranno269/tatsumaki/issues/20)).
- **Compile tests**: generated TypeSpec is compiled with `@typespec/compiler` in the test suite ([#30](https://github.com/Tyranno269/tatsumaki/issues/30), [#42](https://github.com/Tyranno269/tatsumaki/issues/42)).
- **Removed unused tools**: `ts-patch`, `typescript-transform-paths`, `ts-node` and `test-runner.mjs` ([#46](https://github.com/Tyranno269/tatsumaki/issues/46)).
- **Dependencies**: TypeScript 6, vitest 5, @types/node 26, eslint-plugin-n 18 and other development dependencies updated. Runtime dependencies are unchanged.

## [1.2.2] - 2025-11-17

### Changed

- **Directory structure refactoring**: Reorganized `src/utils` into functional subdirectories for better code organization
  - `src/parsing/`: Rails schema and model file parsing (schemaParser, columnParser, enumParser)
  - `src/generation/`: TypeSpec output generation (enumGenerator, modelFormatter, tspTemplates)
  - `src/mapping/`: Data transformation (railsTypeMapper)
  - `src/processing/`: Specific data processing (columnOptionProcessor)
  - `src/discovery/`: File discovery and filtering (modelFinder)
  - `src/utils/`: Pure utility functions (enumUtils, fs, path, railsInflector, stringUtils)
  - Improved code discoverability and maintainability with clear separation of concerns

### Technical

- **Modular architecture enhancement**: Files organized by functional responsibility rather than technical grouping
- **Import path updates**: All relative imports updated to reflect new directory structure
- **Test organization**: Test files moved to corresponding functional directories
- **Zero functional changes**: Implementation logic remains unchanged, only structural improvements

## [1.2.1] - 2025-11-17

### Fixed

- **Enum namespace conflicts**: Fixed TypeSpec compilation errors caused by duplicate names between enum namespaces and model names
  - Changed enum namespaces from `namespace Company` to `namespace CompanyEnums`
  - Updated enum type references from `Company.Status` to `CompanyEnums.Status`
  - Resolves "Duplicate name" errors during `pnpm tsp compile .`

## [1.2.0] - 2025-11-17

### Added

- **Rails enum support**: Automatically generate TypeSpec enums from Rails model enum definitions
  - Supports all Rails enum formats: hash `{ disabled: 0, enabled: 1 }`, array `[ :active, :archived ]`, %i notation `%i(online offline)`, and keyword arguments `series_a: 0, series_b: 1`
  - Handles complex enum definitions with do blocks and state machine logic
  - Generates namespaced TypeSpec enums to avoid naming conflicts
  - Automatically replaces integer fields with proper enum types in models
  - Only processes models that correspond to tables defined in schema.rb

### Technical

- **Smart model filtering**: Only analyzes Rails models that have corresponding tables in schema.rb
  - Converts table names to model names (companies → Company) for accurate matching
  - Prevents processing of models without database tables (e.g., concerns, abstract models)
- **Namespace-based enum generation**: Creates model-specific namespaces for enum definitions
  - Example: `Company.Status`, `Company.CompanyStatus` to avoid conflicts
  - Replaces `int32` fields with proper enum types: `status: Company.Status`
- **Comprehensive enum parsing**: Handles all Rails enum syntaxes including edge cases
  - Multi-line enum definitions with proper bracket/brace counting
  - Do block detection and content exclusion
  - Symbol and string value extraction with proper formatting
- **Code organization improvements**: Separated enum functionality into focused modules
  - `enumParser.ts`: Rails enum definition parsing
  - `enumGenerator.ts`: TypeSpec enum and namespace generation
  - `enumUtils.ts`: Shared utility functions
  - `modelFinder.ts`: Rails model file discovery and filtering

## [1.1.5] - 2025-11-14

### Changed

- **Development tooling improvements**: Unified package manager usage and optimized TypeScript configuration
  - Updated all development scripts to use `pnpm` consistently
  - Improved developer experience with consistent tooling

### Technical

- **TypeScript configuration analysis**: Comprehensive ES target compatibility testing
  - Analyzed ES2020-ESNext compatibility with TypeScript 5.9.3
  - Verified ESNext as viable option for latest JavaScript features
  - Prepared foundation for future TypeScript configuration improvements
- **Package manager consistency**: All npm scripts now use pnpm for better performance and consistency
  - `prepare` and `prepublishOnly` scripts updated to use pnpm
  - Development documentation updated accordingly
  - Maintains npm for end-user installation in README

## [1.1.4] - 2025-11-12

### Added

- **JSDoc comments for OpenAPI generation**: Table and column comments now use JSDoc syntax for proper OpenAPI documentation
  - Table comments: `// comment` → `/** comment */` above model
  - Column comments: `field: type; // comment` → `/** comment */\nfield: type;`
  - Technical metadata (limit, precision, etc.) remain as inline comments for clarity
  - Improves TypeSpec → OpenAPI compilation with proper descriptions

### Changed

- **Comment structure separation**: Split comments into description and metadata
  - `description`: User-facing comments (converted to JSDoc)
  - `metadata`: Technical information (limit, precision, references, defaults)
  - Better separation of concerns for documentation vs. technical details

### Technical

- Refactored `buildColumnComment` to separate description from metadata
- Added `buildReferenceComment` function for cleaner reference handling
- Updated `modelFormatter.ts` to generate JSDoc comments for descriptions
- Enhanced test coverage for new comment structure
- Improved code maintainability with specialized comment functions

## [1.1.3] - 2025-11-11

### Changed

- **Nullable field representation**: Changed nullable columns from optional fields to union types with null
  - `field?: type` → `field: type | null` for columns without `null: false`
  - Better matches Rails API behavior where nullable fields return `null` values instead of being omitted
  - More accurate TypeScript types for API responses

## [1.1.2] - 2025-11-07

### Changed

- **Build system migration**: Replaced TypeScript compiler (tsc) with tsdown for faster builds
  - Build time reduced from ~5s to ~2s (60% improvement)
  - Bundle size optimized with tree shaking
  - Single executable output for better CLI distribution
  - Added separate type checking with `tsc --noEmit`

### Technical

- Migrated from `tsc` to `tsdown` build system
- Updated package.json exports to use `.mjs` and `.d.mts` extensions
- Added `tsdown.config.ts` with Node.js 18 target optimization
- Enhanced CI/CD pipeline with separate type checking step
- Maintained 100% backward compatibility

## [1.1.1] - 2025-11-06

### Fixed

- **TypeSpec compilation compatibility**: Fixed `@service` decorator syntax
  - Changed `@service({ title: "Rails API" })` to `@service(#{ title: "Rails API" })`
  - Generated TypeSpec files now compile correctly with `pnpm tsp compile .`
  - Resolved TypeSpec parser error due to incorrect object syntax

## [1.1.0] - 2025-11-06

### Fixed

- **Singularization bug**: Fixed incorrect singularization for words ending in "es"
  - `company_branches` now correctly becomes `CompanyBranch` (was `CompanyBranche`)
  - Added proper Rails ActiveSupport::Inflector compatibility
  - Supports all words ending in "ches", "shes", "xes", "ses" patterns

### Changed

- **Modular architecture**: Refactored monolithic parser into specialized modules
  - `columnParser.ts`: Individual column parsing logic
  - `railsTypeMapper.ts`: Rails → TypeSpec type conversion
  - `columnOptionProcessor.ts`: Column options and comment generation
  - `stringUtils.ts`: String transformation utilities
  - `railsInflector.ts`: Rails-compatible singularization (existing)
- **Improved maintainability**: Clear separation of concerns for future extensibility
- **TypeScript compliance**: Fixed `verbatimModuleSyntax` type import/export issues

### Technical

- Split 150+ line `schemaParser.ts` into 5 focused modules (6-48 lines each)
- Enhanced code organization for upcoming enum support
- Maintained 100% backward compatibility and test coverage

## [1.0.0] - 2025-11-06

### Added

- **Rails schema.rb parser**: Automatically generates TypeSpec models from Rails database schema
- **Smart schema detection**: Uses fast-glob to find `db/schema.rb` in monorepo structures
- **Comprehensive type mapping**: Rails types → TypeSpec types (string, int32, int64, utcDateTime, etc.)
- **Custom primary key support**: Handles `primary_key: "account_id"` and `id: false` tables
- **Default value parsing**: Extracts primitive default values (string, number, boolean) to comments
- **Enhanced foreign key references**: Supports `foreign_key: { to_table: :companies }` for accurate reference mapping
- **References support**: `t.references` → `user_id: int64 // ref: user` with custom type support
- **Timestamps expansion**: `t.timestamps` → `created_at` + `updated_at` fields
- **Comment preservation**: Table and column comments mapped to TypeSpec comments
- **Metadata extraction**: Precision/scale for decimals, limit for strings
- **CLI options**:
  - `--force`: Overwrite existing files
  - `--append`: Append new models to existing files (duplicate detection)
  - `--out <path>`: Custom output file path
- **Safety features**:
  - Prevents accidental overwrites by default
  - Alphabetical model sorting for stable diffs
  - Duplicate model detection in append mode

### Technical

- TypeScript with ESM modules
- Vitest for testing (migrated from Jest for better ESM support)
- Fast-glob for flexible file discovery
- Minimist for CLI argument parsing
- Comprehensive test coverage with 10 test cases covering all major Rails schema patterns
- Type safety improvements with proper TypeScript interfaces
- Enhanced error handling and edge case coverage

### Features

- **Table parsing**: Handles tables with/without comments, custom id types, `id: false`
- **Field parsing**: All Rails column types, nullable detection, references with custom types
- **PascalCase conversion**: `user_profiles` → `UserProfile`
- **Singularization**: `cities` → `City`
- **Error handling**: Clear error messages for missing schema files
