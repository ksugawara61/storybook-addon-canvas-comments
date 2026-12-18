import { fileURLToPath } from "node:url";
import type { Plugin, UserConfig } from "vite";
import { DESIGN_SYSTEMS_ENV_KEY, FRAME_SIZE_ENV_KEY } from "./domain/board/constants.ts";
import { type DesignSystemOption, LIBRARY_TAG, normalizeDesignSystems } from "./domain/board/design-system.ts";
import { type FrameSizeOption, normalizeFrameSize } from "./domain/board/frame-size.ts";
import { BASE_API_PATH } from "./domain/shared/constants.ts";
import { createBoardPaths } from "./infra/board/api.ts";
import { isLibraryOption, libraryStoriesEntries } from "./infra/board/library.ts";
import { handleRequest, json } from "./infra/comments/api.ts";
import { createFsAdapter } from "./infra/storage/fs-adapter.ts";
import { createFsReviewStore } from "./infra/storage/review-store.ts";
import type { StorageAdapter } from "./infra/storage/types.ts";
import { canvasCommentsPlugin as createCanvasCommentsPlugin } from "./infra/vite/vite-plugin.ts";

// From source (src/index.ts) the sibling entries are .tsx / .ts files.
// From the build (dist/index.js) tsup has emitted them as .js files.
const isSource = import.meta.url.endsWith(".ts");
const managerEntry = fileURLToPath(
  new URL(isSource ? "./manager.tsx" : "./manager.js", import.meta.url),
);
const previewEntry = fileURLToPath(
  new URL(isSource ? "./preview.ts" : "./preview.js", import.meta.url),
);
const boardManagerEntry = fileURLToPath(
  new URL(
    isSource ? "./board-manager.tsx" : "./board-manager.js",
    import.meta.url,
  ),
);

/** Options passed to the preset with `addons: [{ name, options }]`. */
export type CanvasCommentsPresetOptions = {
  /** Hosted comments API (see "Hosted mode" in the README). */
  apiUrl?: string;
  /** Set to `false` to leave out the board page and its "Add to board" toolbar button. */
  board?: boolean;
  /**
   * Design systems whose components can be dragged from the board's component library onto frames.
   * See "Design system components" in the README.
   */
  designSystems?: DesignSystemOption[];
  /**
   * Size of the frames added to the board: `"mobile"` (390×844), `"tablet"` (768×1024),
   * `"desktop"` (1280×800), or `{ width, height }` in px. Defaults to 390×720.
   */
  frameSize?: FrameSizeOption;
};

export type { DesignSystemOption, FrameSizeOption };

export const managerEntries = (
  entries: string[] = [],
  options: CanvasCommentsPresetOptions = {},
) => [
  ...entries,
  managerEntry,
  ...(options.board === false ? [] : [boardManagerEntry]),
];

export const previewAnnotations = (entries: string[] = []) => [
  ...entries,
  previewEntry,
];

type StoriesEntry = string | { directory: string; files?: string; titlePrefix?: string };

// Storybook applies `stories` several times while it starts, so the stories are written once per option set.
const libraryEntriesCache = new Map<
  string,
  Promise<{ directory: string; files: string }[]>
>();

/** Adds the stories the preset writes for design systems without stories (`components`). */
export const stories = async (
  entries: StoriesEntry[] = [],
  options: CanvasCommentsPresetOptions = {},
): Promise<StoriesEntry[]> => {
  const libraries = (options.designSystems ?? []).filter(isLibraryOption);
  if (libraries.length === 0) {
    return entries;
  }
  const workingDir = process.cwd();
  const key = JSON.stringify([workingDir, libraries]);
  const cached =
    libraryEntriesCache.get(key) ?? libraryStoriesEntries(libraries, workingDir);
  libraryEntriesCache.set(key, cached);
  return [...entries, ...(await cached)];
};

/** Hides the stories written for design systems without stories from the sidebar. */
export const tags = (
  existing: Record<string, unknown> = {},
  options: CanvasCommentsPresetOptions = {},
): Record<string, unknown> =>
  (options.designSystems ?? []).some(isLibraryOption)
    ? {
        ...existing,
        [LIBRARY_TAG]: { excludeFromDocsStories: true, excludeFromSidebar: true },
      }
    : existing;

export const env = (
  existing: Record<string, string> = {},
  options: CanvasCommentsPresetOptions = {},
): Record<string, string> => {
  const designSystems = normalizeDesignSystems(options.designSystems);
  const frameSize = normalizeFrameSize(options.frameSize);
  if (options.frameSize !== undefined && !frameSize) {
    console.warn(
      `[canvas-comments] Ignoring frameSize ${JSON.stringify(options.frameSize)}: use "mobile", "tablet", "desktop" or { width, height }.`,
    );
  }
  return {
    ...existing,
    ...(options.apiUrl ? { CANVAS_COMMENTS_API_URL: options.apiUrl } : {}),
    // The manager build replaces process.env.* with these values, so pass the list as JSON.
    ...(designSystems.length > 0
      ? { [DESIGN_SYSTEMS_ENV_KEY]: JSON.stringify(designSystems) }
      : {}),
    ...(frameSize ? { [FRAME_SIZE_ENV_KEY]: JSON.stringify(frameSize) } : {}),
  };
};

const canvasCommentsApi = (): Plugin => {
  const adapter: StorageAdapter = createFsAdapter();
  const reviewStore = createFsReviewStore();
  const boardPaths = createBoardPaths();

  return {
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = new URL(req.url ?? "", "http://localhost").pathname;

        if (!pathname.startsWith(BASE_API_PATH)) {
          next();
          return;
        }

        void (async () => {
          try {
            await handleRequest(
              req,
              res,
              pathname,
              adapter,
              reviewStore,
              boardPaths,
            );
          } catch (error: unknown) {
            const message =
              error instanceof Error ? error.message : "Unknown server error";
            json(res, 500, { error: message });
          }
        })();
      });
    },
    name: "storybook-addon-canvas-comments-api",
  };
};

// Merged by hand rather than with Vite's mergeConfig, so the preset never imports "vite"
// at runtime. In the temporary mode the addon runs from the npx / pnpm dlx cache, where
// the peer dependencies are not installed (see peerDependenciesMeta in package.json).
export const viteFinal = async (
  config: UserConfig,
  options: CanvasCommentsPresetOptions = {},
): Promise<UserConfig> => ({
  ...config,
  define: {
    ...config.define,
    __CANVAS_COMMENTS_API_URL__: JSON.stringify(options.apiUrl ?? ""),
  },
  plugins: [...(config.plugins ?? []), canvasCommentsApi()],
});

export type { BoardFile } from "./domain/board/board-schema.ts";
export type { CanvasCommentsPluginOptions } from "./infra/vite/vite-plugin.ts";
/** The Vite plugin from infra/vite/vite-plugin.ts, re-exported as a value so the entry declares its own exports. */
export const canvasCommentsPlugin = createCanvasCommentsPlugin;
