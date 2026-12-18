export type FrameSize = { height: number; width: number };

/** The sizes the side panel offers, and the names the `frameSize` preset option takes. */
export const FRAME_SIZE_PRESETS = {
  desktop: { height: 800, label: "Desktop", width: 1280 },
  mobile: { height: 844, label: "Mobile", width: 390 },
  tablet: { height: 1024, label: "Tablet", width: 768 },
} as const;

export type FrameSizePreset = keyof typeof FRAME_SIZE_PRESETS;

/**
 * Size of the frames added to the board. Set with the preset option `frameSize`:
 * a preset name, or a width and height in px.
 */
export type FrameSizeOption = FrameSizePreset | { height: number; width: number };

/** The size of a new frame without the `frameSize` option. */
export const DEFAULT_FRAME_SIZE: FrameSize = { height: 720, width: 390 };

// The smallest size a frame can be resized to on the board.
export const MIN_FRAME_SIZE: FrameSize = { height: 120, width: 200 };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isPreset = (value: unknown): value is FrameSizePreset =>
  typeof value === "string" && Object.hasOwn(FRAME_SIZE_PRESETS, value);

const toLength = (value: unknown, min: number): number | undefined =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.max(min, Math.round(value))
    : undefined;

/** The size the `frameSize` option names, or undefined when it names none. */
export const normalizeFrameSize = (raw: unknown): FrameSize | undefined => {
  if (isPreset(raw)) {
    const { height, width } = FRAME_SIZE_PRESETS[raw];
    return { height, width };
  }
  if (!isRecord(raw)) {
    return undefined;
  }
  const width = toLength(raw.width, MIN_FRAME_SIZE.width);
  const height = toLength(raw.height, MIN_FRAME_SIZE.height);
  return width !== undefined && height !== undefined
    ? { height, width }
    : undefined;
};

/** Reads the frame size the preset passed to the manager as a JSON string. */
export const parseFrameSize = (json: string | undefined): FrameSize => {
  if (!json) {
    return DEFAULT_FRAME_SIZE;
  }
  try {
    return normalizeFrameSize(JSON.parse(json)) ?? DEFAULT_FRAME_SIZE;
  } catch {
    return DEFAULT_FRAME_SIZE;
  }
};
