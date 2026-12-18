// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import type { ElementEdit } from "../../domain/board/board-schema.ts";
import { query, renderStory } from "../../test/dom.ts";
import { applyEdits, attachElementEditor } from "./element-editor.ts";

const createEdit = (overrides?: Partial<ElementEdit>): ElementEdit => ({
  createdAt: "2026-11-15T00:00:00.000Z",
  dx: 12,
  dy: 4,
  frameId: "frame-1",
  id: "edit-1",
  label: 'button "Save"',
  note: "",
  remove: false,
  selector: "#storybook-root > button",
  ...overrides,
});

const button = () => query("#storybook-root > button") as HTMLElement;

describe("applyEdits", () => {
  it("previews a move with a translate", () => {
    renderStory("<button>Save</button>");

    applyEdits(document, [createEdit()], undefined);

    expect(button().style.translate).toBe("12px 4px");
    expect(button().style.opacity).toBe("");
  });

  it("fades an element to remove without moving it, and restores it when unmarked", () => {
    renderStory("<button>Save</button>");

    applyEdits(document, [createEdit({ remove: true })], undefined);
    expect(button().style.translate).toBe("");
    expect(button().style.opacity).toBe("0.3");

    applyEdits(document, [], undefined);
    expect(button().style.opacity).toBe("");
  });
});

// Chakra UI and similar libraries render an open dialog into a portal on body, outside #storybook-root.
const renderStoryWithDialog = () => {
  document.body.innerHTML =
    "<div id='storybook-root'><button>Open</button></div>" +
    "<div><div role='dialog' tabindex='-1'><h2>Settings</h2><input type='checkbox' aria-label='Notify'></div></div>";
};

describe("applyEdits in a portal", () => {
  it("previews an edit on an element in a dialog on body", () => {
    renderStoryWithDialog();

    applyEdits(
      document,
      [createEdit({ selector: "body > div:nth-of-type(2) > div > h2" })],
      undefined,
    );

    expect((query("[role=dialog] > h2") as HTMLElement).style.translate).toBe(
      "12px 4px",
    );
  });
});

describe("attachElementEditor", () => {
  const press = (element: Element) => {
    element.dispatchEvent(
      new MouseEvent("pointerdown", { bubbles: true, button: 0 }),
    );
    element.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
  };

  it.each([
    ["an element in the story", "#storybook-root > button", 'button "Open"'],
    [
      "an element in a dialog on body",
      "[role=dialog] > h2",
      'heading "Settings"',
    ],
    [
      "an interactive element in a dialog on body",
      "[role=dialog] > input",
      'checkbox "Notify"',
    ],
  ])("selects %s", (_, selector, label) => {
    renderStoryWithDialog();
    const onSelect = vi.fn();
    const detach = attachElementEditor(document, {
      currentOffset: () => ({ dx: 0, dy: 0 }),
      onMove: vi.fn(),
      onSelect,
    });

    press(query(selector));
    detach();

    expect(onSelect).toHaveBeenCalledTimes(1);
    const [target] = onSelect.mock.calls[0];
    expect(target.label).toBe(label);
    expect(document.querySelector(target.selector)).toBe(query(selector));
  });

  it("keeps a dialog selector valid after the editor's highlight is removed", () => {
    renderStoryWithDialog();
    const onSelect = vi.fn();
    const detach = attachElementEditor(document, {
      currentOffset: () => ({ dx: 0, dy: 0 }),
      onMove: vi.fn(),
      onSelect,
    });
    // The dialog opens after the editor (and its highlight on body) is attached.
    const late = document.createElement("div");
    late.innerHTML = "<p>Later</p>";
    document.body.append(late);

    press(query("body > div:last-of-type > p"));
    detach();
    applyEdits(document, [], undefined);

    const [target] = onSelect.mock.calls[0];
    expect(document.querySelector(target.selector)?.textContent).toBe("Later");
  });
});
