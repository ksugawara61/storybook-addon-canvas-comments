/**
 * The manager provides `react` as a global but not `react/jsx-runtime`,
 * so this file uses the classic JSX runtime (see src/manager.tsx).
 */
/** @jsxRuntime classic */
import React, {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useStorybookApi } from "storybook/manager-api";
import { useTheme } from "storybook/theming";
import { listInstructionItems } from "../../domain/board/board-items.ts";
import {
  BOARD_API_PATH,
  BOARD_FILE_RELATIVE_PATH,
  getBoardApiPath,
  INSTRUCTIONS_FILE_RELATIVE_PATH,
  LIBRARY_OPEN_STORAGE_KEY,
} from "../../domain/board/constants.ts";
import { BoardCanvas } from "./board-canvas.tsx";
import {
  BottomSheet,
  DragGhost,
  RESPONSIVE_CSS,
} from "./board-page-parts.tsx";
import { BarToggle, BoardToolbar, MODES } from "./board-toolbar.tsx";
import { ComponentLibrary, DESIGN_SYSTEMS } from "./component-library.tsx";
import { SidePanel } from "./side-panel.tsx";
import { selectActiveBoard, useBoardStore } from "./store.ts";
import type { BoardMode, Viewport } from "./types.ts";
import { useComponentDrag } from "./use-component-drag.ts";
import {
  COMPACT_MEDIA_QUERY,
  MOBILE_MEDIA_QUERY,
  useMediaQuery,
} from "./use-media-query.ts";
import { clampZoom, fitViewport } from "./viewport.ts";

/** On a phone, the panels slide over the canvas from the bottom, one at a time. */
type Sheet = "details" | "library";

const readLibraryOpen = (): boolean => {
  try {
    return globalThis.localStorage.getItem(LIBRARY_OPEN_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
};

const writeLibraryOpen = (open: boolean): void => {
  try {
    globalThis.localStorage.setItem(LIBRARY_OPEN_STORAGE_KEY, String(open));
  } catch {
    // The panel state is only a convenience.
  }
};

const fileStorageLabel = (): string => {
  const apiPath = getBoardApiPath();
  return apiPath === BOARD_API_PATH
    ? `Saved to ${BOARD_FILE_RELATIVE_PATH} (and ${INSTRUCTIONS_FILE_RELATIVE_PATH})`
    : `Saved to ${apiPath}`;
};

const storageLabel = (status: "file" | "loading" | "local"): string =>
  status === "file"
    ? fileStorageLabel()
    : status === "loading"
      ? "Loading…"
      : "Saved in this browser (localStorage)";

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** Switches the mode with the keys of MODES, unless a field has the focus. */
const useModeShortcuts = (setMode: (mode: BoardMode) => void) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) {
        return;
      }
      const matched = MODES.find(
        (item) => item.key.toLowerCase() === event.key.toLowerCase(),
      );
      if (matched && !event.metaKey && !event.ctrlKey && !event.altKey) {
        setMode(matched.mode);
      }
    };
    globalThis.addEventListener("keydown", onKeyDown);
    return () => globalThis.removeEventListener("keydown", onKeyDown);
  }, [setMode]);
};

const SHEET_CONTENT: CSSProperties = {
  border: 0,
  flex: 1,
  minHeight: 0,
  width: "100%",
};

