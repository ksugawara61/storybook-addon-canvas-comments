import {
  buildSelector,
  describeElement,
  findTargetRoot,
  pickTarget,
} from "../element-selector.ts";
import { findStoryRoot } from "./element-editor.ts";

// The documents of the frames' iframes, so a component dropped on a frame can find the element under it.
const documents = new Map<string, Document>();

export const setFrameDocument = (frameId: string, doc: Document | null): void => {
  if (doc) {
    documents.set(frameId, doc);
  } else {
    documents.delete(frameId);
  }
};

export const getFrameDocument = (frameId: string): Document | undefined =>
  documents.get(frameId);

export type DropAnchor = { label: string; selector: string };

/** The element at a point in the frame (its CSS px), described like an element instruction. */
export const findDropAnchor = (
  doc: Document,
  point: { x: number; y: number },
): DropAnchor | undefined => {
  const element = doc.elementFromPoint(point.x, point.y);
  // Elements in a portal on `body` (an open dialog) are outside the story root but still part of the story.
  const root = element ? findTargetRoot(element, findStoryRoot(doc)) : undefined;
  if (!element || !root || element === root) {
    return undefined;
  }
  const target = pickTarget(element, root, { parent: false });
  return target
    ? { label: describeElement(target), selector: buildSelector(target, root) }
    : undefined;
};
