import {
  type BoardFile,
  createEmptyBoardFile,
  parseBoardFile,
  serializeBoardFile,
} from "../../domain/board/board-schema.ts";
import {
  type InstructionItem,
  resolveInstructionItems,
} from "../../domain/board/board-items.ts";
import { parseReviewState } from "../../domain/comment/review-schema.ts";
import type { ReviewState, ReviewStatus } from "../../domain/shared/types.ts";
import { createR2JsonObject, type R2BucketLike } from "./r2-object.ts";

type StoredBoard = { file: BoardFile; review: ReviewState };

const BOARD_CODEC = {
  empty: (): StoredBoard => ({
    file: createEmptyBoardFile(),
    review: parseReviewState(undefined),
  }),
  parse: (raw: unknown): StoredBoard => ({
    file: parseBoardFile(raw),
    review: parseReviewState(
      typeof raw === "object" && raw !== null && "review" in raw
        ? raw.review
        : undefined,
    ),
  }),
  serialize: ({ file, review }: StoredBoard): string =>
    serializeBoardFile(file, review),
};

/**
 * Stores the boards and their review status in one R2 object (`<app>/board.json`),
 * in the same format as the dev server's `board.json`.
 * Writes are conditional on its etag, see `createR2JsonObject`.
 */
export type R2BoardStore = {
  readFile(): Promise<BoardFile>;
  /** Replaces the boards and keeps the review status, since the board page does not send it. */
  writeFile(file: BoardFile): Promise<BoardFile>;
  readReview(): Promise<ReviewState>;
  writeReview(status: ReviewStatus): Promise<ReviewState>;
  /**
   * Removes applied instructions in one conditional write, so edits the board page
   * saved meanwhile are kept. Without `ids`, every instruction is removed.
   */
  resolve(ids?: ReadonlySet<string>): Promise<InstructionItem[]>;
};

export const createR2BoardStore = (
  bucket: R2BucketLike,
  key: string,
): R2BoardStore => {
  const object = createR2JsonObject(bucket, key, BOARD_CODEC);

  return {
    readFile: async () => (await object.read()).file,
    writeFile: (file) =>
      object.mutate((stored) => ({
        next: { ...stored, file },
        result: file,
      })),
    readReview: async () => (await object.read()).review,
    writeReview: (status) => {
      const review: ReviewState = {
        status,
        updatedAt: new Date().toISOString(),
      };
      return object.mutate((stored) => ({
        next: { ...stored, review },
        result: review,
      }));
    },
    resolve: (ids) =>
      object.mutate((stored) => {
        const { file, resolved } = resolveInstructionItems(stored.file, ids);
        return {
          next: resolved.length > 0 ? { ...stored, file } : null,
          result: resolved,
        };
      }),
  };
};
