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

const anyExport: FileContractOptions["exports"] = [
  { kind: "function" },
  { kind: "constant" },
  { kind: "type" },
];
const anyDeclaration: FileContractOptions["declarations"] = [
  "function",
  "constant",
  "type",
];

const layer = (
  options: Pick<FileContractOptions, "imports" | "role">,
): ["error", FileContractOptions] => [
  "error",
  {
    declarations: anyDeclaration,
    exports: anyExport,
    locale: "ja",
    ...options,
  },
];

/**
 * class と let を使っていて、まだ file-contract を当てられないファイル。
 * factory 関数と const に書き換えたものから外していく。
 */
const pendingClassOrLet = [
  "src/infra/board/board-api-client.ts",
  "src/infra/storage/api-client.ts",
  "src/infra/storage/fs-adapter.ts",
  "src/infra/storage/r2-adapter.ts",
  "src/infra/storage/r2-board-store.ts",
  "src/infra/storage/r2-object.ts",
  "src/infra/storage/review-store.ts",
  "src/ui/board/store.ts",
  "src/usecase/board/board-watch.ts",
];

const tests = ["src/**/*.test.ts", "src/test/**"];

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
      excludeFiles: [...tests, ...pendingClassOrLet],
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
      excludeFiles: [...tests, ...pendingClassOrLet],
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
      excludeFiles: [...tests, ...pendingClassOrLet],
      files: ["src/ui/**"],
      rules: {
        "file-contract/file-contract": layer({
          imports: [
            { from: "react" },
            { from: "storybook/*" },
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
  ],
});