export const BoardPage = () => {
  const theme = useTheme();
  const api = useStorybookApi();
  const store = useBoardStore();
  const board = selectActiveBoard(store);
  const [mode, setMode] = useState<BoardMode>("select");
  const [viewport, setViewport] = useState<Viewport>({ x: 64, y: 96, zoom: 1 });
  const [selectedFrameId, setSelectedFrameId] = useState<string>();
  const [selectedItemId, setSelectedItemId] = useState<string>();
  const [libraryOpen, setLibraryOpen] = useState(readLibraryOpen);
  const canvasRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const hasLibrary = DESIGN_SYSTEMS.length > 0;
  const compact = useMediaQuery(COMPACT_MEDIA_QUERY);
  const mobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const [sheet, setSheet] = useState<Sheet>();
  const toggleSheet = (next: Sheet) =>
    setSheet((current) => (current === next ? undefined : next));

  // Selecting an instruction or a component opens the details sheet so its note can be written,
  // unless the user is still picking components from the library.
  useEffect(() => {
    if (compact && selectedItemId) {
      setSheet((current) => (current === "library" ? current : "details"));
    }
  }, [compact, selectedItemId]);

  const { addToSelectedFrame, componentDrag, pickUpComponent } =
    useComponentDrag({
      board,
      canvasRef,
      onPlaced: (frameId, componentId) => {
        setSelectedFrameId(frameId);
        setSelectedItemId(componentId);
      },
      selectedFrameId,
      sheetRef,
      viewport,
    });

  const updateViewport = useCallback(
    (update: (current: Viewport) => Viewport) => setViewport(update),
    [],
  );

  const fit = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setViewport(fitViewport(board, rect));
    }
  }, [board]);

  const fittedBoardId = useRef<string>(undefined);
  useEffect(() => {
    if (
      store.status !== "loading" &&
      board &&
      fittedBoardId.current !== board.id
    ) {
      fittedBoardId.current = board.id;
      fit();
    }
  }, [board, fit, store.status]);

  useModeShortcuts(setMode);

  const zoomBy = (factor: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    const center = { x: (rect?.width ?? 0) / 2, y: (rect?.height ?? 0) / 2 };
    setViewport((current) => {
      const zoom = clampZoom(current.zoom * factor);
      const scale = zoom / current.zoom;
      return {
        x: center.x - (center.x - current.x) * scale,
        y: center.y - (center.y - current.y) * scale,
        zoom,
      };
    });
  };

  const toggleLibrary = () => {
    if (compact) {
      toggleSheet("library");
      return;
    }
    setLibraryOpen(!libraryOpen);
    writeLibraryOpen(!libraryOpen);
  };

  const panelToggles = (
    <>
      {hasLibrary ? (
        <BarToggle
          active={compact ? sheet === "library" : libraryOpen}
          onClick={toggleLibrary}
          title="Show the design system components"
        >
          Components
        </BarToggle>
      ) : null}
      {compact ? (
        <BarToggle
          active={sheet === "details"}
          onClick={() => toggleSheet("details")}
          title="Show the frame and its instructions"
        >
          Details
        </BarToggle>
      ) : null}
    </>
  );

  const library = (style?: CSSProperties) => (
    <ComponentLibrary
      onAdd={addToSelectedFrame}
      onPickUp={pickUpComponent}
      style={style}
    />
  );

  const sidePanel = (style?: CSSProperties) => (
    <SidePanel
      board={board}
      instructionCount={listInstructionItems(store.file.boards).length}
      onSelectFrame={setSelectedFrameId}
      onSelectItem={setSelectedItemId}
      review={store.status === "file" ? store.review : undefined}
      selectedFrameId={selectedFrameId}
      selectedItemId={selectedItemId}
      storageLabel={storageLabel(store.status)}
      style={style}
    />
  );

  return (
    <div
      data-board-page=""
      style={{
        background: theme.background.app,
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
      }}
    >
      <style>{RESPONSIVE_CSS}</style>
      <BoardToolbar
        board={board}
        boards={store.file.boards}
        compact={compact}
        mode={mode}
        onBack={mobile ? () => api.closeSettings() : undefined}
        onFit={fit}
        onModeChange={setMode}
        onZoomBy={zoomBy}
        panelToggles={panelToggles}
        zoom={viewport.zoom}
      />
      <div
        style={{ display: "flex", flex: 1, minHeight: 0, position: "relative" }}
      >
        {!compact && hasLibrary && libraryOpen ? library() : null}
        <div ref={canvasRef} style={{ display: "flex", flex: 1, minWidth: 0 }}>
          <BoardCanvas
            board={board}
            dropFrameId={componentDrag?.frameId}
            mode={mode}
            onModeChange={setMode}
            onSelectFrame={setSelectedFrameId}
            onSelectItem={setSelectedItemId}
            onViewportChange={updateViewport}
            selectedFrameId={selectedFrameId}
            selectedItemId={selectedItemId}
            viewport={viewport}
          />
        </div>
        {compact ? null : sidePanel()}
        {compact && sheet === "library" && hasLibrary ? (
          <BottomSheet
            label="Components"
            onClose={() => setSheet(undefined)}
            sheetRef={sheetRef}
          >
            {library(SHEET_CONTENT)}
          </BottomSheet>
        ) : null}
        {compact && sheet === "details" ? (
          <BottomSheet
            label="Details"
            onClose={() => setSheet(undefined)}
            sheetRef={sheetRef}
          >
            {sidePanel(SHEET_CONTENT)}
          </BottomSheet>
        ) : null}
      </div>
      {componentDrag ? <DragGhost drag={componentDrag} /> : null}
    </div>
  );
};
