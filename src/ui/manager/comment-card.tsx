/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import { TrashIcon } from "@storybook/icons";
import React from "react";
import { formatDate } from "../../domain/comment/reply-display.ts";
import type {
  CanvasComment,
  CanvasCommentStatus,
} from "../../domain/shared/types.ts";
import { formatA11yAnchor, ReplyThread } from "./reply-thread.tsx";
import { statusStyle, styles } from "./styles.ts";

const MetaRow = ({ label, value }: { label: string; value?: string }) =>
  value ? (
    <>
      <dt style={styles.metaLabel}>{label}</dt>
      <dd style={styles.metaValue}>
        <code>{value}</code>
      </dd>
    </>
  ) : null;

export const CommentCard = ({
  draft,
  item,
  onDelete,
  onDraftChange,
  onReply,
  onSelectStory,
  onStatusChange,
}: {
  draft: string | undefined;
  item: CanvasComment;
  onDelete: () => void;
  onDraftChange: (value: string) => void;
  onReply: (body: string) => void;
  onSelectStory: () => void;
  onStatusChange: (status: CanvasCommentStatus) => void;
}) => (
  <article style={styles.item}>
    <div style={styles.itemHeader}>
      <button onClick={onSelectStory} style={styles.storyLink} type="button">
        {item.storyName}
      </button>
      <span style={statusStyle(item.status)}>{item.status}</span>
    </div>
    <div style={styles.storyTitle}>{item.storyTitle}</div>
    <p style={styles.note}>{item.note}</p>
    <dl style={styles.metaList}>
      <MetaRow
        label="a11y"
        value={
          item.domContext?.a11yAnchor
            ? formatA11yAnchor(item.domContext.a11yAnchor)
            : undefined
        }
      />
      <MetaRow label="selector" value={item.selector} />
      <MetaRow label="data-ai-source" value={item.dataAiSource} />
      <MetaRow label="component" value={item.dataAiComponent} />
      <dt style={styles.metaLabel}>created</dt>
      <dd style={styles.metaValue}>{formatDate(item.createdAt)}</dd>
    </dl>
    <ReplyThread
      draft={draft}
      onDraftChange={onDraftChange}
      onSubmit={onReply}
      replies={item.replies}
    />
    <div style={styles.actions}>
      <button
        disabled={item.status === "open"}
        onClick={() => onStatusChange("open")}
        style={styles.button}
        type="button"
      >
        Reopen
      </button>
      <button
        disabled={item.status === "resolved"}
        onClick={() => onStatusChange("resolved")}
        style={styles.button}
        type="button"
      >
        Resolve
      </button>
      <button onClick={onDelete} style={styles.dangerButton} type="button">
        <TrashIcon style={styles.buttonIcon} />
        Delete
      </button>
    </div>
  </article>
);
