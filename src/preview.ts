import { COMMENTS_VISIBLE_PARAM_KEY, EVENTS, OVERLAY_ATTRIBUTE, PARAM_KEY } from "./domain/shared/constants.ts";
import type { CanvasComment } from "./domain/shared/types.ts";
import { observeLayout, removeCommentOverlay, renderCommentOverlay } from "./ui/preview/comment-overlay.ts";
import { createComment, loadOpenComments } from "./ui/preview/comments-api.ts";
import { resolveElement } from "./ui/preview/element-target.ts";
import type { PartialStoryFn, Renderer, StoryContext } from "storybook/internal/types";
import { addons, useEffect, useGlobals } from "storybook/preview-api";

export const globalTypes = {
  [COMMENTS_VISIBLE_PARAM_KEY]: {
    defaultValue: true,
    description: "Show saved UI feedback comments on the canvas.",
    name: "UI Feedback Pins",
  },
  [PARAM_KEY]: {
    defaultValue: false,
    description: "Enable canvas click capture for UI feedback comments.",
    name: "UI Feedback",
  },
};

export const initialGlobals = {
  [COMMENTS_VISIBLE_PARAM_KEY]: true,
  [PARAM_KEY]: false,
};

const isStoryView = (context: StoryContext<Renderer>) =>
  context.viewMode === undefined || context.viewMode === "story";

const WithCanvasComments = (
  Story: PartialStoryFn<Renderer>,
  context: StoryContext<Renderer>,
) => {
  const [globals] = useGlobals();
  const enabled = globals[PARAM_KEY] === true;
  const commentsVisible = globals[COMMENTS_VISIBLE_PARAM_KEY] !== false;

  useEffect(() => {
    if (!enabled || !isStoryView(context)) return;

    const onClick = (event: MouseEvent) => {
      const target = resolveElement(event.target);
      if (!target) return;
      if (target.closest(`[${OVERLAY_ATTRIBUTE}]`)) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      const click = { clientX: event.clientX, clientY: event.clientY };
      window.setTimeout(() => void createComment(target, click, context), 0);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- context は描画ごとに作り直されるため、ストーリーを識別するフィールドだけを依存にする
  }, [enabled, context.id, context.name, context.title, context.viewMode]);

  useEffect(() => {
    if (!commentsVisible || !isStoryView(context)) {
      removeCommentOverlay();
      return;
    }

    let disposed = false;
    let items: CanvasComment[] = [];
    let reposition = () => {};

    const render = () => {
      if (!disposed) {
        reposition = renderCommentOverlay(items);
      }
    };

    const load = async () => {
      try {
        items = await loadOpenComments(context.id);
      } catch {
        items = [];
      }

      render();
    };

    const channel = addons.getChannel();
    const onCreated = (item: CanvasComment) => {
      if (item.storyId !== context.id || item.status !== "open") return;

      items = [item, ...items.filter((next) => next.id !== item.id)];
      render();
    };
    const onUpdated = (item: CanvasComment) => {
      items = items.filter((next) => next.id !== item.id);

      if (item.storyId === context.id && item.status === "open") {
        items = [item, ...items];
      }

      render();
    };
    const onDeleted = (item: CanvasComment) => {
      items = items.filter((next) => next.id !== item.id);
      render();
    };

    void load();
    channel.on(EVENTS.CREATED, onCreated);
    channel.on(EVENTS.DELETED, onDeleted);
    channel.on(EVENTS.UPDATED, onUpdated);
    const stopObservingLayout = observeLayout(() => reposition());

    return () => {
      disposed = true;
      channel.off(EVENTS.CREATED, onCreated);
      channel.off(EVENTS.DELETED, onDeleted);
      channel.off(EVENTS.UPDATED, onUpdated);
      stopObservingLayout();
      removeCommentOverlay();
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- context は描画ごとに作り直されるため、ストーリーを識別するフィールドだけを依存にする
  }, [commentsVisible, context.id, context.viewMode]);

  return Story();
};

export const decorators = [WithCanvasComments];
