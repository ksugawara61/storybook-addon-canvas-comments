import { useCallback, useEffect, useState } from "react";
import { addons } from "storybook/manager-api";
import { EVENTS } from "../../domain/shared/constants.ts";
import type {
  CanvasComment,
  CanvasCommentStatus,
  ReviewStatus,
} from "../../domain/shared/types.ts";
import {
  deleteCommentById,
  deleteResolvedComments,
  fetchComments,
  fetchReviewState,
  patchCommentStatus,
  postReviewerReply,
  postReviewStatus,
} from "./comments-api.ts";

const messageOf = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

const replaceItem =
  (updated: CanvasComment) =>
  (prev: CanvasComment[]): CanvasComment[] =>
    prev.map((item) => (item.id === updated.id ? updated : item));

/** Keeps the panel's comments and review status in sync with the API and the preview. */
export const useComments = () => {
  const [items, setItems] = useState<CanvasComment[]>([]);
  const [error, setError] = useState<string | undefined>();
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("reviewing");

  /** Runs a request, clearing the error on success and showing it on failure. */
  const run = useCallback(
    async (request: () => Promise<void>, fallback: string) => {
      try {
        await request();
        setError(undefined);
      } catch (requestError) {
        setError(messageOf(requestError, fallback));
      }
    },
    [],
  );

  const loadReview = useCallback(async () => {
    const state = await fetchReviewState();
    if (state) {
      setReviewStatus(state.status);
    }
  }, []);

  const updateReview = useCallback(
    (status: ReviewStatus) =>
      run(
        async () => setReviewStatus((await postReviewStatus(status)).status),
        `Failed to ${status === "completed" ? "complete" : "reopen"} review`,
      ),
    [run],
  );

  const loadComments = useCallback(async () => {
    try {
      const loaded = await fetchComments();
      if (loaded) {
        setItems(loaded);
        setError(undefined);
      }
    } catch (loadError) {
      setItems([]);
      setError(messageOf(loadError, "Failed to load"));
    }
  }, []);

  const updateStatus = useCallback(
    (id: string, status: CanvasCommentStatus) =>
      run(async () => {
        const updated = await patchCommentStatus(id, status);
        setItems(replaceItem(updated));
        addons.getChannel().emit(EVENTS.UPDATED, updated);
      }, "Failed to update status"),
    [run],
  );

  /** Resolves true when the reply was saved, so the caller can clear its draft. */
  const addReply = useCallback(
    async (id: string, body: string): Promise<boolean> => {
      let saved = false;
      await run(async () => {
        const updated = await postReviewerReply(id, body);
        setItems(replaceItem(updated));
        // A reviewer reply re-arms the server to reviewing, so sync the UI.
        setReviewStatus("reviewing");
        addons.getChannel().emit(EVENTS.UPDATED, updated);
        saved = true;
      }, "Failed to add reply");
      return saved;
    },
    [run],
  );

  const deleteComment = useCallback(
    (item: CanvasComment) => {
      if (!window.confirm(`Delete this UI feedback?\n\n${item.note}`)) {
        return Promise.resolve();
      }
      return run(async () => {
        const deleted = await deleteCommentById(item.id);
        setItems((prev) => prev.filter((next) => next.id !== deleted.id));
        addons.getChannel().emit(EVENTS.DELETED, deleted);
      }, "Failed to delete comment");
    },
    [run],
  );

  const resolvedCount = items.filter(
    (item) => item.status === "resolved",
  ).length;

  const deleteResolved = useCallback(() => {
    if (!window.confirm(`Delete ${resolvedCount} resolved UI feedback?`)) {
      return Promise.resolve();
    }
    return run(async () => {
      const deleted = await deleteResolvedComments();
      const deletedIds = new Set(deleted.map((item) => item.id));
      setItems((prev) => prev.filter((next) => !deletedIds.has(next.id)));
      const channel = addons.getChannel();
      for (const item of deleted) {
        channel.emit(EVENTS.DELETED, item);
      }
    }, "Failed to delete resolved comments");
  }, [resolvedCount, run]);

  useEffect(() => {
    void loadComments();
    void loadReview();

    const channel = addons.getChannel();
    const onCreated = (item: CanvasComment) => {
      setItems((prev) => [item, ...prev.filter((next) => next.id !== item.id)]);
      // A new comment re-arms the server to reviewing, so sync the UI.
      setReviewStatus("reviewing");
    };
    const onUpdated = (item: CanvasComment) => {
      setItems(replaceItem(item));
    };
    const onDeleted = (item: CanvasComment) => {
      setItems((prev) => prev.filter((next) => next.id !== item.id));
    };

    channel.on(EVENTS.CREATED, onCreated);
    channel.on(EVENTS.DELETED, onDeleted);
    channel.on(EVENTS.UPDATED, onUpdated);
    return () => {
      channel.off(EVENTS.CREATED, onCreated);
      channel.off(EVENTS.DELETED, onDeleted);
      channel.off(EVENTS.UPDATED, onUpdated);
    };
  }, [loadComments, loadReview]);

  const reload = useCallback(() => {
    void loadComments();
    void loadReview();
  }, [loadComments, loadReview]);

  return {
    addReply,
    deleteComment,
    deleteResolved,
    error,
    items,
    reload,
    resolvedCount,
    reviewStatus,
    updateReview,
    updateStatus,
  };
};
