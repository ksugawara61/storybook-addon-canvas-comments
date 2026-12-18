/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React from "react";
import { useEffect, useRef } from "react";
import { useTheme } from "storybook/theming";
import type { ComponentPlacement, ElementEdit } from "../../domain/board/board-schema.ts";
import { removeComponent, removeEdit, updateComponent, updateEdit } from "../../domain/board/board-state.ts";
import { COMPONENT_ACCENT, ELEMENT_ACCENT, REMOVE_ACCENT } from "../../domain/board/constants.ts";
import { ArgsEditor } from "./args-editor.tsx";
import { updateActiveBoard } from "./store.ts";
import { buttonStyle, inputStyle } from "./styles.ts";

export const EditItem = ({
  edit,
  index,
  onSelect,
  selected,
}: {
  edit: ElementEdit;
  index: number;
  onSelect: () => void;
  selected: boolean;
}) => {
  const theme = useTheme();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (selected) {
      noteRef.current?.focus();
    }
  }, [selected]);
  const moved = !edit.remove && (edit.dx !== 0 || edit.dy !== 0);
  const accent = edit.remove ? REMOVE_ACCENT : ELEMENT_ACCENT;

  return (
    <div
      onFocus={onSelect}
      style={{
        border: `1px solid ${selected ? accent : theme.appBorderColor}`,
        borderRadius: 4,
        marginBottom: 6,
        padding: 8,
      }}
    >
      <div style={{ alignItems: "center", display: "flex", gap: 6 }}>
        <span
          style={{
            background: accent,
            borderRadius: 999,
            color: "#fff",
            fontSize: 10,
            fontWeight: 600,
            minWidth: 16,
            padding: "1px 4px",
            textAlign: "center",
          }}
        >
          {index + 1}
        </span>
        <span
          style={{
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={edit.selector}
        >
          {edit.remove ? "Remove " : ""}
          {edit.label}
        </span>
        <button
          aria-label="Delete instruction"
          onClick={() =>
            updateActiveBoard((board) => removeEdit(board, edit.id))
          }
          style={{
            background: "transparent",
            border: 0,
            color: theme.textMutedColor,
            cursor: "pointer",
          }}
          type="button"
        >
          ×
        </button>
      </div>
      <div style={{ marginTop: 4 }}>
        <button
          aria-pressed={edit.remove}
          onClick={() =>
            updateActiveBoard((board) =>
              updateEdit(board, edit.id, { remove: !edit.remove }),
            )
          }
          style={
            edit.remove
              ? buttonStyle(REMOVE_ACCENT)
              : buttonStyle(theme.appBorderColor, theme.color.defaultText)
          }
          type="button"
        >
          {edit.remove ? "Keep element" : "Remove element"}
        </button>
      </div>
      {moved ? (
        <div
          style={{
            alignItems: "center",
            color: theme.textMutedColor,
            display: "flex",
            gap: 6,
            marginTop: 4,
          }}
        >
          Move x {edit.dx}px / y {edit.dy}px
          <button
            onClick={() =>
              updateActiveBoard((board) =>
                updateEdit(board, edit.id, { dx: 0, dy: 0 }),
              )
            }
            style={{
              background: "transparent",
              border: 0,
              color: theme.color.secondary,
              cursor: "pointer",
              fontSize: 11,
              padding: 0,
            }}
            type="button"
          >
            Reset
          </button>
        </div>
      ) : null}
      <textarea
        aria-label={`Instruction for ${edit.label}`}
        onChange={(event) =>
          updateActiveBoard((board) =>
            updateEdit(board, edit.id, { note: event.target.value }),
          )
        }
        placeholder="Describe the fix"
        ref={noteRef}
        rows={2}
        style={{ ...inputStyle(theme), marginTop: 6, resize: "vertical" }}
        value={edit.note}
      />
    </div>
  );
};

export const ComponentItem = ({
  component,
  index,
  onSelect,
  selected,
}: {
  component: ComponentPlacement;
  index: number;
  onSelect: () => void;
  selected: boolean;
}) => {
  const theme = useTheme();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (selected) {
      noteRef.current?.focus();
    }
  }, [selected]);
  const patch = (
    value: Parameters<typeof updateComponent>[2],
  ): void =>
    updateActiveBoard((board) => updateComponent(board, component.id, value));

  return (
    <div
      onFocus={onSelect}
      style={{
        border: `1px solid ${selected ? COMPONENT_ACCENT : theme.appBorderColor}`,
        borderRadius: 4,
        marginBottom: 6,
        padding: 8,
      }}
    >
      <div style={{ alignItems: "center", display: "flex", gap: 6 }}>
        <span
          style={{
            background: COMPONENT_ACCENT,
            borderRadius: 999,
            color: "#fff",
            fontSize: 10,
            fontWeight: 600,
            minWidth: 16,
            padding: "1px 4px",
            textAlign: "center",
          }}
        >
          C{index + 1}
        </span>
        <span
          style={{
            flex: 1,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={`${component.storyId} from ${component.designSystem}`}
        >
          Add {`<${component.componentName}>`} ({component.storyName})
        </span>
        <button
          aria-label="Delete component"
          onClick={() =>
            updateActiveBoard((board) => removeComponent(board, component.id))
          }
          style={{
            background: "transparent",
            border: 0,
            color: theme.textMutedColor,
            cursor: "pointer",
          }}
          type="button"
        >
          ×
        </button>
      </div>
      <div style={{ color: theme.textMutedColor, marginTop: 4 }}>
        <code>{component.importPath}</code> · x {component.x}px / y{" "}
        {component.y}px · {component.width}×{component.height}
        {component.anchorLabel ? ` · over ${component.anchorLabel}` : ""}
      </div>
      {selected ? (
        <div style={{ marginTop: 6 }}>
          <ArgsEditor
            args={component.args}
            label={component.componentName}
            onChange={(args) => patch({ args })}
            refId={component.refId}
            storyId={component.storyId}
          />
        </div>
      ) : (
        <button
          onClick={onSelect}
          style={{
            background: "transparent",
            border: 0,
            color: theme.color.secondary,
            cursor: "pointer",
            display: "block",
            fontSize: 11,
            marginTop: 4,
            padding: 0,
            textAlign: "left",
            wordBreak: "break-all",
          }}
          type="button"
        >
          {component.args ? `Edit args (${component.args})` : "Edit args"}
        </button>
      )}
      <textarea
        aria-label={`Instruction for ${component.componentName}`}
        onChange={(event) => patch({ note: event.target.value })}
        placeholder="Describe how to use it"
        ref={noteRef}
        rows={2}
        style={{ ...inputStyle(theme), marginTop: 6, resize: "vertical" }}
        value={component.note}
      />
    </div>
  );
};
