import { resolveInstructionItems } from "../../domain/board/board-items.ts";
import type { BoardSource } from "../../domain/board/board-source.ts";
import {
  type BoardPaths,
  readBoardFile,
  readBoardReview,
  writeBoardFile,
  writeBoardReview,
} from "./api.ts";

/** The board.json the dev server writes. Writing it rewrites board-instructions.md too. */
export const fsBoardSource = (paths: BoardPaths): BoardSource => ({
  location: paths.board,
  readFile: () => readBoardFile(paths.board),
  readReview: () => readBoardReview(paths.board),
  resolve: async (ids) => {
    const { file, resolved } = resolveInstructionItems(
      await readBoardFile(paths.board),
      ids,
    );
    if (resolved.length > 0) {
      await writeBoardFile(paths, file);
    }
    return resolved;
  },
  writeReview: (status) => writeBoardReview(paths, status),
});
