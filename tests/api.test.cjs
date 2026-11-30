"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

require("../assets/js/api.js");

const api = globalThis.CodeDash_API;

// Simulate an API response without connecting to the real server.
function mockResponse(t, data, status = 200) {
  return t.mock.method(globalThis, "fetch", async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  }));
}

test("login sends the correct endpoint and credentials", async (t) => {
  const fetchMock = mockResponse(t, { success: true });

  await api.login("user@example.com", "example-pass");

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/auth/login");
  assert.equal(options.method, "POST");
  assert.equal(options.credentials, "same-origin");
  assert.equal(options.headers["Content-Type"], "application/json");

  assert.deepEqual(JSON.parse(options.body), {
    email: "user@example.com",
    password: "example-pass",
  });
});

test("registration sends all required account fields", async (t) => {
  const fetchMock = mockResponse(t, { success: true }, 201);

  await api.register("alex", "alex@example.com", "12345678", "12345678");

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/auth/register");
  assert.equal(options.method, "POST");

  assert.deepEqual(JSON.parse(options.body), {
    username: "alex",
    email: "alex@example.com",
    password: "12345678",
    confirmPassword: "12345678",
  });
});

test("current user request retrieves session information", async (t) => {
  const data = {
    success: true,
    user: {
      user_id: 1,
      username: "alex",
      email: "alex@example.com",
    },
  };

  const fetchMock = mockResponse(t, data);

  assert.deepEqual(await api.getCurrentUser(), data);

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/auth/me");
  assert.equal(options.method, "GET");
  assert.equal(options.body, undefined);
});

test("unauthenticated requests preserve HTTP status", async (t) => {
  mockResponse(
    t,
    {
      success: false,
      message: "Not authenticated.",
    },
    401,
  );

  await assert.rejects(api.getCurrentUser(), {
    message: "Not authenticated.",
    status: 401,
  });
});

test("logout sends a POST request", async (t) => {
  const fetchMock = mockResponse(t, { success: true });

  await api.logout();

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/auth/logout");
  assert.equal(options.method, "POST");
});

test("account deletion sends the confirmation password", async (t) => {
  const fetchMock = mockResponse(t, { success: true });

  await api.deleteAccount("12345678");

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/auth/account");
  assert.equal(options.method, "DELETE");

  assert.deepEqual(JSON.parse(options.body), {
    password: "12345678",
  });
});

test("questions are retrieved from the backend", async (t) => {
  const data = {
    success: true,
    questions: [{ id: "1", title: "IPv4 Addressing" }],
  };

  const fetchMock = mockResponse(t, data);

  assert.deepEqual(await api.getQuestions(), data);

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/questions");
  assert.equal(options.method, "GET");
});

test("individual question IDs are safely encoded", async (t) => {
  const fetchMock = mockResponse(t, { success: true });

  await api.getQuestion("1/2");

  const [url] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/questions/1%2F2");
});

test("submission history uses the current user endpoint", async (t) => {
  const fetchMock = mockResponse(t, {
    success: true,
    submissions: [],
  });

  await api.getSubmissions();

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/submissions/me");
  assert.equal(options.method, "GET");
});

test("run mode sends a practice evaluation request", async (t) => {
  const fetchMock = mockResponse(t, { success: true });

  await api.submitSolution("1", "71", "print(42)", "run");

  const [url, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(url, "/api/submissions");
  assert.equal(options.method, "POST");

  assert.deepEqual(JSON.parse(options.body), {
    questionId: "1",
    language: "71",
    code: "print(42)",
    mode: "run",
  });
});

test("submit mode is used by default", async (t) => {
  const fetchMock = mockResponse(t, { success: true });

  await api.submitSolution("1", "71", "print(42)");

  const [, options] = fetchMock.mock.calls[0].arguments;

  assert.equal(JSON.parse(options.body).mode, "submit");
});

test("empty and whitespace-only solutions are rejected", async (t) => {
  const fetchMock = mockResponse(t, { success: true });

  await assert.rejects(
    api.submitSolution("1", "71", ""),
    /Please enter your solution/,
  );

  await assert.rejects(
    api.submitSolution("1", "71", "   "),
    /Please enter your solution/,
  );

  assert.equal(fetchMock.mock.calls.length, 0);
});

test("server errors are reported to the frontend", async (t) => {
  mockResponse(
    t,
    {
      success: false,
      message: "Database unavailable.",
    },
    500,
  );

  await assert.rejects(api.getQuestions(), {
    message: "Database unavailable.",
    status: 500,
  });
});

test("unsuccessful API responses are rejected", async (t) => {
  mockResponse(t, {
    success: false,
    message: "Request failed.",
  });

  await assert.rejects(api.getQuestions(), /Request failed/);
});

test("invalid JSON responses are handled", async (t) => {
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new SyntaxError("Invalid JSON");
    },
  }));

  await assert.rejects(
    api.getQuestions(),
    /The server returned an invalid response/,
  );
});
