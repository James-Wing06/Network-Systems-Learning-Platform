/* global CodeDash_API */
// biome-ignore lint/suspicious/noRedundantUseStrict: Preserve strict mode for classic browser scripts.
"use strict";

(() => {
  // Highlight the current page in the navigation bar.
  document.querySelectorAll(".nav-links a").forEach((link) => {
    if (link.getAttribute("href") === location.pathname.split("/").pop()) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });

  // Update navigation based on the authenticated session.
  async function updateNavigation() {
    if (typeof CodeDash_API === "undefined") {
      return;
    }

    const loginLink = document.querySelector(
      '.nav-links a[href="login.html"]',
    );

    const registerLink = document.querySelector(
      '.nav-links a[href="register.html"]',
    );

    try {
      await CodeDash_API.getCurrentUser();

      // Hide authentication links for signed-in users.
      if (loginLink) {
        loginLink.hidden = true;
      }

      if (registerLink) {
        registerLink.hidden = true;
      }
    } catch (error) {
      // Keep authentication links visible for guests.
      if (loginLink) {
        loginLink.hidden = false;
      }

      if (registerLink) {
        registerLink.hidden = false;
      }

      if (error.status !== 401) {
        console.warn("Unable to verify session:", error.message);
      }
    }
  }

  updateNavigation();
})();