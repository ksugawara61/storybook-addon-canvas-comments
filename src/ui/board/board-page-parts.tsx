/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React, { type ReactNode } from "react";
import { useTheme } from "storybook/theming";
import { COMPONENT_ACCENT } from "../../domain/board/constants.ts";
import type { ComponentDrag } from "./use-component-drag.ts";
import { COMPACT_MEDIA_QUERY, MOBILE_MEDIA_QUERY } from "./use-media-query.ts";

// The board UI is styled inline; these rules need media queries.
// Inputs below 16px make iOS Safari zoom the page when they are focused, and the zoom stays after
// the input loses focus: two fingers on the canvas pinch the board, not the page, so the header
// stays out of view. Touch screens wider than a phone (an iPad) zoom too, hence pointer: coarse.
// The other fields on the canvas (role="application") scale with the board, so they keep their size,
// but a note's text is typed into on the canvas, so it takes 16px as well.
export const RESPONSIVE_CSS = `
@media ${MOBILE_MEDIA_QUERY} {
  /* Storybook's page container on a phone is as tall as its content, so 100% would collapse the canvas. */
  [data-board-page] {
    height: 100vh !important;
    height: 100dvh !important;
  }
}
@media ${COMPACT_MEDIA_QUERY}, (pointer: coarse) {
  [data-board-page] :is(input, select, textarea):not([role="application"] *),
  [data-board-page] [data-board-note-text] {
    font-size: 16px !important;
  }
}
@media (pointer: coarse) {
  [data-board-page] :is(button, select):not([role="application"] *) {
    min-height: 32px;
  }
}
[data-board-scroll] { scrollbar-width: none; }
[data-board-scroll]::-webkit-scrollbar { display: none; }
`;

/** A panel over the bottom of the canvas, for screens too narrow to put it beside the canvas. */
export const BottomSheet = ({
  children,
  label,
  onClose,
  sheetRef,
}: {
  children: ReactNode;
  label: string;
  onClose: () => void;
  sheetRef: React.RefObject<HTMLDivElement | null>;
}) => {
  const theme = useTheme();
  return (
    <div
      aria-label={label}
      ref={sheetRef}
      role="region"
      style={{
        background: theme.background.content,
        borderRadius: "12px 12px 0 0",
        borderTop: `1px solid ${theme.appBorderColor}`,
        bottom: 0,
        boxShadow: "0 -8px 24px rgba(0,0,0,0.15)",
        color: theme.color.defaultText,
        display: "flex",
        flexDirection: "column",
        height: "55%",
        left: 0,
        overflow: "hidden",
        position: "absolute",
        right: 0,
        zIndex: 5,
      }}
    >
      <div
        style={{
          alignItems: "center",
          borderBottom: `1px solid ${theme.appBorderColor}`,
          display: "flex",
          justifyContent: "space-between",
          padding: "2px 4px 2px 12px",
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 700 }}>{label}</span>
        <button
          aria-label={`Close ${label}`}
          onClick={onClose}
          style={{
            background: "transparent",
            border: 0,
            color: theme.textMutedColor,
            cursor: "pointer",
            fontSize: 20,
            lineHeight: 1,
            padding: "6px 12px",
          }}
          type="button"
        >
          ×
        </button>
      </div>
      {children}
    </div>
  );
};

/** Follows the pointer while a library component is dragged. */
export const DragGhost = ({ drag }: { drag: ComponentDrag }) => (
  <div
    style={{
      background: COMPONENT_ACCENT,
      borderRadius: 4,
      boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
      color: "#fff",
      fontSize: 12,
      left: drag.client.x + 12,
      opacity: drag.frameId ? 1 : 0.7,
      padding: "4px 8px",
      pointerEvents: "none",
      position: "fixed",
      top: drag.client.y + 12,
      whiteSpace: "nowrap",
      zIndex: 1000,
    }}
  >
    {`<${drag.item.component.componentName}> ${drag.item.story.name}`}
    {drag.frameId ? null : " — drop on a frame"}
  </div>
);

export const Divider = ({ color }: { color: string }) => (
  <span style={{ alignSelf: "stretch", borderLeft: `1px solid ${color}` }} />
);
