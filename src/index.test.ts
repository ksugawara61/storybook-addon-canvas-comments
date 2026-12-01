import { describe, expect, it, vi } from "vitest";
import { env, managerEntries, stories, tags, viteFinal } from "./index";

describe("managerEntries", () => {
  it("adds the comments manager and the board page by default", () => {
    expect(managerEntries(["existing.js"])).toEqual([
      "existing.js",
      expect.stringMatching(/manager\.tsx$/),
      expect.stringMatching(/board[/\\]manager\.tsx$/),
    ]);
  });

  it("leaves out the board page with board: false", () => {
    expect(managerEntries([], { board: false })).toEqual([
      expect.stringMatching(/manager\.tsx$/),
    ]);
  });
});

describe("library design systems", () => {
  it("hides the generated stories from the sidebar only when a design system has components", () => {
    expect(tags({ existing: {} }, { designSystems: [{ name: "UI", titlePrefix: "UI/" }] }))
      .toEqual({ existing: {} });
    expect(
      tags({ existing: {} }, { designSystems: [{ components: ["Button"], name: "@acme/ui" }] }),
    ).toEqual({
      "canvas-comments-library": {
        excludeFromDocsStories: true,
        excludeFromSidebar: true,
      },
      existing: {},
    });
  });

  it("leaves stories alone without a library", async () => {
    expect(
      await stories(["../src/**/*.stories.tsx"], {
        designSystems: [{ name: "UI", titlePrefix: "UI/" }],
      }),
    ).toEqual(["../src/**/*.stories.tsx"]);
  });
});

describe("env", () => {
  it("passes frameSize to the manager as a width and height", () => {
    expect(env({ EXISTING: "1" }, { frameSize: "desktop" })).toEqual({
      CANVAS_COMMENTS_FRAME_SIZE: JSON.stringify({ height: 800, width: 1280 }),
      EXISTING: "1",
    });
    expect(env({}, { frameSize: { height: 900, width: 1440 } })).toEqual({
      CANVAS_COMMENTS_FRAME_SIZE: JSON.stringify({ height: 900, width: 1440 }),
    });
  });

  it("leaves frameSize out without the option or with an unknown one", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(env({}, {})).toEqual({});
    expect(warn).not.toHaveBeenCalled();
    expect(env({}, { frameSize: "watch" as never })).toEqual({});
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});

describe("viteFinal", () => {
  it("keeps the project's define and plugins, and adds the API plugin and the API URL", async () => {
    const projectPlugin = { name: "project-plugin" };
    const config = await viteFinal(
      { base: "/sb/", define: { __PROJECT__: "1" }, plugins: [projectPlugin] },
      { apiUrl: "https://example.com/api" },
    );
    expect(config.base).toBe("/sb/");
    expect(config.define).toEqual({
      __CANVAS_COMMENTS_API_URL__: JSON.stringify("https://example.com/api"),
      __PROJECT__: "1",
    });
    expect(config.plugins).toEqual([
      projectPlugin,
      expect.objectContaining({ name: "storybook-addon-canvas-comments-api" }),
    ]);
  });

  it("works on a config without define or plugins", async () => {
    const config = await viteFinal({});
    expect(config.define).toEqual({ __CANVAS_COMMENTS_API_URL__: '""' });
    expect(config.plugins).toEqual([
      expect.objectContaining({ name: "storybook-addon-canvas-comments-api" }),
    ]);
  });
});
