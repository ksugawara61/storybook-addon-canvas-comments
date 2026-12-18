import { useEffect, useRef } from "react";
import { OVERLAY_ATTRIBUTE } from "../../domain/shared/constants.ts";
import type { ElementEdit } from "../../domain/board/board-schema.ts";
import { upsertElementEdit } from "../../domain/board/board-state.ts";
import {
  applyEdits,
  attachElementEditor,
  type ElementTarget,
} from "./element-editor.ts";
import { updateActiveBoard } from "./store.ts";

const OVERLAY_SELECTOR = `[${OVERLAY_ATTRIBUTE}]`;

const isOverlayNode = (node: Node): boolean =>
  node.nodeType === Node.ELEMENT_NODE &&
  (node as Element).closest(OVERLAY_SELECTOR) !== null;

// The addon's own overlays (the pins drawn by applyEdits) must not re-trigger it, or it would loop.
const isOverlayMutation = (mutation: MutationRecord): boolean => {
  const target =
    mutation.target.nodeType === Node.ELEMENT_NODE
      ? (mutation.target as Element)
      : mutation.target.parentElement;
  if (target?.closest(OVERLAY_SELECTOR)) {
    return true;
  }
  const nodes = [...mutation.addedNodes, ...mutation.removedNodes];
  return nodes.length > 0 && nodes.every(isOverlayNode);
};

export const useAppliedEdits = (
  doc: Document | null,
  edits: ElementEdit[],
  selectedEditId: string | undefined,
): void => {
  useEffect(() => {
    if (!doc) {
      return undefined;
    }
    let frameRequest = 0;
    const run = () => {
      cancelAnimationFrame(frameRequest);
      frameRequest = requestAnimationFrame(() => {
        applyEdits(doc, edits, selectedEditId);
      });
    };
    run();
    // The story renders asynchronously after the iframe loads, so re-apply on every render.
    // Observe `body` rather than the story root, so a dialog opened in a portal is followed too.
    const observer = new MutationObserver((mutations) => {
      if (!mutations.every(isOverlayMutation)) {
        run();
      }
    });
    observer.observe(doc.body, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    doc.addEventListener("scroll", run, true);
    doc.defaultView?.addEventListener("resize", run);
    return () => {
      cancelAnimationFrame(frameRequest);
      observer.disconnect();
      doc.removeEventListener("scroll", run, true);
      doc.defaultView?.removeEventListener("resize", run);
    };
  }, [doc, edits, selectedEditId]);
};

type ElementEditorOptions = {
  doc: Document | null;
  edits: ElementEdit[];
  enabled: boolean;
  frameId: string;
  onSelectEdit: (editId: string) => void;
};

export const useElementEditor = ({
  doc,
  edits,
  enabled,
  frameId,
  onSelectEdit,
}: ElementEditorOptions): void => {
  // The parent passes new values on every render; read them through a ref so the editor is not re-attached.
  const latest = useRef({ edits, onSelectEdit });
  latest.current = { edits, onSelectEdit };

  useEffect(() => {
    if (!doc || !enabled) {
      return undefined;
    }
    const recordEdit = (
      target: ElementTarget,
      delta: { dx: number; dy: number },
    ) => {
      let editId = "";
      updateActiveBoard((board) => {
        const result = upsertElementEdit(board, { ...target, frameId }, delta);
        editId = result.edit.id;
        return result.board;
      });
      latest.current.onSelectEdit(editId);
    };
    return attachElementEditor(doc, {
      currentOffset: (selector) => {
        const edit = latest.current.edits.find(
          (item) => item.selector === selector,
        );
        return { dx: edit?.dx ?? 0, dy: edit?.dy ?? 0 };
      },
      onMove: recordEdit,
      onSelect: (target) => recordEdit(target, { dx: 0, dy: 0 }),
    });
  }, [doc, enabled, frameId]);
};
