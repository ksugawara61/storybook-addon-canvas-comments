/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import { TrashIcon } from "@storybook/icons";
import React, { useState } from "react";
import { useGlobals, useStorybookApi } from "storybook/manager-api";
import { COMMENTS_VISIBLE_PARAM_KEY } from "../../domain/shared/constants.ts";
import { CommentCard } from "./comment-card.tsx";
import { reviewStatusLabel, reviewStatusStyle, styles } from "./styles.ts";
import { useComments } from "./use-comments.ts";

export const Panel = () => {
  const api = useStorybookApi();
  const [globals, updateGlobals] = useGlobals();
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const comments = useComments();
  const { error, items, resolvedCount, reviewStatus } = comments;
  const pinsVisible = globals[COMMENTS_VISIBLE_PARAM_KEY] !== false;

  const setDraft = (id: string, value: string) =>
    setReplyDrafts((prev) => ({ ...prev, [id]: value }));

  const reply = async (id: string, body: string) => {
    if (await comments.addReply(id, body)) {
      setDraft(id, "");
    }
  };

  return (
    <div style={styles.root}>
      <header style={styles.header}>
        <strong>UI Feedback</strong>
        <div style={styles.headerActions}>
          <span style={reviewStatusStyle(reviewStatus)}>
            {reviewStatusLabel(reviewStatus)}
          </span>
          <label style={styles.toggleLabel}>
            <input
              checked={pinsVisible}
              onChange={() =>
                updateGlobals({ [COMMENTS_VISIBLE_PARAM_KEY]: !pinsVisible })
              }
              type="checkbox"
            />
            Pins
          </label>
          {reviewStatus === "completed" ? (
            <button
              onClick={() => void comments.updateReview("reviewing")}
              style={styles.button}
              title="Mark review as incomplete so another review round can start"
              type="button"
            >
              Reopen review
            </button>
          ) : (
            <button
              onClick={() => void comments.updateReview("completed")}
              style={styles.button}
              title="Mark review as complete and signal waiting coding agents"
              type="button"
            >
              Complete review
            </button>
          )}
          <button
            disabled={resolvedCount === 0}
            onClick={() => void comments.deleteResolved()}
            style={styles.dangerButton}
            title="Delete every resolved comment across all stories"
            type="button"
          >
            <TrashIcon style={styles.buttonIcon} />
            Delete resolved ({resolvedCount})
          </button>
          <button onClick={comments.reload} style={styles.button} type="button">
            Reload
          </button>
        </div>
      </header>

      {error ? <div style={styles.error}>{error}</div> : null}

      {items.length === 0 ? (
        <div style={styles.empty}>No canvas comments yet.</div>
      ) : (
        items.map((item) => (
          <CommentCard
            draft={replyDrafts[item.id]}
            item={item}
            key={item.id}
            onDelete={() => void comments.deleteComment(item)}
            onDraftChange={(value) => setDraft(item.id, value)}
            onReply={(body) => void reply(item.id, body)}
            onSelectStory={() => api.selectStory(item.storyId)}
            onStatusChange={(status) =>
              void comments.updateStatus(item.id, status)
            }
          />
        ))
      )}
    </div>
  );
};
