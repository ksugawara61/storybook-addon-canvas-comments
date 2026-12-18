import { API_HEADERS, API_PATH, EVENTS, getApiPath } from "../../domain/shared/constants.ts";
import type { CanvasComment } from "../../domain/shared/types.ts";
import { createA11yAnchor } from "./a11y-anchor.ts";
import { promptCommentNote, removeDraftPin, showDraftPin, storyRoot } from "./comment-input.ts";
import { summarizeTarget } from "./dom-summary.ts";
import { findCommentTarget, optionalAttribute, selectorFor } from "./element-target.ts";
import type { Renderer, StoryContext } from "storybook/internal/types";
import { addons } from "storybook/preview-api";

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `canvas-comment-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const loadOpenComments = async (storyId: string) => {
  const apiPath = getApiPath();
  // Skip in PROD builds without a custom apiUrl — no dev server exists.
  // Prevent Cloudflare SPA fallback from returning HTML and causing an infinite loop.
  if (import.meta.env.PROD && apiPath === API_PATH)
    return [] as CanvasComment[];

  const response = await fetch(apiPath, { headers: API_HEADERS });

  if (!response.ok) {
    throw new Error(`Failed to load comments: ${response.status}`);
  }

  const comments = (await response.json()) as CanvasComment[];
  return comments.filter(
    (comment) => comment.storyId === storyId && comment.status === "open",
  );
};

export const createComment = async (
  target: HTMLElement,
  event: Pick<MouseEvent, "clientX" | "clientY">,
  context: StoryContext<Renderer>,
) => {
  showDraftPin(event.clientX, event.clientY);
  const note = await promptCommentNote({ x: event.clientX, y: event.clientY });
  removeDraftPin();
  const normalizedNote = note?.trim();

  if (!normalizedNote) {
    return;
  }

  const anchor = findCommentTarget(target);
  const rect = anchor.getBoundingClientRect();
  const pointer = { x: event.clientX, y: event.clientY };
  const id = createId();
  const createdAt = new Date().toISOString();
  const viewport = { height: window.innerHeight, width: window.innerWidth };

  const { domTree, target: domTarget } = summarizeTarget({
    anchor,
    commentId: id,
  });

  const comment: CanvasComment = {
    createdAt,
    dataAiComponent: optionalAttribute(anchor, "data-ai-component"),
    dataAiSource: optionalAttribute(anchor, "data-ai-source"),
    dataTestId: optionalAttribute(anchor, "data-testid"),
    domContext: {
      a11yAnchor: createA11yAnchor(target, pointer, storyRoot()),
      capturedAt: createdAt,
      domTree,
      target: domTarget,
      viewport,
    },
    id,
    note: normalizedNote,
    pointer,
    rect: {
      height: rect.height,
      width: rect.width,
      x: rect.x,
      y: rect.y,
    },
    selector: selectorFor(anchor),
    status: "open",
    storyId: context.id,
    storyName: context.name,
    storyTitle: context.title,
    viewport,
  };

  const apiPath = getApiPath();
  if (import.meta.env.PROD && apiPath === API_PATH) {
    window.alert("UI feedback can only be saved on the dev server");
    return;
  }

  try {
    const response = await fetch(apiPath, {
      body: JSON.stringify(comment),
      headers: { ...API_HEADERS, "content-type": "application/json" },
      method: "POST",
    });

    if (!response.ok) {
      throw new Error(`Failed to save comment: ${response.status}`);
    }

    const saved = (await response.json()) as CanvasComment;
    addons.getChannel().emit(EVENTS.CREATED, saved);
  } catch (error) {
    window.alert(
      error instanceof Error ? error.message : "Failed to save canvas comment",
    );
  }
};

export const resolveComment = async (id: string) => {
  const apiPath = getApiPath();
  if (import.meta.env.PROD && apiPath === API_PATH) return;

  try {
    const response = await fetch(`${apiPath}/${encodeURIComponent(id)}`, {
      body: JSON.stringify({ status: "resolved" }),
      headers: { ...API_HEADERS, "content-type": "application/json" },
      method: "PATCH",
    });

    if (!response.ok) {
      throw new Error(`Failed to resolve comment: ${response.status}`);
    }

    const updated = (await response.json()) as CanvasComment;
    addons.getChannel().emit(EVENTS.UPDATED, updated);
  } catch (error) {
    window.alert(
      error instanceof Error ? error.message : "Failed to resolve comment",
    );
  }
};
