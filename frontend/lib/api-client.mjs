const DEFAULT_API_URL = "http://localhost:1387";

export class ApiRequestError extends Error {
  constructor(message, status, body) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
    this.body = body;
  }
}

function createApiUrl(path) {
  if (
    typeof path !== "string" ||
    !path.startsWith("/api/") ||
    path.includes("?") ||
    path.includes("#")
  ) {
    throw new TypeError("API paths must be relative /api/ paths without query or fragment data.");
  }

  const baseUrl = new URL(process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL);
  if (baseUrl.protocol !== "http:" && baseUrl.protocol !== "https:") {
    throw new TypeError("NEXT_PUBLIC_API_URL must use HTTP or HTTPS.");
  }

  const url = new URL(path, baseUrl);
  if (url.origin !== baseUrl.origin) {
    throw new TypeError("API requests must stay on the configured backend origin.");
  }

  return url;
}

async function readResponseBody(response) {
  if (response.status === 204) {
    return null;
  }

  if (response.headers.get("content-type")?.includes("application/json")) {
    try {
      return await response.json();
    } catch (error) {
      throw new ApiRequestError(
        "The API returned an invalid JSON response.",
        response.status,
        error,
      );
    }
  }

  return response.text();
}

function getErrorMessage(body, status) {
  if (body && typeof body === "object") {
    const message = body.error?.message ?? body.message;
    if (typeof message === "string" && message.length > 0) {
      return message;
    }
  }

  return `API request failed with status ${status}.`;
}

export async function apiRequest(path, { token, headers, ...options } = {}) {
  const url = createApiUrl(path);
  const { query, json, body, ...fetchOptions } = options;
  if (query !== undefined) {
    if (!query || typeof query !== "object" || Array.isArray(query)) {
      throw new TypeError("API query parameters must be an object.");
    }
    for (const [key, value] of Object.entries(query)) {
      if (
        !/^[A-Za-z0-9_\[\].-]+$/.test(key) ||
        (typeof value !== "string" &&
          typeof value !== "number" &&
          typeof value !== "boolean")
      ) {
        throw new TypeError("API query parameters must use safe string keys and scalar values.");
      }
      url.searchParams.set(key, String(value));
    }
  }

  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  let requestBody = body;
  if (json !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(json);
  }

  const response = await fetch(url, {
    ...fetchOptions,
    ...(requestBody === undefined ? {} : { body: requestBody }),
    headers: requestHeaders,
    credentials: "include",
    cache: "no-store",
  });
  const responseBody = await readResponseBody(response);

  if (!response.ok) {
    throw new ApiRequestError(
      getErrorMessage(responseBody, response.status),
      response.status,
      responseBody,
    );
  }

  return responseBody;
}

export async function apiRequestBlob(path, { token, headers, ...options } = {}) {
  const url = createApiUrl(path);
  const { query, ...fetchOptions } = options;
  if (query !== undefined) {
    if (!query || typeof query !== "object" || Array.isArray(query)) {
      throw new TypeError("API query parameters must be an object.");
    }
    for (const [key, value] of Object.entries(query)) {
      if (
        !/^[A-Za-z0-9_\[\].-]+$/.test(key) ||
        (typeof value !== "string" &&
          typeof value !== "number" &&
          typeof value !== "boolean")
      ) {
        throw new TypeError("API query parameters must use safe string keys and scalar values.");
      }
      url.searchParams.set(key, String(value));
    }
  }
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "image/*");
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url, {
    ...fetchOptions,
    headers: requestHeaders,
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await readResponseBody(response);
    throw new ApiRequestError(getErrorMessage(body, response.status), response.status, body);
  }
  return response.blob();
}
