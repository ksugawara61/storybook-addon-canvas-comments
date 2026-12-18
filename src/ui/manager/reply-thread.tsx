/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React from "react";
import { formatDate, replyAuthorLabel } from "../../domain/comment/reply-display.ts";
import type { CanvasCommentA11yAnchor, CanvasCommentReply } from "../../domain/shared/types.ts";
import { replyAuthorStyle, styles } from "./styles.ts";

// e.g. `group "Milk" > button "Delete" #2`
export const formatA11yAnchor = (anchor: CanvasCommentA11yAnchor) =>
  [...anchor.ancestors, anchor]
    .map((node) => `${node.role} "${node.name}"`)
    .join(" > ") + (anchor.index > 0 ? ` #${anchor.index + 1}` : "");

export const ReplyThread = ({
  draft = "",
  onDraftChange,
  onSubmit,
  replies = [],
}: {
  draft?: string;
  onDraftChange: (value: string) => void;
  onSubmit: (body: string) => void;
  replies?: CanvasCommentReply[];
}) => (
  <>
    {replies.length > 0 ? (
      <ul aria-label="Replies" style={styles.replyList}>
        {replies.map((reply) => (
          <li key={reply.id} style={styles.replyItem}>
            <div style={styles.replyHeader}>
              <span style={replyAuthorStyle(reply.author)}>
                {replyAuthorLabel(reply.author)}
              </span>
              <span style={styles.replyMeta}>
                {formatDate(reply.createdAt)}
              </span>
            </div>
            <p style={styles.replyBody}>{reply.body}</p>
          </li>
        ))}
      </ul>
    ) : null}
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const body = draft.trim();
        if (body) {
          onSubmit(body);
        }
      }}
      style={styles.replyForm}
    >
      <textarea
        aria-label="Reply"
        onChange={(event) => onDraftChange(event.target.value)}
        placeholder="Reply to this feedback"
        style={styles.replyInput}
        value={draft}
      />
      <div style={styles.actions}>
        <button disabled={!draft.trim()} style={styles.button} type="submit">
          Reply
        </button>
      </div>
    </form>
  </>
);
