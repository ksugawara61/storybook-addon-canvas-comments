import { OVERLAY_ATTRIBUTE } from "../../domain/shared/constants.ts";
import type { CanvasComment } from "../../domain/shared/types.ts";
import { clamp, storyRoot, VIEWPORT_MARGIN } from "./comment-input.ts";
import { resolveCommentPoint } from "./comment-point.ts";
import { resolveComment } from "./comments-api.ts";
import { createPinReplyBadge, createPinReplyList, pinLabel, tooltipShift } from "./pin-tooltip.ts";

const OVERLAY_ROOT_ID = "storybook-addon-canvas-comments-overlay";

const positionCommentPin = (
  wrapper: HTMLElement,
  tooltip: HTMLElement,
  comment: CanvasComment,
) => {
  const point = resolveCommentPoint(comment, storyRoot(), {
    height: window.innerHeight,
    width: window.innerWidth,
  });
  const x = clamp(
    point.x,
    VIEWPORT_MARGIN,
    window.innerWidth - VIEWPORT_MARGIN,
  );
  const y = clamp(
    point.y,
    VIEWPORT_MARGIN,
    window.innerHeight - VIEWPORT_MARGIN,
  );
  const placeTooltipLeft = x > window.innerWidth - 320;
  // The tooltip is centered on the pin; shift it vertically when a long reply
  // thread would otherwise cross the top or bottom edge of the viewport.
  const shift = tooltipShift({
    height: tooltip.offsetHeight,
    margin: VIEWPORT_MARGIN,
    pinY: y,
    viewportHeight: window.innerHeight,
  });

  Object.assign(wrapper.style, { left: `${x}px`, top: `${y}px` });
  Object.assign(tooltip.style, {
    left: placeTooltipLeft ? "auto" : "24px",
    maxHeight: `${window.innerHeight - VIEWPORT_MARGIN * 2}px`,
    right: placeTooltipLeft ? "24px" : "auto",
    transform: `translateY(${shift}px)`,
  });
};

