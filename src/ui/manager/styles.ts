import type { CanvasCommentReplyAuthor, CanvasCommentStatus, ReviewStatus } from "../../domain/shared/types.ts";

export const styles = {
  actions: {
    display: "flex",
    gap: 8,
    justifyContent: "flex-end",
    marginTop: 10,
  },
  button: {
    background: "transparent",
    border: "1px solid rgba(128, 128, 128, 0.35)",
    borderRadius: 4,
    color: "inherit",
    cursor: "pointer",
    font: "12px system-ui",
    padding: "4px 8px",
  },
  buttonIcon: {
    height: 12,
    width: 12,
  },
  dangerButton: {
    alignItems: "center",
    background: "transparent",
    border: "1px solid rgba(220, 38, 38, 0.5)",
    borderRadius: 4,
    color: "#dc2626",
    cursor: "pointer",
    display: "flex",
    font: "12px system-ui",
    gap: 4,
    padding: "4px 8px",
  },
  empty: {
    color: "inherit",
    opacity: 0.68,
    padding: "20px 0",
  },
  error: {
    background: "#fff1f0",
    border: "1px solid #ffa39e",
    borderRadius: 4,
    color: "#a8071a",
    marginBottom: 12,
    padding: 8,
  },
  header: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerActions: {
    alignItems: "center",
    display: "flex",
    gap: 8,
  },
  item: {
    borderBottom: "1px solid rgba(128, 128, 128, 0.24)",
    padding: "12px 0",
  },
  itemHeader: {
    alignItems: "center",
    display: "flex",
    gap: 8,
    justifyContent: "space-between",
  },
  metaLabel: {
    color: "inherit",
    fontSize: 11,
    marginTop: 6,
    opacity: 0.68,
    textTransform: "uppercase",
  },
  metaList: {
    margin: 0,
  },
  metaValue: {
    margin: "2px 0 0",
    overflowWrap: "anywhere",
  },
  note: {
    lineHeight: 1.5,
    margin: "8px 0",
    whiteSpace: "pre-wrap",
  },
  replyAuthor: {
    borderRadius: 999,
    fontSize: 10,
    fontWeight: 700,
    padding: "1px 6px",
    textTransform: "uppercase",
  },
  replyBody: {
    lineHeight: 1.5,
    margin: "4px 0 0",
    whiteSpace: "pre-wrap",
  },
  replyForm: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginTop: 10,
  },
  replyHeader: {
    alignItems: "center",
    display: "flex",
    fontSize: 11,
    gap: 6,
  },
  replyInput: {
    background: "transparent",
    border: "1px solid rgba(128, 128, 128, 0.35)",
    borderRadius: 4,
    color: "inherit",
    font: "12px system-ui",
    minHeight: 48,
    padding: 6,
    resize: "vertical",
  },
  replyItem: {
    borderLeft: "2px solid rgba(128, 128, 128, 0.35)",
    padding: "4px 0 4px 10px",
  },
  replyList: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    listStyle: "none",
    margin: "10px 0 0",
    padding: 0,
  },
  replyMeta: {
    opacity: 0.68,
  },
  root: {
    color: "inherit",
    font: "13px system-ui",
    padding: 12,
  },
  status: {
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 700,
    padding: "2px 8px",
    textTransform: "uppercase",
  },
  storyLink: {
    background: "transparent",
    border: "none",
    color: "inherit",
    cursor: "pointer",
    font: "inherit",
    fontWeight: 700,
    padding: 0,
    textDecoration: "underline",
  },
  storyTitle: {
    color: "inherit",
    fontSize: 12,
    marginTop: 2,
    opacity: 0.68,
  },
  toggleLabel: {
    alignItems: "center",
    color: "inherit",
    cursor: "pointer",
    display: "flex",
    font: "12px system-ui",
    gap: 4,
  },
} as const;

export const statusStyle = (status: CanvasCommentStatus) => ({
  ...styles.status,
  background: status === "open" ? "#fff3cd" : "#e5f7ed",
  color: status === "open" ? "#6f4e00" : "#166534",
});

export const replyAuthorStyle = (author: CanvasCommentReplyAuthor) => ({
  ...styles.replyAuthor,
  background: author === "agent" ? "#ede9fe" : "#e0f2fe",
  color: author === "agent" ? "#5b21b6" : "#075985",
});

export const reviewStatusStyle = (status: ReviewStatus) => ({
  ...styles.status,
  background: status === "completed" ? "#e5f7ed" : "#e7eefc",
  color: status === "completed" ? "#166534" : "#1d4ed8",
});

export const reviewStatusLabel = (status: ReviewStatus) =>
  status === "completed" ? "Review completed" : "Reviewing";
