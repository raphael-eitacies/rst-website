// Firebase web configuration is public client configuration, not a server secret.
// Restrict its API key to ridesharetribe.com and www.ridesharetribe.com in Google Cloud.
export const waitlistEnabled = true;
// Turn on only after submitFeatureIdea is deployed with App Check enforcement.
export const featureIdeasEnabled = false;
// Public reCAPTCHA Enterprise site key for the RideShareTribe waitlist web app.
export const appCheckSiteKey = "6LcY2zQuAAAAAD3wIFSZr2M_1gfHJXFAy2HL_PHo";

export const firebaseConfig = {
  apiKey: "AIzaSyAUGE6N-z-wnhQOXp90wW-JQNJD7Q2r8UY",
  authDomain: "ridesharetribe-25ccd.firebaseapp.com",
  databaseURL: "https://ridesharetribe-25ccd-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ridesharetribe-25ccd",
  storageBucket: "ridesharetribe-25ccd.firebasestorage.app",
  messagingSenderId: "164905351946",
  appId: "1:164905351946:web:fa6c6b0634388b7f5e58f3",
};
