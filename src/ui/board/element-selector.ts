import { OVERLAY_ATTRIBUTE } from "../../domain/shared/constants.ts";

const IMPLICIT_ROLES: Record<string, string> = {
  a: "link",
  button: "button",
  h1: "heading",
  h2: "heading",
  h3: "heading",
  h4: "heading",
  img: "img",
  input: "textbox",
  li: "listitem",
  select: "combobox",
  textarea: "textbox",
  ul: "list",
};

const INPUT_ROLES: Record<string, string> = {
  checkbox: "checkbox",
  radio: "radio",
  range: "slider",
  search: "searchbox",
};

const implicitRole = (element: Element, tag: string): string =>
  (tag === "input"
    ? INPUT_ROLES[element.getAttribute("type")?.toLowerCase() ?? ""]
    : undefined) ??
  IMPLICIT_ROLES[tag] ??
  tag;

const LABEL_MAX_LENGTH = 40;

// jsdom has no CSS.escape, so ids that are not plain identifiers become attribute selectors.
const idSelector = (id: string): string =>
  /^[A-Za-z][\w-]*$/.test(id)
    ? `#${id}`
    : `[id="${id.replace(/["\\]/g, "\\$&")}"]`;

const truncate = (text: string): string =>
  text.length > LABEL_MAX_LENGTH ? `${text.slice(0, LABEL_MAX_LENGTH)}…` : text;

const segmentOf = (element: Element): string => {
  const tag = element.tagName.toLowerCase();
  const parent = element.parentElement;
  if (!parent) {
    return tag;
  }
  const sameTagSiblings = Array.from(parent.children).filter(
    (child) => child.tagName === element.tagName,
  );
  return sameTagSiblings.length === 1
    ? tag
    : `${tag}:nth-of-type(${sameTagSiblings.indexOf(element) + 1})`;
};

/**
 * Builds a CSS selector from root down to element.
 * Generated class names (CSS-in-JS, React Native Web) can change between builds,
 * so the path uses only ids and tag positions.
 */
export const buildSelector = (element: Element, root: Element): string => {
  const segments: string[] = [];
  let current: Element | null = element;
  while (current && current !== root) {
    if (
      current.id &&
      current.ownerDocument.querySelectorAll(idSelector(current.id)).length ===
        1
    ) {
      return [idSelector(current.id), ...segments].join(" > ");
    }
    segments.unshift(segmentOf(current));
    current = current.parentElement;
  }
  const rootSelector = root.id
    ? idSelector(root.id)
    : root.tagName.toLowerCase();
  return [rootSelector, ...segments].join(" > ");
};

// Storybook's own UI in the preview body (loading and error screens, docs) and the addon's overlays.
const NON_STORY_SELECTOR = `[${OVERLAY_ATTRIBUTE}], .sb-wrapper, #storybook-docs`;

/**
 * The root an element's selector starts from.
 * Dialogs, popovers and menus are usually rendered into a portal on `body`, outside the story root,
 * so their elements start from `body` instead. Elements that are not part of the story get none.
 */
export const findTargetRoot = (
  element: Element,
  storyRoot: Element,
): Element | undefined => {
  if (storyRoot.contains(element)) {
    return storyRoot;
  }
  const body = element.ownerDocument.body;
  return body &&
    element !== body &&
    body.contains(element) &&
    !element.closest(NON_STORY_SELECTOR)
    ? body
    : undefined;
};

// Widget roles only: a container role such as `dialog`, `list` or `group` would make every element inside it
// target the container. `tabindex="-1"` is not interactive either (a dialog sets it to take focus itself).
const WIDGET_ROLES = [
  "button",
  "checkbox",
  "combobox",
  "gridcell",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "searchbox",
  "slider",
  "spinbutton",
  "switch",
  "tab",
  "textbox",
  "treeitem",
];

const INTERACTIVE_SELECTOR = [
  "a",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  ...WIDGET_ROLES.map((role) => `[role="${role}"]`),
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/**
 * Picks the element an instruction targets. Pressing text inside a button should target the button
 * (React Native Web renders a Pressable's Text as a separate element), so an interactive ancestor wins.
 * With `parent`, the target is one level further up.
 */
export const pickTarget = (
  element: Element,
  root: Element,
  options: { parent: boolean },
): Element | undefined => {
  const interactive = element.closest(INTERACTIVE_SELECTOR);
  const base =
    interactive && interactive !== root && root.contains(interactive)
      ? interactive
      : element;
  const picked = options.parent ? base.parentElement : base;
  return picked && picked !== root && root.contains(picked)
    ? picked
    : undefined;
};

/** Describes the element by role and name, so people and agents can tell which one it is. */
export const describeElement = (element: Element): string => {
  const tag = element.tagName.toLowerCase();
  const role = element.getAttribute("role") ?? implicitRole(element, tag);
  const name = (
    element.getAttribute("aria-label") ??
    element.getAttribute("alt") ??
    element.textContent ??
    ""
  )
    .replace(/\s+/g, " ")
    .trim();
  return name ? `${role} "${truncate(name)}"` : role;
};
