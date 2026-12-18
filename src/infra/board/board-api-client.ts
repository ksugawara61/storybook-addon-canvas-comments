import { API_HEADERS } from "../../domain/shared/constants.ts";
import { parseReviewState } from "../../domain/comment/review-schema.ts";
import {
  type AccessEnv,
  accessHeadersFromEnv,
} from "../storage/api-client.ts";
import type { InstructionItem } from "../../domain/board/board-items.ts";
import { parseBoardFile } from "../../domain/board/board-schema.ts";
import type { BoardSource } from "../../domain/board/board-source.ts";

/**
 * The board URL for an `--api-url`: the comments URL the other CLIs take
 * (`.../<app>/comments`) or the board URL itself (`.../<app>/board`).
 */
export const toBoardApiUrl = (apiUrl: string): string => {
  const url = apiUrl.replace(/\/+$/, "");
  if (url.endsWith("/board")) {
    return url;
  }
  if (url.endsWith("/comments")) {
    return url.replace(/\/comments$/, "/board");
  }
  throw new Error(
    `--api-url must end with /comments or /board, got "${apiUrl}".`,
  );
};

/**
 * Reads and writes the board through a hosted canvas-comments API over HTTP.
 * @param apiUrl e.g. `https://example.pages.dev/api/canvas-comments/curio/comments`
 * @param env Source of the Cloudflare Access service token. Defaults to `process.env`.
 */
export const createBoardApiClient = (
  apiUrl: string,
  env: AccessEnv = process.env,
): BoardSource => {
  const location = toBoardApiUrl(apiUrl);
  const headers = { ...API_HEADERS, ...accessHeadersFromEnv(env) };

  const request = async (
    url: string,
    method = "GET",
    body?: unknown,
  ): Promise<unknown> => {
    const response = await fetch(url, {
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      headers:
        body === undefined
          ? headers
          : { ...headers, "content-type": "application/json" },
      method,
    });
    const contentType = response.headers.get("content-type") ?? "";

    if (!response.ok) {
      throw new Error(
        `${method} ${url} failed: ${response.status} ${await response.text()}`,
      );
    }

    // A login page (Cloudflare Access) or an SPA fallback answers 200 with HTML.
    if (!contentType.includes("application/json")) {
      throw new Error(
        `${method} ${url} did not return JSON (content-type: ${contentType || "none"}). ` +
          "Check the URL, that the Pages Functions are deployed, and the Cloudflare Access service token.",
      );
    }

    return response.json();
  };

  return {
    location,
    readFile: async () => parseBoardFile(await request(location)),
    readReview: async () =>
      parseReviewState(await request(`${location}/review`)),
    writeReview: async (status) =>
      parseReviewState(
        await request(`${location}/review`, "POST", { status }),
      ),
    resolve: async (ids) => {
      const { resolved } = (await request(
        `${location}/resolve`,
        "POST",
        ids ? { ids: [...ids] } : { all: true },
      )) as { resolved: InstructionItem[] };
      return resolved;
    },
  };
};