const createCommentPin = (comment: CanvasComment) => {
  const wrapper = document.createElement("div");
  wrapper.setAttribute(OVERLAY_ATTRIBUTE, "true");
  Object.assign(wrapper.style, {
    pointerEvents: "auto",
    position: "absolute",
    transform: "translate(-50%, -50%)",
  });

  const pin = document.createElement("button");
  pin.type = "button";
  pin.setAttribute(OVERLAY_ATTRIBUTE, "true");
  pin.setAttribute("aria-label", pinLabel(comment.note, comment.replies));
  Object.assign(pin.style, {
    background: "#f59e0b",
    border: "2px solid #ffffff",
    borderRadius: "999px",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.28)",
    cursor: "default",
    display: "block",
    height: "18px",
    padding: "0",
    width: "18px",
  });

  const tooltip = document.createElement("div");
  tooltip.setAttribute(OVERLAY_ATTRIBUTE, "true");
  Object.assign(tooltip.style, {
    background: "#111827",
    border: "1px solid rgba(255, 255, 255, 0.18)",
    borderRadius: "6px",
    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.32)",
    // maxHeight (set while positioning) then bounds the whole box.
    boxSizing: "border-box",
    color: "#ffffff",
    display: "flex",
    flexDirection: "column",
    font: "12px/1.45 system-ui, sans-serif",
    maxWidth: "280px",
    minWidth: "120px",
    opacity: "0",
    overflowY: "auto",
    padding: "8px 10px",
    pointerEvents: "auto",
    position: "absolute",
    top: "50%",
    transition: "opacity 120ms ease, visibility 120ms ease",
    visibility: "hidden",
    // Absolute inside the 18px pin wrapper, so it would otherwise shrink to
    // minWidth; grow to the content up to maxWidth instead.
    width: "max-content",
  });

  const noteText = document.createElement("div");
  noteText.textContent = comment.note;
  Object.assign(noteText.style, {
    flexShrink: "0",
    marginBottom: "8px",
    whiteSpace: "pre-wrap",
  });
  const replyList = createPinReplyList(comment.replies);

  const tooltipActions = document.createElement("div");
  tooltipActions.setAttribute(OVERLAY_ATTRIBUTE, "true");
  Object.assign(tooltipActions.style, {
    borderTop: "1px solid rgba(255, 255, 255, 0.12)",
    display: "flex",
    flexShrink: "0",
    justifyContent: "flex-end",
    paddingTop: "6px",
  });

  const resolveButton = document.createElement("button");
  resolveButton.type = "button";
  resolveButton.textContent = "Resolve";
  resolveButton.setAttribute(OVERLAY_ATTRIBUTE, "true");
  Object.assign(resolveButton.style, {
    background: "#10b981",
    border: "none",
    borderRadius: "4px",
    color: "#ffffff",
    cursor: "pointer",
    font: "inherit",
    fontSize: "11px",
    fontWeight: "600",
    padding: "3px 8px",
  });
  resolveButton.addEventListener("click", (e) => {
    e.stopPropagation();
    resolveButton.disabled = true;
    resolveButton.style.opacity = "0.5";
    resolveButton.style.cursor = "default";
    void resolveComment(comment.id);
  });

  tooltipActions.append(resolveButton);
  tooltip.append(
    ...[noteText, replyList, tooltipActions].filter(
      (child) => child !== undefined,
    ),
  );

  let hideTimeout: ReturnType<typeof setTimeout> | undefined;

  const show = () => {
    clearTimeout(hideTimeout);
    tooltip.style.opacity = "1";
    tooltip.style.visibility = "visible";
  };
  const hide = () => {
    hideTimeout = setTimeout(() => {
      tooltip.style.opacity = "0";
      tooltip.style.visibility = "hidden";
    }, 100);
  };

  wrapper.addEventListener("mouseenter", show);
  wrapper.addEventListener("mouseleave", hide);
  pin.addEventListener("focus", show);
  pin.addEventListener("blur", hide);

  // The badge goes before the tooltip so the tooltip paints over it.
  wrapper.append(
    ...[pin, createPinReplyBadge(comment.replies), tooltip].filter(
      (child) => child !== undefined,
    ),
  );

  return {
    element: wrapper,
    reposition: () => positionCommentPin(wrapper, tooltip, comment),
  };
};

export const removeCommentOverlay = () => {
  document.getElementById(OVERLAY_ROOT_ID)?.remove();
};

const ensureCommentOverlayRoot = () => {
  const existing = document.getElementById(OVERLAY_ROOT_ID);

  if (existing instanceof HTMLDivElement) {
    return existing;
  }

  const root = document.createElement("div");
  root.id = OVERLAY_ROOT_ID;
  root.setAttribute(OVERLAY_ATTRIBUTE, "true");
  Object.assign(root.style, {
    inset: "0",
    pointerEvents: "none",
    position: "fixed",
    zIndex: "2147483647",
  });
  document.body.append(root);

  return root;
};

export const renderCommentOverlay = (items: CanvasComment[]) => {
  const pins = items.map(createCommentPin);
  const reposition = () => {
    for (const pin of pins) pin.reposition();
  };

  // Attach first: positioning measures the tooltips' rendered height.
  ensureCommentOverlayRoot().replaceChildren(...pins.map((pin) => pin.element));
  reposition();

  return reposition;
};

/**
 * Calls `onChange` (at most once per frame) whenever the story's layout may
 * have moved anchored elements: resize, scroll, or DOM changes in the story.
 */
export const observeLayout = (onChange: () => void) => {
  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(onChange);
  };
  const root = storyRoot();
  const resizeObserver = new ResizeObserver(schedule);
  // The overlay lives outside #storybook-root, so pin updates do not retrigger
  // this observer. When the root is missing, skip DOM observation to avoid a loop.
  const mutationObserver =
    root === document.body ? undefined : new MutationObserver(schedule);

  resizeObserver.observe(root);
  mutationObserver?.observe(root, {
    attributes: true,
    characterData: true,
    childList: true,
    subtree: true,
  });
  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", schedule, true);

  return () => {
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    mutationObserver?.disconnect();
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule, true);
  };
};
