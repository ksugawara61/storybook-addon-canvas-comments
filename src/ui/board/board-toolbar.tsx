/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React, { type CSSProperties, type ReactNode } from "react";
import { useTheme } from "storybook/theming";
import type { Board } from "../../domain/board/board-schema.ts";
import { Divider } from "./board-page-parts.tsx";
import {
  addBoard,
  deleteActiveBoard,
  setActiveBoard,
  updateActiveBoard,
} from "./store.ts";
import { StoryPicker } from "./story-picker.tsx";
import type { BoardMode } from "./types.ts";

export const MODES: { key: string; label: string; mode: BoardMode }[] = [
  { key: "V", label: "Select", mode: "select" },
  { key: "I", label: "Interact", mode: "interact" },
  { key: "E", label: "Element", mode: "element" },
  { key: "N", label: "Note", mode: "note" },
];

type BarButtonStyle = (active?: boolean) => CSSProperties;

const useBarButton = (): BarButtonStyle => {
  const theme = useTheme();
  return (active = false) => ({
    background: active ? theme.color.secondary : "transparent",
    border: `1px solid ${active ? theme.color.secondary : theme.appBorderColor}`,
    borderRadius: 4,
    color: active ? "#fff" : theme.color.defaultText,
    cursor: "pointer",
    fontSize: 12,
    padding: "4px 8px",
  });
};

/** A toolbar button that shows whether it is on. */
export const BarToggle = ({
  active,
  children,
  onClick,
  title,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
  title: string;
}) => {
  const barButton = useBarButton();
  return (
    <button
      aria-pressed={active}
      onClick={onClick}
      style={barButton(active)}
      title={title}
      type="button"
    >
      {children}
    </button>
  );
};

const BoardControls = ({
  board,
  boards,
}: {
  board: Board | undefined;
  boards: Board[];
}) => {
  const barButton = useBarButton();
  return (
    <>
      <select
        aria-label="Board"
        onChange={(event) => setActiveBoard(event.target.value)}
        style={barButton()}
        value={board?.id ?? ""}
      >
        {boards.length === 0 ? <option value="">Board 1</option> : null}
        {boards.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <button
        onClick={() => addBoard(`Board ${boards.length + 1}`)}
        style={barButton()}
        type="button"
      >
        New
      </button>
      <button
        disabled={!board}
        onClick={() => {
          const name = globalThis.prompt("Board name", board?.name);
          if (name) {
            updateActiveBoard((current) => ({ ...current, name }));
          }
        }}
        style={barButton()}
        type="button"
      >
        Rename
      </button>
      <button
        disabled={!board}
        onClick={() => {
          if (globalThis.confirm(`Delete "${board?.name}"?`)) {
            deleteActiveBoard();
          }
        }}
        style={barButton()}
        type="button"
      >
        Delete
      </button>
    </>
  );
};

const ModeButtons = ({
  mode,
  onModeChange,
}: {
  mode: BoardMode;
  onModeChange: (mode: BoardMode) => void;
}) => (
  <div style={{ display: "flex", gap: 4 }}>
    {MODES.map((item) => (
      <BarToggle
        active={mode === item.mode}
        key={item.mode}
        onClick={() => onModeChange(item.mode)}
        title={`${item.label} (${item.key})`}
      >
        {item.label}
      </BarToggle>
    ))}
  </div>
);

const ZoomControls = ({
  onFit,
  onZoomBy,
  zoom,
}: {
  onFit: () => void;
  onZoomBy: (factor: number) => void;
  zoom: number;
}) => {
  const barButton = useBarButton();
  return (
    <>
      <button
        aria-label="Zoom out"
        onClick={() => onZoomBy(1 / 1.25)}
        style={barButton()}
        type="button"
      >
        -
      </button>
      <output
        aria-label="Zoom level"
        style={{ minWidth: 40, textAlign: "center" }}
      >
        {Math.round(zoom * 100)}%
      </output>
      <button
        aria-label="Zoom in"
        onClick={() => onZoomBy(1.25)}
        style={barButton()}
        type="button"
      >
        +
      </button>
      <button onClick={onFit} style={barButton()} type="button">
        Fit
      </button>
    </>
  );
};

export type BoardToolbarProps = {
  board: Board | undefined;
  boards: Board[];
  compact: boolean;
  /** The buttons that open the side panels, at the end of the toolbar. */
  panelToggles: ReactNode;
  mode: BoardMode;
  /** Shown on a phone, where Storybook hides the sidebar while a page is open. */
  onBack: (() => void) | undefined;
  onFit: () => void;
  onModeChange: (mode: BoardMode) => void;
  onZoomBy: (factor: number) => void;
  zoom: number;
};

export const BoardToolbar = (props: BoardToolbarProps) => {
  const theme = useTheme();
  const barButton = useBarButton();
  const { compact, onBack, panelToggles } = props;
  const divider = <Divider color={theme.appBorderColor} />;
  const boardControls = (
    <BoardControls board={props.board} boards={props.boards} />
  );
  const modeButtons = (
    <ModeButtons mode={props.mode} onModeChange={props.onModeChange} />
  );
  const zoomControls = (
    <ZoomControls
      onFit={props.onFit}
      onZoomBy={props.onZoomBy}
      zoom={props.zoom}
    />
  );
  const toolbarStyle: CSSProperties = {
    background: theme.background.content,
    borderBottom: `1px solid ${theme.appBorderColor}`,
    color: theme.color.defaultText,
    display: "flex",
    gap: compact ? 6 : 8,
    padding: compact ? "6px 8px" : "6px 12px",
  };

  if (!compact) {
    return (
      <div
        role="toolbar"
        style={{ ...toolbarStyle, alignItems: "center", flexWrap: "wrap" }}
      >
        {boardControls}
        {divider}
        {modeButtons}
        {divider}
        {zoomControls}
        {divider}
        <StoryPicker />
        {panelToggles}
      </div>
    );
  }

  return (
    <div role="toolbar" style={{ ...toolbarStyle, flexDirection: "column" }}>
      {/* One row that scrolls sideways, so the controls do not push the canvas off a phone screen. */}
      <div
        data-board-scroll=""
        style={{
          alignItems: "center",
          display: "flex",
          gap: 6,
          margin: "0 -8px",
          overflowX: "auto",
          padding: "0 8px",
          whiteSpace: "nowrap",
        }}
      >
        {onBack ? (
          <button
            onClick={onBack}
            style={barButton()}
            title="Back to the stories"
            type="button"
          >
            ← Stories
          </button>
        ) : null}
        {modeButtons}
        {divider}
        {zoomControls}
        {divider}
        {boardControls}
      </div>
      <div style={{ alignItems: "center", display: "flex", gap: 6 }}>
        <StoryPicker fill />
        {panelToggles}
      </div>
    </div>
  );
};
