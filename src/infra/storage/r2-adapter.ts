import type {
  ReviewState,
  ReviewStatus,
} from "../../domain/shared/types.ts";
import {
  createEmptyCommentsFile,
  parseCommentsFile,
  serializeCommentsFile,
} from "./comments-file.ts";
import { createR2JsonObject, type R2BucketLike } from "./r2-object.ts";
import type { StorageAdapter } from "./types.ts";

export type { R2BucketLike } from "./r2-object.ts";

const COMMENTS_CODEC = {
  empty: createEmptyCommentsFile,
  parse: parseCommentsFile,
  serialize: serializeCommentsFile,
};

/**
 * Stores comments and the review status in one R2 object (`<app>/comments.json`).
 * Writes are conditional on its etag, see `createR2JsonObject`.
 */
export type R2Adapter = StorageAdapter & {
  readReviewState(): Promise<ReviewState>;
  writeReviewState(status: ReviewStatus): Promise<ReviewState>;
};

export const createR2Adapter = (bucket: R2BucketLike, key: string): R2Adapter => {
  const object = createR2JsonObject(bucket, key, COMMENTS_CODEC);

  return {
    list: async () => (await object.read()).comments,
    create: (comment) =>
      object.mutate((file) => ({
        next: { ...file, comments: [comment, ...file.comments] },
        result: comment,
      })),
    updateStatus: (id, status) =>
      object.mutate((file) => {
        const comments = file.comments.map((c) =>
          c.id === id ? { ...c, status } : c,
        );
        const found = comments.find((c) => c.id === id) ?? null;
        return { next: found ? { ...file, comments } : null, result: found };
      }),
    addReply: (id, reply) =>
      object.mutate((file) => {
        const comments = file.comments.map((c) =>
          c.id === id ? { ...c, replies: [...(c.replies ?? []), reply] } : c,
        );
        const found = comments.find((c) => c.id === id) ?? null;
        return { next: found ? { ...file, comments } : null, result: found };
      }),
    remove: (id) =>
      object.mutate((file) => {
        const deleted = file.comments.find((c) => c.id === id) ?? null;
        return {
          next: deleted
            ? { ...file, comments: file.comments.filter((c) => c.id !== id) }
            : null,
          result: deleted,
        };
      }),
    removeResolved: () =>
      object.mutate((file) => {
        const deleted = file.comments.filter((c) => c.status === "resolved");
        return {
          next:
            deleted.length > 0
              ? {
                  ...file,
                  comments: file.comments.filter(
                    (c) => c.status !== "resolved",
                  ),
                }
              : null,
          result: deleted,
        };
      }),
    readReviewState: async () => (await object.read()).review,
    writeReviewState: (status) => {
      const review: ReviewState = {
        status,
        updatedAt: new Date().toISOString(),
      };
      return object.mutate((file) => ({
        next: { ...file, review },
        result: review,
      }));
    },
  };
};
