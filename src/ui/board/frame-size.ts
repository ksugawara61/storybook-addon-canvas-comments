import { type FrameSize, parseFrameSize } from "../../domain/board/frame-size.ts";

const readFrameSize = (): FrameSize => {
  // The manager build replaces process.env.* with the preset's env values
  // (FRAME_SIZE_ENV_KEY in src/index.ts), so the name must be written out.
  try {
    return parseFrameSize(process.env.CANVAS_COMMENTS_FRAME_SIZE);
  } catch {
    // process is not defined
    return parseFrameSize(undefined);
  }
};

/** Size of the frames added to the board, from the preset option `frameSize`. */
export const NEW_FRAME_SIZE = readFrameSize();
