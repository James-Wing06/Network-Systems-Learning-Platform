/* global CodeDashValidation */
// biome-ignore lint/suspicious/noRedundantUseStrict: Preserve strict mode for classic browser scripts.
"use strict";

const form = document.querySelector("#login-form, #register-form");
const message = document.querySelector("#form-message");
if (form && message) {
  // Send request and wait for responce
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = form.querySelector("#email"). value.trim();
    const password = form.querySelector("#password").value;
    const isRegistration = form.id === "register-form";
    const error = isRegistration
      ? CodeDashValidation.validateRegistration(
          form.querySelector("#username").value.trim(),
          email,
          password,
          form.querySelector("#confirm").value,
        )
      : CodeDashValidation.validateLogin(email, password);

      // Form validation Failed
      if(error) {
        message.className = "notice error";
        message.textContent = error;
        return;
      }

      // Send to 
      let endPoint;
      if(isRegistration) {
        endPoint = "/api/auth/register"; // username email pasword confirmagain 
      }else{
        endPoint = "/api/auth/login"; // email password 
      }

      // Send what 
      let requestBody;

      if (isRegistration) {
        requestBody = {
        username: form.querySelector("#username").value.trim(),
        email: email,
        password: password,
        confirmPassword: form.querySelector("#confirm").value
      };
      } else {
        requestBody = {
        email: email,
        password: password
      };
    }

    const response = await fetch(
    endPoint, 
    {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    // request body
    body: JSON.stringify(requestBody)
    });

    const data = await response.json();
  });
}
