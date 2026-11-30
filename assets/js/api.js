// biome-ignore lint/suspicious/noRedundantUseStrict: Preserve strict mode for classic browser scripts.
"use strict";

// Handles communication between the frontend and Express backend.
globalThis.CodeDash_API = {
  enabled: true,
  endpoint: "/api/submissions",

  // Shared function for API requests.
  async request(endpoint, method = "GET", body = null) {
    const options = {
      method,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (body !== null) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(endpoint, options);

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error("The server returned an invalid response.");
    }

    if (!response.ok || data.success === false) {
      const error = new Error(
        data.message ||
        data.error ||
        `Server error (${response.status}).`,
      );

      error.status = response.status;
      throw error;
    }

    return data;
  },

  // Create a new user account.
  async register(username, email, password, confirmPassword) {
    return this.request("/api/auth/register", "POST", {
      username,
      email,
      password,
      confirmPassword,
    });
  },

  // Log into an existing account.
  async login(email, password) {
    return this.request("/api/auth/login", "POST", {
      email,
      password,
    });
  },

  // Retrieve the currently logged-in user.
  async getCurrentUser() {
    return this.request("/api/auth/me");
  },

  // End the current login session.
  async logout() {
    return this.request("/api/auth/logout", "POST");
  },

  // Delete the current user's account.
  async deleteAccount(password) {
    return this.request("/api/auth/account", "DELETE", {
      password,
    });
  },

  // Retrieve all available questions.
  async getQuestions() {
    return this.request("/api/questions");
  },

  // Retrieve a specific question.
  async getQuestion(questionId) {
    return this.request(
      `/api/questions/${encodeURIComponent(questionId)}`,
    );
  },

  // Retrieve the current user's submission history.
  async getSubmissions() {
    return this.request("/api/submissions/me");
  },

  // Submit a solution for automated grading.
  async submitSolution(questionId, language, code, mode = "submit") {
    if (!this.enabled) {
      throw new Error("Grading backend is currently disabled.");
    }

    if (!code || !code.trim()) {
      throw new Error("Please enter your solution before submitting");
    }

    return this.request(this.endpoint, "POST", {
      questionId,
      language,
      code,
      mode,
    });
  },
};