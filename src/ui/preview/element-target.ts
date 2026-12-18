

const escapeCss = (value: string) => {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }

  return value.replace(/[^a-zA-Z0-9_-]/g, "\\$&");
};

export const optionalAttribute = (el: HTMLElement, name: string) =>
  el.getAttribute(name) ?? undefined;

const segmentFor = (el: HTMLElement) => {
  const tag = el.tagName.toLowerCase();
  const classPart = Array.from(el.classList)
    .filter((className) => !className.includes(":"))
    .slice(0, 2)
    .map((className) => `.${escapeCss(className)}`)
    .join("");
  const parent = el.parentElement;

  if (!parent) {
    return `${tag}${classPart}`;
  }

  const sameTagSiblings = Array.from(parent.children).filter(
    (child) => child.tagName === el.tagName,
  );

  if (sameTagSiblings.length <= 1 && classPart) {
    return `${tag}${classPart}`;
  }

  const position = sameTagSiblings.indexOf(el) + 1;
  return `${tag}${classPart}:nth-of-type(${position})`;
};

const pathSelectorFor = (el: HTMLElement) => {
  const segments: string[] = [];
  let current: HTMLElement | null = el;

  while (
    current &&
    current !== document.body &&
    current !== document.documentElement &&
    segments.length < 5
  ) {
    segments.unshift(segmentFor(current));
    current = current.parentElement;
  }

  return segments.join(" > ") || el.tagName.toLowerCase();
};

// The selector priority (data-ai-source → data-testid → id → path) is intentionally
// fixed — customizing it via addon preset options is not supported yet and may be
// added in a future version based on user feedback.
export const selectorFor = (el: HTMLElement) => {
  const aiSource = el.getAttribute("data-ai-source");
  if (aiSource) return `[data-ai-source="${escapeCss(aiSource)}"]`;

  const testId = el.getAttribute("data-testid");
  if (testId) return `[data-testid="${escapeCss(testId)}"]`;

  const id = el.id;
  if (id) return `#${escapeCss(id)}`;

  return pathSelectorFor(el);
};

export const findCommentTarget = (target: HTMLElement) =>
  target.closest<HTMLElement>("[data-ai-source]") ??
  target.closest<HTMLElement>("[data-testid]") ??
  target.closest<HTMLElement>("[id]") ??
  target;

export const resolveElement = (target: EventTarget | null): HTMLElement | null => {
  if (target instanceof HTMLElement) {
    return target;
  }

  if (target instanceof Node) {
    return target.parentElement;
  }

  return null;
};
