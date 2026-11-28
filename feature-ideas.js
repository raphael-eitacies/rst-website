import { appCheckSiteKey, featureIdeasEnabled, firebaseConfig } from "./firebase-config.js";

const form = document.querySelector("#feature-idea-form");
if (form) {
  const categoryInput = form.querySelector("#idea-category");
  const ideaInput = form.querySelector("#idea-description");
  const consentInput = form.querySelector("#idea-consent");
  const honeypot = form.querySelector('[name="company"]');
  const submitButton = form.querySelector('button[type="submit"]');
  const status = form.querySelector("#idea-form-status");
  const characterCount = form.querySelector("#idea-character-count");

  const setStatus = (message, kind = "info") => {
    status.textContent = message;
    status.dataset.kind = kind;
  };

  ideaInput.addEventListener("input", () => {
    characterCount.textContent = ideaInput.value.length + " / 800";
  });

  if (!featureIdeasEnabled || !appCheckSiteKey) {
    submitButton.disabled = true;
    categoryInput.disabled = true;
    ideaInput.disabled = true;
    consentInput.disabled = true;
    setStatus("Idea submissions are opening soon. Please check back shortly.");
  } else {
    const [appSdk, appCheckSdk, authSdk, functionSdk] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js"),
    ]);
    const { initializeApp } = appSdk;
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } = appCheckSdk;
    const { getAuth, onAuthStateChanged, signInAnonymously } = authSdk;
    const { getFunctions, httpsCallable } = functionSdk;

    const app = initializeApp(firebaseConfig);
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
    const auth = getAuth(app);
    const functions = getFunctions(app, "asia-southeast1");
    const submitFeatureIdea = httpsCallable(functions, "submitFeatureIdea");
    const authReady = new Promise((resolve) => {
      let unsubscribe = () => {};
      unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      });
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (honeypot.value) return;

      const idea = ideaInput.value.trim();
      if (!categoryInput.value) {
        setStatus("Choose the topic closest to your idea.", "error");
        categoryInput.focus();
        return;
      }
      if (idea.length < 20 || idea.length > 800) {
        setStatus("Please describe your idea in 20 to 800 characters.", "error");
        ideaInput.focus();
        return;
      }
      if (!consentInput.checked) {
        setStatus("Please confirm that we can review your idea for product planning.", "error");
        consentInput.focus();
        return;
      }

      submitButton.disabled = true;
      setStatus("Sending your idea…");
      try {
        let user = auth.currentUser || await authReady;
        if (!user) user = (await signInAnonymously(auth)).user;
        if (!user.isAnonymous) throw new Error("anonymous-auth-required");

        await submitFeatureIdea({
          category: categoryInput.value,
          idea,
          consent: true,
        });
        form.reset();
        characterCount.textContent = "0 / 800";
        setStatus("Thanks — your idea is in. We’ll review it as we shape the roadmap.", "success");
      } catch (error) {
        console.error("Feature idea submission failed:", error.code || error.message || "unknown");
        if (error.code === "functions/resource-exhausted") {
          setStatus("You’ve reached the suggestion limit for now. Please try again later.", "error");
        } else if (error.code === "auth/operation-not-allowed") {
          setStatus("Submissions are temporarily unavailable. Please check back soon.", "error");
        } else if (error.code === "functions/not-found" || error.code === "functions/unavailable" || error.code === "functions/failed-precondition") {
          setStatus("Idea submissions are temporarily unavailable. Please check back soon.", "error");
        } else {
          setStatus("We couldn't send your idea. Check your connection and try again.", "error");
        }
      } finally {
        submitButton.disabled = false;
      }
    });
  }
}
