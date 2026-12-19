import assert from "node:assert/strict";
import test from "node:test";
import { ApiRequestError, apiRequest, apiRequestBlob } from "./api-client.mjs";

test("defaults API requests to the local Strapi port", async () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalFetch = globalThis.fetch;
  let requestUrl;

  delete process.env.NEXT_PUBLIC_API_URL;
  globalThis.fetch = async (url) => {
    requestUrl = url;
    return new Response(null, { status: 204 });
  };

  try {
    assert.equal(await apiRequest("/api/health"), null);
    assert.equal(requestUrl.href, "http://localhost:1387/api/health");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiUrl !== undefined) {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
  }
});

test("sends authenticated requests to the configured backend without URL credentials", async () => {
  const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;

  process.env.NEXT_PUBLIC_API_URL = "http://127.0.0.1:1387";
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(JSON.stringify({ data: "ok" }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    const result = await apiRequest("/api/health", { token: "test-token" });

    assert.deepEqual(result, { data: "ok" });
    assert.equal(requestUrl.href, "http://127.0.0.1:1387/api/health");
    assert.equal(requestOptions.headers.get("Authorization"), "Bearer test-token");
    assert.equal(requestOptions.credentials, "include");
    assert.equal(requestOptions.cache, "no-store");
    assert.equal(requestUrl.href.includes("test-token"), false);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
  }
});

test("serializes safe scalar filters and JSON bodies", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(JSON.stringify({ data: { id: "created" } }), {
      status: 201,
      headers: { "content-type": "application/json" },
    });
  };

  try {
    await apiRequest("/api/queues", {
      method: "POST",
      query: { "pagination[pageSize]": 100 },
      json: { data: { queueTitle: "Registration" } },
    });
    assert.equal(requestUrl.searchParams.get("pagination[pageSize]"), "100");
    assert.equal(requestOptions.headers.get("Content-Type"), "application/json");
    assert.deepEqual(JSON.parse(requestOptions.body), {
      data: { queueTitle: "Registration" },
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects query-bearing and absolute paths before making a request", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    assert.fail("Invalid API paths must not make a request.");
  };

  try {
    await assert.rejects(apiRequest("/api/queues?studentNumber=123"), TypeError);
    await assert.rejects(apiRequest("https://example.test/api/queues"), TypeError);
    await assert.rejects(
      apiRequest("/api/queues", { query: { token: { leaked: true } } }),
      TypeError,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("surfaces API errors with their status and response details", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ error: { message: "Forbidden" } }), {
      status: 403,
      headers: { "content-type": "application/json" },
    });

  try {
    await assert.rejects(apiRequest("/api/queues"), (error) => {
      assert.ok(error instanceof ApiRequestError);
      assert.equal(error.status, 403);
      assert.equal(error.message, "Forbidden");
      assert.deepEqual(error.body, { error: { message: "Forbidden" } });
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("requests authorized signature bytes as an image blob", async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = url;
    requestOptions = options;
    return new Response(new Uint8Array([137, 80, 78, 71]), {
      status: 200,
      headers: { "content-type": "image/png" },
    });
  };

  try {
    const blob = await apiRequestBlob("/api/records/signatures/101", {
      token: "test-token",
      query: {
        lectureDocumentId: "lecture-1",
        studentDocumentId: "student-1",
      },
    });
    assert.equal(blob.type, "image/png");
    assert.equal(requestUrl.searchParams.get("lectureDocumentId"), "lecture-1");
    assert.equal(requestUrl.searchParams.get("studentDocumentId"), "student-1");
    assert.equal(requestOptions.headers.get("Accept"), "image/*");
    assert.equal(requestOptions.headers.get("Authorization"), "Bearer test-token");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
