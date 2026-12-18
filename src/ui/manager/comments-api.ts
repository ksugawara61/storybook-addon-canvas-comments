import {
  API_HEADERS,
  getApiPath,
  getReviewApiPath,
} from "../../domain/shared/constants.ts";
import type {
  CanvasComment,
  CanvasCommentStatus,
  ReviewState,
  ReviewStatus,
} from "../../domain/shared/types.ts";

const JSON_HEADERS = { ...API_HEADERS, "content-type": "application/json" };

const commentUrl = (id: string): string =>
  `${getApiPath()}/${encodeURIComponent(id)}`;

/** A Cloudflare Pages SPA fallback answers static builds with HTML instead of JSON. */
const isJson = (response: Response): boolean =>
  (response.headers.get("content-type") ?? "").includes("application/json");

const readJson = async <T>(response: Response, failure: string): Promise<T> => {
  if (!response.ok) {
    throw new Error(`${failure}: ${response.status}`);
  }
  return (await response.json()) as T;
};

/** Undefined when the review API is unavailable, such as in a static build without the dev server. */
export const fetchReviewState = async (): Promise<ReviewState | undefined> => {
  try {
    const response = await fetch(getReviewApiPath(), { headers: API_HEADERS });
    return response.ok && isJson(response)
      ? ((await response.json()) as ReviewState)
      : undefined;
  } catch {
    return undefined;
  }
};

export const postReviewStatus = async (
  status: ReviewStatus,
): Promise<ReviewState> => {
  const action = status === "completed" ? "complete" : "reopen";
  const response = await fetch(getReviewApiPath(), {
    body: JSON.stringify({ status }),
    headers: JSON_HEADERS,
    method: "POST",
  });
  return readJson<ReviewState>(response, `Failed to ${action} review`);
};

/** Undefined when the API answers with something other than JSON. */
export const fetchComments = async (): Promise<CanvasComment[] | undefined> => {
  const response = await fetch(getApiPath(), { headers: API_HEADERS });
  if (response.ok && !isJson(response)) {
    return undefined;
  }
  return readJson<CanvasComment[]>(response, "Failed to load comments");
};

export const patchCommentStatus = async (
  id: string,
  status: CanvasCommentStatus,
): Promise<CanvasComment> => {
  const response = await fetch(commentUrl(id), {
    body: JSON.stringify({ status }),
    headers: JSON_HEADERS,
    method: "PATCH",
  });
  return readJson<CanvasComment>(response, "Failed to update status");
};

export const postReviewerReply = async (
  id: string,
  body: string,
): Promise<CanvasComment> => {
  const response = await fetch(`${commentUrl(id)}/replies`, {
    body: JSON.stringify({ author: "reviewer", body }),
    headers: JSON_HEADERS,
    method: "POST",
  });
  return readJson<CanvasComment>(response, "Failed to add reply");
};

export const deleteCommentById = async (id: string): Promise<CanvasComment> => {
  const response = await fetch(commentUrl(id), {
    headers: API_HEADERS,
    method: "DELETE",
  });
  return readJson<CanvasComment>(response, "Failed to delete comment");
};

export const deleteResolvedComments = async (): Promise<CanvasComment[]> => {
  const response = await fetch(`${getApiPath()}?status=resolved`, {
    headers: API_HEADERS,
    method: "DELETE",
  });
  return readJson<CanvasComment[]>(
    response,
    "Failed to delete resolved comments",
  );
};
