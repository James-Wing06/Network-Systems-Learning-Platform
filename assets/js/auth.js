/* global CodeDashValidation, CodeDash_API */
// biome-ignore lint/suspicious/noRedundantUseStrict: Preserve strict mode for classic browser scripts.
"use strict";

const form = document.querySelector("#login-form, #register-form");
const message = document.querySelector("#form-message");

if (form && message) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = form.querySelector("#email").value.trim();
    const password = form.querySelector("#password").value;
    const isRegistration = form.id === "register-form";
    const submitButton = form.querySelector("button[type='submit']");

    const username = isRegistration
      ? form.querySelector("#username").value.trim()
      : "";

    const confirmPassword = isRegistration
      ? form.querySelector("#confirm").value
      : "";

    // Validate the form before contacting the backend.
    const error = isRegistration
      ? CodeDashValidation.validateRegistration(
          username,
          email,
          password,
          confirmPassword,
        )
      : CodeDashValidation.validateLogin(email, password);

    if (error) {
      message.className = "notice error";
      message.textContent = error;
      return;
    }

    // Prevent duplicate requests while processing.
    submitButton.disabled = true;
    message.className = "notice";
    message.textContent = isRegistration
      ? "Creating account..."
      : "Logging in...";

    try {
      if (isRegistration) {
        const result = await CodeDash_API.register(
          username,
          email,
          password,
          confirmPassword,
        );

        message.textContent = result.message;
        form.reset();

        // Registration does not automatically log in the user.
        globalThis.location.href = "login.html";
      } else {
        const result = await CodeDash_API.login(email, password);

        message.textContent = result.message;

        // Redirect authenticated users to the dashboard.
        globalThis.location.href = "dashboard.html";
      }
    } catch (error) {
      message.className = "notice error";
      message.textContent = error.message;
    } finally {
      submitButton.disabled = false;
    }
  });
}
