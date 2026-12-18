import type { ReviewState, ReviewStatus } from "../../domain/shared/types.ts";
import {
  readCommentsFile,
  resolveCommentsFile,
  writeCommentsFile,
} from "./fs-adapter.ts";

/** Reads and writes the `review` field of comments.json. */
export type FsReviewStore = {
  read(): Promise<ReviewState>;
  write(status: ReviewStatus): Promise<ReviewState>;
};

export const createFsReviewStore = (commentsFile?: string): FsReviewStore => {
  const file = resolveCommentsFile(commentsFile);
  return {
    read: async () => (await readCommentsFile(file)).review,
    write: async (status) => {
      const review: ReviewState = {
        status,
        updatedAt: new Date().toISOString(),
      };
      const current = await readCommentsFile(file);
      await writeCommentsFile(file, { ...current, review });
      return review;
    },
  };
};
