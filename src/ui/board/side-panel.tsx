/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React from "react";
import { type CSSProperties, useState } from "react";
import { useTheme } from "storybook/theming";
import type { Board } from "../../domain/board/board-schema.ts";
import { toInstructionsMarkdown } from "../../domain/board/instructions.ts";
import type { ReviewState } from "../../domain/shared/types.ts";
import { AgentHandoff } from "./agent-handoff.tsx";
import { FrameInspector } from "./frame-inspector.tsx";
import { ComponentItem, EditItem } from "./instruction-items.tsx";
import { Section } from "./panel-fields.tsx";
import { buttonStyle } from "./styles.ts";

type Props = {
  board: Board | undefined;
  /** Instructions across every board, which "Send to agent" hands over. */
  instructionCount: number;
  onSelectFrame: (frameId: string | undefined) => void;
  /** Selects an element instruction or a placed component. */
  onSelectItem: (itemId: string | undefined) => void;
  /** Undefined without the dev-server API, where no agent can be waiting. */
  review: ReviewState | undefined;
  selectedFrameId: string | undefined;
  selectedItemId: string | undefined;
  storageLabel: string;
  /** Overrides the panel's own layout, e.g. to fill a bottom sheet on a phone. */
  style?: CSSProperties;
};

export const SidePanel = ({
  board,
  instructionCount,
  onSelectFrame,
  onSelectItem,
  review,
  selectedFrameId,
  selectedItemId,
  storageLabel,
  style,
}: Props) => {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);
  const frame = board?.frames.find((item) => item.id === selectedFrameId);

  const copyInstructions = async () => {
    if (!board) {
      return;
    }
    try {
      await navigator.clipboard.writeText(toInstructionsMarkdown([board]));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside
      aria-label="Board details"
      style={{
        background: theme.background.content,
        borderLeft: `1px solid ${theme.appBorderColor}`,
        color: theme.color.defaultText,
        display: "flex",
        flexDirection: "column",
        fontSize: 12,
        overflowY: "auto",
        width: 320,
        ...style,
      }}
    >
      {frame ? <FrameInspector frame={frame} /> : null}
      <Section
        action={
          <button
            disabled={!board}
            onClick={() => void copyInstructions()}
            style={buttonStyle(theme.color.secondary)}
            type="button"
          >
            {copied ? "Copied" : "Copy as Markdown"}
          </button>
        }
        title="Instructions"
      >
        {board && (board.edits.length > 0 || board.components.length > 0) ? (
          board.frames
            .filter(
              (item) =>
                board.edits.some((edit) => edit.frameId === item.id) ||
                board.components.some(
                  (component) => component.frameId === item.id,
                ),
            )
            .map((item) => (
              <div key={item.id} style={{ marginBottom: 12 }}>
                <button
                  onClick={() => onSelectFrame(item.id)}
                  style={{
                    background: "transparent",
                    border: 0,
                    color: theme.textMutedColor,
                    cursor: "pointer",
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "0 0 4px",
                  }}
                  type="button"
                >
                  {item.label}
                </button>
                {board.edits
                  .filter((edit) => edit.frameId === item.id)
                  .map((edit, index) => (
                    <EditItem
                      edit={edit}
                      index={index}
                      key={edit.id}
                      onSelect={() => {
                        onSelectFrame(item.id);
                        onSelectItem(edit.id);
                      }}
                      selected={edit.id === selectedItemId}
                    />
                  ))}
                {board.components
                  .filter((component) => component.frameId === item.id)
                  .map((component, index) => (
                    <ComponentItem
                      component={component}
                      index={index}
                      key={component.id}
                      onSelect={() => {
                        onSelectFrame(item.id);
                        onSelectItem(component.id);
                      }}
                      selected={component.id === selectedItemId}
                    />
                  ))}
              </div>
            ))
        ) : (
          <p style={{ color: theme.textMutedColor, margin: 0 }}>
            In Element mode, click an element in a frame to comment on it or
            mark it for removal, or drag it to leave a move. Hold Alt to pick
            its parent. Drag a
            component from the Components panel onto a frame to add it.
          </p>
        )}
      </Section>
      {review ? (
        <AgentHandoff instructionCount={instructionCount} review={review} />
      ) : null}
      <p
        style={{
          color: theme.textMutedColor,
          fontSize: 11,
          margin: "auto 0 0",
          padding: 12,
        }}
      >
        {storageLabel}
      </p>
    </aside>
  );
};
