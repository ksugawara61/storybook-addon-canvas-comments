import { describe, expect, it } from "vitest";
import {
  DEFAULT_FRAME_SIZE,
  normalizeFrameSize,
  parseFrameSize,
} from "./frame-size.ts";

describe("normalizeFrameSize", () => {
  it("resolves a preset name", () => {
    expect(normalizeFrameSize("mobile")).toEqual({ height: 844, width: 390 });
    expect(normalizeFrameSize("tablet")).toEqual({ height: 1024, width: 768 });
    expect(normalizeFrameSize("desktop")).toEqual({ height: 800, width: 1280 });
  });

  it("rounds a custom size and keeps it at least as large as a frame can be resized to", () => {
    expect(normalizeFrameSize({ height: 899.6, width: 1440 })).toEqual({
      height: 900,
      width: 1440,
    });
    expect(normalizeFrameSize({ height: 10, width: 10 })).toEqual({
      height: 120,
      width: 200,
    });
  });

  it("returns undefined for anything else", () => {
    expect(normalizeFrameSize(undefined)).toBeUndefined();
    expect(normalizeFrameSize("watch")).toBeUndefined();
    expect(normalizeFrameSize("toString")).toBeUndefined();
    expect(normalizeFrameSize({ width: 1280 })).toBeUndefined();
    expect(normalizeFrameSize({ height: 800, width: -1 })).toBeUndefined();
    expect(normalizeFrameSize({ height: 800, width: "1280" })).toBeUndefined();
  });
});

describe("parseFrameSize", () => {
  it("reads the size the preset passed to the manager", () => {
    expect(parseFrameSize(JSON.stringify({ height: 800, width: 1280 }))).toEqual({
      height: 800,
      width: 1280,
    });
  });

  it("falls back to the default size", () => {
    expect(parseFrameSize(undefined)).toEqual(DEFAULT_FRAME_SIZE);
    expect(parseFrameSize("not json")).toEqual(DEFAULT_FRAME_SIZE);
    expect(parseFrameSize("{}")).toEqual(DEFAULT_FRAME_SIZE);
  });
});
