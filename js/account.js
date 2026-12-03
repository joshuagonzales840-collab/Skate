(function () {
  "use strict";
  const message = document.getElementById("account-message");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const resendVerification = document.getElementById("resend-verification");

  function showMessage(text, success) {
    message.textContent = text;
    message.classList.toggle("is-success", Boolean(success));
  }

  function signInError(error) {
    if (error.code === "auth/invalid-credential" ||
        error.code === "auth/user-not-found" ||
        error.code === "auth/wrong-password") {
      return "Email or password is incorrect. The store admin signs in with order@intern7zsa.net, not Admin@gmail.com.";
    }
    if (error.code === "auth/too-many-requests") {
      return "Too many sign-in attempts. Wait a few minutes, then try again or reset your password.";
    }
    return error.message || "Sign-in failed.";
  }

  function setAccountView(view) {
    const register = view === "register";
    document.getElementById("login-panel").hidden = register;
    document.getElementById("register-panel").hidden = !register;
    document.getElementById("login-tab").classList.toggle("is-active", !register);
    document.getElementById("register-tab").classList.toggle("is-active", register);
    document.getElementById("login-tab").setAttribute("aria-selected", String(!register));
    document.getElementById("register-tab").setAttribute("aria-selected", String(register));
    history.replaceState(null, "", register ? "#register" : "#login");
  }

  document.querySelectorAll("[data-account-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      setAccountView(tab.dataset.accountTab);
      showMessage("");
    });
  });
  setAccountView(window.location.hash === "#register" ? "register" : "login");

  function onReady(callback) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", callback, { once: true });
    else callback();
  }

  onReady(async () => {
    try {
      const api = window.shopFirebase;
      if (!api) throw new Error("Firebase did not initialize. Check js/firebase.js and your Firebase project settings.");
      api.onAuthStateChanged(async (user) => {
        resendVerification.hidden = !user || !api.isAdmin(user) || user.emailVerified;
        if (!user) return;
        if (api.isAdmin(user) && !user.emailVerified) {
          showMessage("Signed in as " + user.email + ", but Firebase still reports the email as unverified. Resend a fresh verification link below.", false);
          return;
        }
        showMessage("Signed in as " + (user.displayName || user.email) + ".", true);
      });

      loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const button = loginForm.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
          const values = Object.fromEntries(new FormData(loginForm));
          const user = await api.login(values.email.trim().toLowerCase(), values.password);
          await user.reload();
          showMessage("Signed in. Redirecting…", true);
          setTimeout(() => window.location.href = api.isAdmin(user) ? "admin-dashboard.html" : "check-out.html", 500);
        } catch (error) {
          showMessage(signInError(error), false);
        } finally {
          button.disabled = false;
        }
      });

      document.getElementById("reset-password").addEventListener("click", async (event) => {
        const button = event.currentTarget;
        const email = document.getElementById("login-email").value.trim().toLowerCase();
        if (!email) {
          showMessage("Enter your Firebase account email first. For store admin, use order@intern7zsa.net.", false);
          document.getElementById("login-email").focus();
          return;
        }
        button.disabled = true;
        try {
          await api.resetPassword(email);
          showMessage("If an account exists for " + email + ", Firebase has sent a password-reset link. Check your inbox and spam folder.", true);
        } catch (error) {
          showMessage(error.message || "Could not send the password-reset email.", false);
        } finally {
          button.disabled = false;
        }
      });

      resendVerification.addEventListener("click", async () => {
        resendVerification.disabled = true;
        try {
          await api.sendVerificationEmail();
          showMessage("A new verification email was requested for " + api.currentUser.email + ". Use the newest link, then sign out and back in.", true);
        } catch (error) {
          showMessage(error.message || "Could not send a verification email.", false);
        } finally {
          resendVerification.disabled = false;
        }
      });

      registerForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const button = registerForm.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
          const values = Object.fromEntries(new FormData(registerForm));
          const result = await api.register(values.name.trim(), values.email.trim().toLowerCase(), values.password);
          if (api.isAdmin(result.user)) {
            showMessage(result.verificationError
              ? "Account created, but verification email failed: " + result.verificationError
              : "Admin account created. Verify the email, then sign out and sign in again to enable admin access.", !result.verificationError);
            return;
          }
          showMessage("Account created and signed in.", true);
          setTimeout(() => window.location.href = "check-out.html", 700);
        } catch (error) {
          showMessage(error.message || "Account creation failed.", false);
        } finally {
          button.disabled = false;
        }
      });
    } catch (error) {
      showMessage(error.message || "Firebase is not available.", false);
    }
  });
})();
