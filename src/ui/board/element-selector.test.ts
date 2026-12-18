// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  buildSelector,
  describeElement,
  findTargetRoot,
  pickTarget,
} from "./element-selector.ts";

const render = (html: string): HTMLElement => {
  document.body.innerHTML = `<div id="storybook-root">${html}</div>`;
  const root = document.getElementById("storybook-root");
  if (!root) {
    throw new Error("root not rendered");
  }
  return root;
};

describe("buildSelector", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it.each([
    [
      "an element with same-tag siblings",
      "<div><p>a</p><p>b</p><p class='target'>c</p></div>",
    ],
    [
      "a deeply nested element",
      "<div><div><span><b class='target'>x</b></span></div></div>",
    ],
    [
      "an element under an ancestor with an id",
      "<section id='card'><div></div><div><i class='target'></i></div></section>",
    ],
  ])("returns a selector that uniquely matches %s", (_, html) => {
    const root = render(html);
    const target = root.querySelector(".target");
    if (!target) {
      throw new Error("target not rendered");
    }

    expect(document.querySelector(buildSelector(target, root))).toBe(target);
  });
});

describe("describeElement", () => {
  it.each([
    [
      "prefers aria-label",
      "<button aria-label='Save draft'>💾</button>",
      'button "Save draft"',
    ],
    ["uses an explicit role", "<div role='tab'>Overview</div>", 'tab "Overview"'],
    [
      "collapses whitespace in the text content",
      "<a>\n  Read\n  more </a>",
      'link "Read more"',
    ],
    ["returns only the role without a name", "<ul></ul>", "list"],
    [
      "uses the role of the input type",
      "<input type='checkbox' aria-label='Notify'>",
      'checkbox "Notify"',
    ],
    [
      "truncates long text",
      `<p>${"a".repeat(50)}</p>`,
      `p "${"a".repeat(40)}…"`,
    ],
  ])("%s", (_, html, expected) => {
    const root = render(html);
    const element = root.firstElementChild;
    if (!element) {
      throw new Error("element not rendered");
    }

    expect(describeElement(element)).toBe(expected);
  });
});

describe("pickTarget", () => {
  const find = (root: HTMLElement, selector: string): Element => {
    const element = root.querySelector(selector);
    if (!element) {
      throw new Error(`${selector} not rendered`);
    }
    return element;
  };

  it.each([
    {
      expected: "[role=button]",
      html: "<div role='button'><div><span class='hit'>Add</span></div></div>",
      name: "picks the interactive ancestor",
      parent: false,
    },
    {
      expected: ".hit",
      html: "<div><div><span class='hit'>Heading</span></div></div>",
      name: "picks the pressed element without an interactive ancestor",
      parent: false,
    },
    {
      expected: ".row",
      html: "<div class='row'><div tabindex='0'><span class='hit'>x</span></div></div>",
      name: "picks the parent with the parent option",
      parent: true,
    },
  ])("$name", ({ expected, html, parent }) => {
    const root = render(html);

    expect(pickTarget(find(root, ".hit"), root, { parent })).toBe(
      find(root, expected),
    );
  });

  it.each([
    ["a container role", "<div role='dialog'><h2 class='hit'>Settings</h2></div>"],
    [
      "a tabindex of -1",
      "<div tabindex='-1'><h2 class='hit'>Settings</h2></div>",
    ],
  ])("does not climb to an ancestor with %s", (_, html) => {
    const root = render(html);

    expect(pickTarget(find(root, ".hit"), root, { parent: false })).toBe(
      find(root, ".hit"),
    );
  });

  it("never picks the story root itself", () => {
    const root = render("<span class='hit'>x</span>");

    expect(
      pickTarget(find(root, ".hit"), root, { parent: true }),
    ).toBeUndefined();
  });
});

describe("findTargetRoot", () => {
  const renderWithPortal = (portal: string): HTMLElement => {
    document.body.innerHTML = `<div class="sb-wrapper"><p class="loading">Loading</p></div><div id="storybook-root"><button class="in-story">Open</button></div>${portal}`;
    const root = document.getElementById("storybook-root");
    if (!root) {
      throw new Error("root not rendered");
    }
    return root;
  };
  const find = (selector: string): Element => {
    const element = document.querySelector(selector);
    if (!element) {
      throw new Error(`${selector} not rendered`);
    }
    return element;
  };

  it("returns the story root for an element in the story", () => {
    const root = renderWithPortal("");

    expect(findTargetRoot(find(".in-story"), root)).toBe(root);
  });

  it("returns body for an element in a portal on body, such as an open dialog", () => {
    const root = renderWithPortal(
      "<div><div role='dialog'><h2 class='title'>Settings</h2></div></div>",
    );

    expect(findTargetRoot(find(".title"), root)).toBe(document.body);
  });

  it.each([
    ["Storybook's own UI", ".loading"],
    ["the addon's overlay", ".pin"],
    ["body itself", "body"],
  ])("returns nothing for %s", (_, selector) => {
    const root = renderWithPortal(
      "<div data-canvas-comments-overlay='true'><span class='pin'>1</span></div>",
    );

    expect(findTargetRoot(find(selector), root)).toBeUndefined();
  });

  it("builds a selector from body that finds the element in the portal", () => {
    const root = renderWithPortal(
      "<div><div role='dialog'><input type='checkbox' class='check'></div></div>",
    );
    const element = find(".check");
    const scope = findTargetRoot(element, root);
    if (!scope) {
      throw new Error("no root");
    }
    const target = pickTarget(element, scope, { parent: false });

    expect(target).toBe(element);
    expect(document.querySelector(buildSelector(element, scope))).toBe(element);
  });
});
