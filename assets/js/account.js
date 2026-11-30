/* global CodeDash_API */
// biome-ignore lint/suspicious/noRedundantUseStrict: Preserve strict mode for classic browser scripts.
"use strict";

(() => {
  const message = document.getElementById("account-message");
  const profile = document.getElementById("profile-details");
  const username = document.getElementById("profile-username");
  const email = document.getElementById("profile-email");
  const guestActions = document.getElementById("guest-actions");

  const logoutButton = document.getElementById("logout-button");

  const deletePanel = document.getElementById("delete-panel");
  const deleteForm = document.getElementById("delete-account-form");
  const deletePassword = document.getElementById("delete-password");
  const deleteButton = document.getElementById("delete-account-button");
  const deleteMessage = document.getElementById("delete-message");

  // Retrieve the authenticated user's profile.
  async function loadAccount() {
    try {
      const response = await CodeDash_API.getCurrentUser();

      username.textContent = response.user.username;
      email.textContent = response.user.email;

      profile.hidden = false;
      deletePanel.hidden = false;
      guestActions.hidden = true;

      message.className = "notice";
      message.textContent = "You are currently signed in.";
    } catch (error) {
      profile.hidden = true;
      deletePanel.hidden = true;

      if (error.status === 401) {
        guestActions.hidden = false;

        message.className = "notice";
        message.textContent = "Please log in to manage your account.";
      } else {
        guestActions.hidden = true;

        message.className = "notice error";
        message.textContent = error.message;
      }
    }
  }

  // End the authenticated session.
  logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    deleteButton.disabled = true;

    message.className = "notice";
    message.textContent = "Logging out...";

    try {
      await CodeDash_API.logout();

      globalThis.location.href = "login.html";
    } catch (error) {
      message.className = "notice error";
      message.textContent = error.message;
    } finally {
      logoutButton.disabled = false;
      deleteButton.disabled = false;
    }
  });

  // Permanently delete the authenticated user's account.
  deleteForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const password = deletePassword.value;

    if (!password) {
      deleteMessage.className = "notice error";
      deleteMessage.textContent = "Please enter your password.";
      return;
    }

    const confirmed = globalThis.confirm(
      "Are you sure you want to permanently delete your account and submission history? This cannot be undone.",
    );

    if (!confirmed) {
      return;
    }

    deleteButton.disabled = true;
    logoutButton.disabled = true;

    deleteMessage.className = "notice";
    deleteMessage.textContent = "Deleting account...";

    try {
      await CodeDash_API.deleteAccount(password);

      deleteForm.reset();

      globalThis.location.href = "register.html";
    } catch (error) {
      deleteMessage.className = "notice error";
      deleteMessage.textContent = error.message;
    } finally {
      deleteButton.disabled = false;
      logoutButton.disabled = false;
    }
  });

  loadAccount();
})();
