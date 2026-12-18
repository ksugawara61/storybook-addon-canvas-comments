import fs from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { STORAGE_RELATIVE_PATH } from "../../domain/shared/constants.ts";
import type { CanvasComment } from "../../domain/shared/types.ts";
import {
  type CommentsFile,
  createEmptyCommentsFile,
  parseCommentsFile,
  serializeCommentsFile,
} from "./comments-file.ts";
import type { StorageAdapter } from "./types.ts";

/** Reads comments.json. A missing or corrupt file reads as empty. */
export const readCommentsFile = async (file: string): Promise<CommentsFile> => {
  try {
    return parseCommentsFile(JSON.parse(await fs.readFile(file, "utf8")));
  } catch {
    return createEmptyCommentsFile();
  }
};

export const writeCommentsFile = async (
  file: string,
  data: CommentsFile,
): Promise<void> => {
  await fs.mkdir(dirname(file), { recursive: true });
  await fs.writeFile(file, serializeCommentsFile(data));
};

export const resolveCommentsFile = (commentsFile?: string): string =>
  commentsFile ?? resolve(process.cwd(), STORAGE_RELATIVE_PATH);

export const createFsAdapter = (commentsFile?: string): StorageAdapter => {
  const file = resolveCommentsFile(commentsFile);

  const list = async (): Promise<CanvasComment[]> =>
    (await readCommentsFile(file)).comments;

  /** Rewrites the comments while keeping the review state stored in the same file. */
  const update = async (
    change: (comments: CanvasComment[]) => CanvasComment[],
  ): Promise<void> => {
    const current = await readCommentsFile(file);
    await writeCommentsFile(file, {
      ...current,
      comments: change(current.comments),
    });
  };

  return {
    list,
    create: async (comment) => {
      await update((comments) => [comment, ...comments]);
      return comment;
    },
    updateStatus: async (id, status) => {
      const comments = await list();
      const updated = comments.map((c) =>
        c.id === id ? { ...c, status } : c,
      );
      const found = updated.find((c) => c.id === id) ?? null;
      if (found) await update(() => updated);
      return found;
    },
    addReply: async (id, reply) => {
      const comments = await list();
      const updated = comments.map((c) =>
        c.id === id ? { ...c, replies: [...(c.replies ?? []), reply] } : c,
      );
      const found = updated.find((c) => c.id === id) ?? null;
      if (found) await update(() => updated);
      return found;
    },
    remove: async (id) => {
      const comments = await list();
      const deleted = comments.find((c) => c.id === id) ?? null;
      if (deleted) await update(() => comments.filter((c) => c.id !== id));
      return deleted;
    },
    removeResolved: async () => {
      const comments = await list();
      const deleted = comments.filter((c) => c.status === "resolved");
      if (deleted.length > 0) {
        await update(() => comments.filter((c) => c.status !== "resolved"));
      }
      return deleted;
    },
  };
};
