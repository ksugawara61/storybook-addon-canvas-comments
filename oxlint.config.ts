import type { FileContractOptions } from "eslint-plugin-file-contract";
import { defineConfig } from "oxlint";

/**
 * src のレイヤー構成。上の層から下の層にだけ依存してよい。
 *
 * - 入口: src/index.ts（preset）・manager.tsx・preview.ts・board-manager.tsx・cli/*・cloudflare/**。どの層からも import しない
 * - ui: ブラウザで動く画面（ui/preview は preview iframe、ui/board はボード）。domain だけを使う
 * - usecase: CLI と dev server が使う処理の流れ。infra と domain を使う
 * - infra: fs・R2・HTTP・vite・typescript とのやりとり。domain を使う
 * - domain: 型・schema・純粋なロジック。外部の module を使わない
 *
 * 各層は src/<層>/<領域>/<file> の深さに固定する（allowed-files）。
 * 深さが決まっているので、相対パスの glob だけで依存の向きを書ける。
 * hosted mode は src/ をコピーして src/cloudflare から deploy するので、パスエイリアスは使わない。
 */

const node = [{ from: "node:**" }];
const domain = [{ from: "../../domain/*/*.ts" }];
const sameLayer = [{ from: "./*.ts" }, { from: "../*/*.ts" }];
const storybook = [{ from: "storybook/**" }, { from: "@storybook/icons" }];

/** The most lines a file may have. A larger file is split into files of the same layer. */
const MAX_LINES = 350;

const anyExport: FileContractOptions["exports"] = [
  { kind: "function" },
  { kind: "constant" },
  { kind: "type" },
  { kind: "errorClass", name: "*Error" },
];
const anyDeclaration: FileContractOptions["declarations"] = [
  "function",
  "constant",
  "type",
  "errorClass",
];

const contract = (
  options: Omit<FileContractOptions, "locale">,
): ["error", FileContractOptions] => [
  "error",
  {
    declarations: anyDeclaration,
    exports: anyExport,
    locale: "ja",
    maxLines: MAX_LINES,
    ...options,
  },
];

const layer = (options: Pick<FileContractOptions, "imports" | "role">) =>
  contract(options);

const tests = ["src/**/*.test.ts", "src/test/**"];

/** Entries that Storybook loads into the manager or the preview. */
const browserEntryImports: FileContractOptions["imports"] = [
  { from: "react" },
  ...storybook,
  { from: "./domain/*/*.ts" },
  { from: "./ui/*/*.ts" },
  { from: "./ui/*/*.tsx" },
];

/** A CLI command: it only parses its arguments and runs, with `runCli(main)`. */
const cliCommand = contract({
  exports: [],
  imports: [
    ...node,
    { from: "./*.ts" },
    { from: "../domain/*/*.ts" },
    { from: "../infra/*/*.ts" },
    { from: "../usecase/*/*.ts" },
  ],
  role: "CLI のコマンド",
  sideEffects: ["runCli"],
});

/**
 * ファイル種別ごとの契約。層の契約より後に書いて、同じファイルでは種別の契約を優先させる。
 */
const fileKindOverrides = [
  {
    files: ["src/domain/*/types.ts"],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["type"],
        exports: [{ kind: "type" }],
        imports: [{ from: "./*.ts", typeOnly: true }],
        role: "domain の types.ts",
      }),
    },
  },
  {
    files: ["src/domain/*/*-schema.ts"],
    rules: {
      "file-contract/file-contract": contract({
        exports: [
          { kind: "type" },
          { kind: "function", name: "parse*" },
          { kind: "function", name: "serialize*" },
          { kind: "function", name: "create*" },
          { kind: "function", name: "read*" },
          { kind: "function", name: "is*" },
        ],
        imports: sameLayer,
        role: "domain の *-schema.ts",
      }),
    },
  },
  {
    files: ["src/domain/*/constants.ts"],
    rules: {
      "file-contract/file-contract": contract({
        declarations: ["constant"],
        exports: [{ kind: "constant" }, { kind: "function", name: "get*" }],
        imports: [{ from: "../*/constants.ts" }],
        role: "domain の constants.ts",
      }),
    },
  },
  {
    files: ["src/ui/*/use-*.ts"],
    rules: {
      "file-contract/file-contract": contract({
        exports: [
          { kind: "function", name: "use*" },
          { kind: "constant", name: "*_MEDIA_QUERY" },
          { kind: "type" },
        ],
        imports: [
          { from: "react" },
          ...storybook,
          { from: "./*.ts" },
          { from: "./*.tsx" },
          ...domain,
        ],
        role: "ui の use-*.ts（hook）",
      }),
    },
  },
];

