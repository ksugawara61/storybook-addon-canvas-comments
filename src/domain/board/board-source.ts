import type { ReviewState, ReviewStatus } from "../shared/types.ts";
import type { InstructionItem } from "./board-items.ts";
import type { BoardFile } from "./board-schema.ts";

/** Where the board CLIs read and write the board: a local board.json, or a hosted board API. */
export type BoardSource = {
  /** board.json's path, or the hosted board API's URL. */
  location: string;
  readFile(): Promise<BoardFile>;
  readReview(): Promise<ReviewState>;
  writeReview(status: ReviewStatus): Promise<ReviewState>;
  /** Removes applied instructions and returns them. Without `ids`, every instruction is removed. */
  resolve(ids?: ReadonlySet<string>): Promise<InstructionItem[]>;
};
