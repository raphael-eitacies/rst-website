import { appCheckSiteKey, firebaseConfig, waitlistEnabled } from "./firebase-config.js";

const form = document.querySelector("#waitlist-form");
if (!form) {
  // The module is shared by the static page set; only the homepage has this form.
} else {
  const emailInput = form.querySelector("#waitlist-email");
  const consentInput = form.querySelector("#waitlist-consent");
  const honeypot = form.querySelector('[name="website"]');
  const submitButton = form.querySelector('button[type="submit"]');
  const status = form.querySelector("#waitlist-status");
  const removeButton = form.querySelector("#waitlist-remove");

  const setStatus = (message, kind = "info") => {
    status.textContent = message;
    status.dataset.kind = kind;
  };

  if (!waitlistEnabled || !appCheckSiteKey) {
    submitButton.disabled = true;
    emailInput.disabled = true;
    consentInput.disabled = true;
    setStatus("Signup is not open yet. We’ll enable it after the privacy notice and Firebase security setup are complete.");
  } else {
    const [appSdk, appCheckSdk, authSdk, databaseSdk] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js"),
    ]);
    const { initializeApp } = appSdk;
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = appCheckSdk;
    const { getAuth, onAuthStateChanged, signInAnonymously } = authSdk;
    const { getDatabase, ref, remove, serverTimestamp, set } = databaseSdk;
    const app = initializeApp(firebaseConfig);
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
    const auth = getAuth(app);
    const database = getDatabase(app);
    const savedUid = localStorage.getItem("rst-waitlist-uid");
    const authReady = new Promise((resolve) => {
      let unsubscribe = () => {};
      unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      });
    });

    if (savedUid) {
      removeButton.hidden = false;
      setStatus("This browser has joined the waitlist. You can remove your signup here.", "success");
    } else {
      setStatus("Your email is used only for RideShareTribe development and beta launch updates.");
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (honeypot.value) return;

      const email = emailInput.value.trim().toLowerCase();
      if (!emailInput.validity.valid || !email) {
        emailInput.setAttribute("aria-invalid", "true");
        emailInput.focus();
        setStatus("Enter a valid email address.", "error");
        return;
      }
      emailInput.removeAttribute("aria-invalid");
      if (!consentInput.checked) {
        setStatus("Please check the consent box before joining.", "error");
        consentInput.focus();
        return;
      }

      submitButton.disabled = true;
      setStatus("Adding you to the waitlist…");
      try {
        const credential = await signInAnonymously(auth);
        const uid = credential.user.uid;
        await set(ref(database, `waitlist/${uid}`), {
          email,
          consent: true,
          consentAt: serverTimestamp(),
          schemaVersion: 1,
        });
        localStorage.setItem("rst-waitlist-uid", uid);
        emailInput.value = "";
        consentInput.checked = false;
        removeButton.hidden = false;
        setStatus("You’re on the list. We’ll email you when there’s a meaningful update.", "success");
      } catch (error) {
        console.error("Waitlist signup failed:", error);
        if (error.code === "auth/operation-not-allowed") {
          setStatus("Signup is temporarily unavailable. Please try again later.", "error");
        } else if (error.code === "PERMISSION_DENIED" || error.code === "permission-denied") {
          setStatus("Signup is temporarily unavailable while the database security settings are updated. Please try again later.", "error");
        } else {
          setStatus("We couldn’t save your signup. Check your connection and try again.", "error");
        }
      } finally {
        submitButton.disabled = false;
      }
    });

    removeButton.addEventListener("click", async () => {
      removeButton.disabled = true;
      try {
        const uid = localStorage.getItem("rst-waitlist-uid");
        const user = auth.currentUser || await authReady;
        if (!uid || user?.uid !== uid) {
          setStatus("This browser session can’t verify the signup. Use the privacy contact in the notice for help.", "error");
          return;
        }
        await remove(ref(database, `waitlist/${uid}`));
        localStorage.removeItem("rst-waitlist-uid");
        removeButton.hidden = true;
        setStatus("Your waitlist signup has been removed.", "success");
      } catch (error) {
        console.error("Waitlist removal failed:", error);
        setStatus("We couldn’t remove the signup right now. Please try again later.", "error");
      } finally {
        removeButton.disabled = false;
      }
    });
  }
}