export default defineConfig({
  jsPlugins: ["eslint-plugin-file-contract"],
  overrides: [
    {
      files: ["src/**"],
      rules: {
        "file-contract/allowed-files": [
          "error",
          {
            allowed: [
              "index.ts",
              "index.test.ts",
              "manager.tsx",
              "preview.ts",
              "board-manager.tsx",
              "cli/*.ts",
              "cloudflare/**",
              "domain/*/*.ts",
              "infra/*/*.ts",
              "usecase/*/*.ts",
              "ui/*/*.ts",
              "ui/*/*.tsx",
              "test/*.ts",
            ],
            locale: "ja",
            scope: "src",
          },
        ],
      },
    },
    {
      excludeFiles: tests,
      files: ["src/domain/**"],
      rules: {
        "file-contract/file-contract": layer({
          imports: sameLayer,
          role: "domain",
        }),
      },
    },
    {
      excludeFiles: tests,
      files: ["src/infra/**"],
      rules: {
        "file-contract/file-contract": layer({
          imports: [
            ...node,
            { from: "typescript" },
            { from: "vite" },
            ...sameLayer,
            ...domain,
          ],
          role: "infra",
        }),
      },
    },
    {
      excludeFiles: tests,
      files: ["src/usecase/**"],
      rules: {
        "file-contract/file-contract": layer({
          imports: [
            ...node,
            ...sameLayer,
            ...domain,
            { from: "../../infra/*/*.ts" },
          ],
          role: "usecase",
        }),
      },
    },
    {
      excludeFiles: tests,
      files: ["src/ui/**"],
      rules: {
        "file-contract/file-contract": layer({
          imports: [
            { from: "react" },
            ...storybook,
            { from: "dom-accessibility-api" },
            { from: "./*.ts" },
            { from: "./*.tsx" },
            ...domain,
          ],
          role: "ui",
        }),
      },
    },
    {
      files: ["src/index.ts"],
      rules: {
        "file-contract/file-contract": contract({
          imports: [
            ...node,
            { from: "vite" },
            { from: "./domain/*/*.ts" },
            { from: "./infra/*/*.ts" },
          ],
          role: "preset の入口（index.ts）",
        }),
      },
    },
    {
      files: ["src/manager.tsx", "src/board-manager.tsx"],
      rules: {
        "file-contract/file-contract": contract({
          imports: browserEntryImports,
          role: "manager の入口",
          sideEffects: ["addons.register"],
        }),
      },
    },
    {
      files: ["src/preview.ts"],
      rules: {
        "file-contract/file-contract": contract({
          imports: browserEntryImports,
          role: "preview の入口",
        }),
      },
    },
    {
      files: ["src/cli/*.ts"],
      rules: { "file-contract/file-contract": cliCommand },
    },
    {
      files: ["src/cli/options.ts", "src/cli/board-source.ts"],
      rules: {
        "file-contract/file-contract": contract({
          imports: [
            { from: "../domain/*/*.ts" },
            { from: "../infra/*/*.ts" },
          ],
          role: "CLI の共通処理",
        }),
      },
    },
    {
      files: ["src/cloudflare/functions/**"],
      rules: {
        "file-contract/file-contract": layer({
          imports: [
            { from: "+(../)domain/*/*.ts" },
            { from: "+(../)shared.ts" },
          ],
          role: "cloudflare の Pages Functions",
        }),
      },
    },
    {
      files: ["src/cloudflare/shared.ts"],
      rules: {
        "file-contract/file-contract": layer({
          imports: [
            { from: "../domain/*/*.ts" },
            { from: "../infra/storage/*.ts" },
          ],
          role: "cloudflare の shared.ts",
        }),
      },
    },
    ...fileKindOverrides,
  ],
});
