# RideShareTribe website

This repository contains the public static site for ridesharetribe.com and is published from the `main` branch root using GitHub Pages.

The homepage introduces RideShareTribe as an early product concept, includes animated illustrations and clearly labeled app concept screens, and links to a transparent community page. It describes the beta focus: group rides, trip chat, visible stops and safety reports, and trip history.

The waitlist stores an email, consent choice, and consent timestamp in Firebase Realtime Database. Anonymous Firebase Authentication and database rules protect each signup. Firebase App Check uses the Fraud Defense site key configured in `firebase-config.js`. The waitlist privacy notice is in `privacy.html`.

The illustrations are concepts, not live maps or trip data. Respect reduced-motion preferences in `motion.js` and `styles.css`.
