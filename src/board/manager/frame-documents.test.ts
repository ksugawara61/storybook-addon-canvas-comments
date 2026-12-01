// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { query } from "../../test/dom.ts";
import { findDropAnchor } from "./frame-documents.ts";

// jsdom does no layout, so stub the hit test with the element the point should hit.
const hit = (element: Element | null) => {
  document.elementFromPoint = () => element;
};

describe("findDropAnchor", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("describes the element in the story under the point", () => {
    document.body.innerHTML =
      "<div id='storybook-root'><button>Save</button></div>";
    hit(query("button"));

    expect(findDropAnchor(document, { x: 0, y: 0 })).toEqual({
      label: 'button "Save"',
      selector: "#storybook-root > button",
    });
  });

  it("describes the element in a dialog rendered into a portal on body", () => {
    // An open Chakra UI dialog sets `pointer-events: none` on body and renders into a portal on it.
    document.body.innerHTML =
      "<div id='storybook-root'><button>Open</button></div>" +
      "<div><div role='dialog' tabindex='-1'><h2>Settings</h2></div></div>";
    hit(query("[role=dialog] > h2"));

    const anchor = findDropAnchor(document, { x: 0, y: 0 });

    expect(anchor?.label).toBe('heading "Settings"');
    expect(document.querySelector(anchor?.selector ?? "")).toBe(
      query("[role=dialog] > h2"),
    );
  });

  it.each([
    ["nothing", () => null],
    ["body", () => document.body],
    ["the addon's overlay", () => query("[data-canvas-comments-overlay]")],
  ])("returns nothing when the point hits %s", (_, element) => {
    document.body.innerHTML =
      "<div id='storybook-root'></div><div data-canvas-comments-overlay='true'></div>";
    hit(element());

    expect(findDropAnchor(document, { x: 0, y: 0 })).toBeUndefined();
  });
});
