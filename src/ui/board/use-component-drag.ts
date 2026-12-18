import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useRef,
  useState,
} from "react";
import type { Board, BoardFrame } from "../../domain/board/board-schema.ts";
import { addComponent } from "../../domain/board/board-state.ts";
import { DEFAULT_COMPONENT_SIZE } from "../../domain/board/constants.ts";
import { requestAutoSize } from "./board-component.tsx";
import type { LibraryItem } from "./component-library.tsx";
import { findDropAnchor, getFrameDocument } from "./frame-documents.ts";
import { updateActiveBoard } from "./store.ts";
import type { Viewport } from "./types.ts";

const DRAG_THRESHOLD_PX = 3;
// Where a component goes when it is added without a drag (a click or the keyboard).
const DEFAULT_COMPONENT_OFFSET = 16;

export type ComponentDrag = {
  client: { x: number; y: number };
  frameId: string | undefined;
  item: LibraryItem;
};

type Point = { x: number; y: number };

const contains = (rect: DOMRect, point: Point): boolean =>
  point.x >= rect.left &&
  point.x <= rect.right &&
  point.y >= rect.top &&
  point.y <= rect.bottom;

/** The topmost frame under a point in board coordinates, and the point in that frame's CSS px. */
const hitFrame = (
  board: Board | undefined,
  point: Point,
): { frame: BoardFrame; x: number; y: number } | undefined => {
  const frame = [...(board?.frames ?? [])]
    .reverse()
    .find(
      (item) =>
        point.x >= item.x &&
        point.x <= item.x + item.width &&
        point.y >= item.y &&
        point.y <= item.y + item.height,
    );
  return frame
    ? { frame, x: point.x - frame.x, y: point.y - frame.y }
    : undefined;
};

export type ComponentDragOptions = {
  board: Board | undefined;
  canvasRef: RefObject<HTMLDivElement | null>;
  /** Called with the frame and the component placed on it. */
  onPlaced: (frameId: string, componentId: string) => void;
  selectedFrameId: string | undefined;
  /** A sheet covers the bottom of the canvas on a phone; dropping there would land on a hidden frame. */
  sheetRef: RefObject<HTMLDivElement | null>;
  viewport: Viewport;
};

/** Adds design system components to frames, by a click or by dragging them from the library. */
export const useComponentDrag = (options: ComponentDragOptions) => {
  const [componentDrag, setComponentDrag] = useState<ComponentDrag>();
  // Drag handlers outlive the render that started them, so they read the latest values here.
  const latest = useRef(options);
  latest.current = options;

  const toBoardPoint = (client: Point) => {
    const { canvasRef, sheetRef, viewport } = latest.current;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || !contains(rect, client)) {
      return undefined;
    }
    const sheetRect = sheetRef.current?.getBoundingClientRect();
    if (sheetRect && contains(sheetRect, client)) {
      return undefined;
    }
    return {
      x: (client.x - rect.left - viewport.x) / viewport.zoom,
      y: (client.y - rect.top - viewport.y) / viewport.zoom,
    };
  };

  const placeComponent = (item: LibraryItem, frame: BoardFrame, point: Point) => {
    const doc = getFrameDocument(frame.id);
    const anchor = doc ? findDropAnchor(doc, point) : undefined;
    const width = Math.min(DEFAULT_COMPONENT_SIZE.width, frame.width);
    const { height } = DEFAULT_COMPONENT_SIZE;
    let componentId = "";
    updateActiveBoard((current) => {
      const result = addComponent(current, {
        anchorLabel: anchor?.label ?? "",
        anchorSelector: anchor?.selector ?? "",
        componentName: item.component.componentName,
        designSystem: item.component.designSystem,
        frameId: frame.id,
        height,
        importPath: item.component.importPath,
        refId: item.component.refId ?? "",
        storyId: item.story.storyId,
        storyName: item.story.name,
        width,
        // Keep the box inside the frame where it can.
        x: Math.round(Math.max(0, Math.min(point.x, frame.width - width))),
        y: Math.round(Math.max(0, Math.min(point.y, frame.height - height))),
      });
      componentId = result.component.id;
      return result.board;
    });
    requestAutoSize(componentId);
    latest.current.onPlaced(frame.id, componentId);
  };

  const addToSelectedFrame = (item: LibraryItem) => {
    const { board, selectedFrameId } = latest.current;
    const frame =
      board?.frames.find((candidate) => candidate.id === selectedFrameId) ??
      board?.frames[0];
    if (frame) {
      placeComponent(item, frame, {
        x: DEFAULT_COMPONENT_OFFSET,
        y: DEFAULT_COMPONENT_OFFSET,
      });
    }
  };

  const pickUpComponent = (
    item: LibraryItem,
    event: ReactPointerEvent<HTMLElement>,
  ) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    // Capturing the pointer keeps the frames' iframes from swallowing the drag.
    const element = event.currentTarget;
    const { pointerId } = event;
    element.setPointerCapture(pointerId);
    const start = { x: event.clientX, y: event.clientY };
    let moved = false;

    const hitAt = (client: Point) => {
      const point = toBoardPoint(client);
      return point ? hitFrame(latest.current.board, point) : undefined;
    };
    const onPointerMove = (moveEvent: PointerEvent) => {
      const client = { x: moveEvent.clientX, y: moveEvent.clientY };
      moved ||=
        Math.hypot(client.x - start.x, client.y - start.y) > DRAG_THRESHOLD_PX;
      if (moved) {
        setComponentDrag({ client, frameId: hitAt(client)?.frame.id, item });
      }
    };
    const stop = () => {
      element.releasePointerCapture(pointerId);
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerup", onPointerUp);
      element.removeEventListener("pointercancel", stop);
      setComponentDrag(undefined);
    };
    const onPointerUp = (upEvent: PointerEvent) => {
      stop();
      if (!moved) {
        addToSelectedFrame(item);
        return;
      }
      const hit = hitAt({ x: upEvent.clientX, y: upEvent.clientY });
      if (hit) {
        placeComponent(item, hit.frame, hit);
      }
    };
    element.addEventListener("pointermove", onPointerMove);
    element.addEventListener("pointerup", onPointerUp);
    element.addEventListener("pointercancel", stop);
  };

  return { addToSelectedFrame, componentDrag, pickUpComponent };
};
