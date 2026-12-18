import { API_HEADERS } from "../../domain/shared/constants.ts";
import type {
  CanvasComment,
  CanvasCommentReplyAuthor,
  CanvasCommentStatus,
  ReviewState,
  ReviewStatus,
} from "../../domain/shared/types.ts";

export type AccessEnv = Record<string, string | undefined>;

/**
 * Cloudflare Access service token headers, taken from `CF_ACCESS_CLIENT_ID` and
 * `CF_ACCESS_CLIENT_SECRET`. Empty when neither is set.
 */
export const accessHeadersFromEnv = (
  env: AccessEnv = process.env,
): Record<string, string> => {
  const id = env.CF_ACCESS_CLIENT_ID ?? "";
  const secret = env.CF_ACCESS_CLIENT_SECRET ?? "";

  if (!id && !secret) {
    return {};
  }

  if (!id || !secret) {
    throw new Error(
      "Set both CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET, or neither.",
    );
  }

  return { "CF-Access-Client-Id": id, "CF-Access-Client-Secret": secret };
};

/** Reads and writes comments through a hosted canvas-comments API over HTTP. */
export type ApiClient = {
  list(): Promise<CanvasComment[]>;
  updateStatus(id: string, status: CanvasCommentStatus): Promise<CanvasComment>;
  reply(
    id: string,
    reply: { author: CanvasCommentReplyAuthor; body: string },
  ): Promise<CanvasComment>;
  readReview(): Promise<ReviewState>;
  writeReview(status: ReviewStatus): Promise<ReviewState>;
};

/**
 * @param apiUrl e.g. `https://example.pages.dev/api/canvas-comments/curio/comments`
 * @param env Source of the Cloudflare Access service token. Defaults to `process.env`.
 */
export const createApiClient = (
  apiUrl: string,
  env: AccessEnv = process.env,
): ApiClient => {
  const headers = { ...API_HEADERS, ...accessHeadersFromEnv(env) };
  const commentsUrl = apiUrl.replace(/\/+$/, "");

  if (!commentsUrl.endsWith("/comments")) {
    throw new Error(`--api-url must end with /comments, got "${apiUrl}".`);
  }

  const reviewUrl = commentsUrl.replace(/\/comments$/, "/review");

  const request = async <T>(url: string, init: RequestInit = {}): Promise<T> => {
    const response = await fetch(url, {
      ...init,
      headers: init.headers ?? headers,
    });

    if (!response.ok) {
      throw new Error(
        `${init.method ?? "GET"} ${url} failed: ${response.status} ${await response.text()}`,
      );
    }

    return (await response.json()) as T;
  };

  const send = <T>(url: string, method: string, body: unknown): Promise<T> =>
    request<T>(url, {
      body: JSON.stringify(body),
      headers: { ...headers, "content-type": "application/json" },
      method,
    });

  return {
    list: () => request<CanvasComment[]>(commentsUrl),
    updateStatus: (id, status) =>
      send<CanvasComment>(
        `${commentsUrl}/${encodeURIComponent(id)}`,
        "PATCH",
        { status },
      ),
    reply: (id, reply) =>
      send<CanvasComment>(
        `${commentsUrl}/${encodeURIComponent(id)}/replies`,
        "POST",
        reply,
      ),
    readReview: () => request<ReviewState>(reviewUrl),
    writeReview: (status) =>
      send<ReviewState>(reviewUrl, "POST", { status }),
  };
};
