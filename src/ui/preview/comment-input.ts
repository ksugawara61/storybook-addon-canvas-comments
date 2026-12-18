import { OVERLAY_ATTRIBUTE } from "../../domain/shared/constants.ts";

const INPUT_ROOT_ID = "storybook-addon-canvas-comments-input";

const DRAFT_PIN_ID = "storybook-addon-canvas-comments-draft-pin";

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

/** Keeps overlay boxes this far from the viewport edges. */
export const VIEWPORT_MARGIN = 8;

export const storyRoot = () =>
  document.getElementById("storybook-root") ?? document.body;

const removeCommentInputRoot = () => {
  document.getElementById(INPUT_ROOT_ID)?.remove();
};

export const showDraftPin = (x: number, y: number) => {
  document.getElementById(DRAFT_PIN_ID)?.remove();

  const ARM = 8;
  const GAP = 5;
  const SIZE = (GAP + ARM) * 2 + 2;

  const root = document.createElement("div");
  root.id = DRAFT_PIN_ID;
  root.setAttribute(OVERLAY_ATTRIBUTE, "true");
  Object.assign(root.style, {
    height: `${SIZE}px`,
    left: `${x}px`,
    pointerEvents: "none",
    position: "fixed",
    top: `${y}px`,
    transform: "translate(-50%, -50%)",
    width: `${SIZE}px`,
    zIndex: "2147483647",
  });

  const circle = document.createElement("div");
  circle.setAttribute(OVERLAY_ATTRIBUTE, "true");
  Object.assign(circle.style, {
    background: "rgba(255, 255, 255, 0.9)",
    borderRadius: "999px",
    boxShadow: "0 0 0 1.5px rgba(0,0,0,0.4)",
    height: "8px",
    left: "50%",
    position: "absolute",
    top: "50%",
    transform: "translate(-50%, -50%)",
    width: "8px",
  });

  const half = SIZE / 2;
  for (const [x2, y2, w, h] of [
    [half - 1, half - GAP - ARM, 2, ARM],
    [half - 1, half + GAP, 2, ARM],
    [half - GAP - ARM, half - 1, ARM, 2],
    [half + GAP, half - 1, ARM, 2],
  ] as const) {
    const arm = document.createElement("div");
    arm.setAttribute(OVERLAY_ATTRIBUTE, "true");
    Object.assign(arm.style, {
      background: "rgba(255, 255, 255, 0.9)",
      boxShadow: "0 0 0 0.5px rgba(0,0,0,0.4)",
      height: `${h}px`,
      left: `${x2}px`,
      position: "absolute",
      top: `${y2}px`,
      width: `${w}px`,
    });
    root.append(arm);
  }

  root.append(circle);
  document.body.append(root);
};

export const removeDraftPin = () => {
  document.getElementById(DRAFT_PIN_ID)?.remove();
};

const onCommentInput = (
  textarea: HTMLTextAreaElement,
  saveButton: HTMLButtonElement,
) => {
  const hasText = textarea.value.trim().length > 0;
  saveButton.disabled = !hasText;
  saveButton.style.opacity = hasText ? "1" : "0.4";
  saveButton.style.cursor = hasText ? "pointer" : "default";
};

const onCommentKeydown = (
  e: KeyboardEvent,
  getValue: () => string,
  finish: (value: string | null) => void,
) => {
  if (e.key === "Escape") {
    e.preventDefault();
    finish(null);
    return;
  }

  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    const trimmed = getValue().trim();
    if (trimmed) finish(trimmed);
  }
};

export const promptCommentNote = (point: {
  x: number;
  y: number;
}): Promise<string | null> => {
  removeCommentInputRoot();

  return new Promise((resolve) => {
    const POPOVER_WIDTH = 280;
    const POPOVER_HEIGHT = 140;
    const OFFSET = 12;

    const left =
      point.x + OFFSET + POPOVER_WIDTH > window.innerWidth
        ? point.x - OFFSET - POPOVER_WIDTH
        : point.x + OFFSET;
    const top =
      point.y + OFFSET + POPOVER_HEIGHT > window.innerHeight
        ? point.y - OFFSET - POPOVER_HEIGHT
        : point.y + OFFSET;

    const root = document.createElement("div");
    root.id = INPUT_ROOT_ID;
    root.setAttribute(OVERLAY_ATTRIBUTE, "true");
    Object.assign(root.style, {
      background: "#111827",
      border: "1px solid rgba(255, 255, 255, 0.18)",
      borderRadius: "8px",
      boxShadow: "0 12px 32px rgba(0, 0, 0, 0.4)",
      display: "flex",
      flexDirection: "column",
      font: "12px/1.5 system-ui, sans-serif",
      gap: "8px",
      left: `${Math.max(8, left)}px`,
      padding: "10px",
      pointerEvents: "auto",
      position: "fixed",
      top: `${Math.max(8, top)}px`,
      width: `${POPOVER_WIDTH}px`,
      zIndex: "2147483647",
    });

    const textarea = document.createElement("textarea");
    textarea.setAttribute(OVERLAY_ATTRIBUTE, "true");
    textarea.placeholder = "Enter UI feedback…";
    textarea.rows = 4;
    Object.assign(textarea.style, {
      background: "rgba(255, 255, 255, 0.08)",
      border: "1px solid rgba(255, 255, 255, 0.2)",
      borderRadius: "4px",
      boxSizing: "border-box",
      color: "#ffffff",
      font: "inherit",
      outline: "none",
      padding: "6px 8px",
      resize: "vertical",
      width: "100%",
    });

    const actions = document.createElement("div");
    actions.setAttribute(OVERLAY_ATTRIBUTE, "true");
    Object.assign(actions.style, {
      display: "flex",
      gap: "6px",
      justifyContent: "flex-end",
    });

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";
    cancelButton.setAttribute(OVERLAY_ATTRIBUTE, "true");
    Object.assign(cancelButton.style, {
      background: "transparent",
      border: "1px solid rgba(255, 255, 255, 0.3)",
      borderRadius: "4px",
      color: "#ffffff",
      cursor: "pointer",
      font: "inherit",
      padding: "4px 10px",
    });

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.textContent = "Save";
    saveButton.disabled = true;
    saveButton.setAttribute(OVERLAY_ATTRIBUTE, "true");
    Object.assign(saveButton.style, {
      background: "#f59e0b",
      border: "none",
      borderRadius: "4px",
      color: "#111827",
      cursor: "pointer",
      font: "inherit",
      fontWeight: "600",
      opacity: "0.4",
      padding: "4px 10px",
    });

    const finish = (value: string | null) => {
      removeCommentInputRoot();
      resolve(value);
    };

    textarea.addEventListener("input", () =>
      onCommentInput(textarea, saveButton),
    );
    textarea.addEventListener("keydown", (e) =>
      onCommentKeydown(e, () => textarea.value, finish),
    );
    saveButton.addEventListener("click", () => {
      const trimmed = textarea.value.trim();
      if (trimmed) finish(trimmed);
    });

    cancelButton.addEventListener("click", () => {
      finish(null);
    });

    actions.append(cancelButton, saveButton);
    root.append(textarea, actions);
    document.body.append(root);

    textarea.focus();
  });
};
