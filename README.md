# RideShareTribe landing page

This is the public, static RideShareTribe marketing website deployed at ridesharetribe.com.

The page includes a full-page map route that moves with scrolling, a route-progress highlight, illustrated trip chapters, a future community vision, a section reserved for beta app screenshots, light scroll parallax, and scroll reveals. It respects the visitor's reduced-motion system preference.

To preview on the Mac, open `website/index.html` in a browser. For a local HTTP preview from the repository root, run:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000/website/`.

The site includes a Firebase-backed waitlist and a Features page with an anonymous feature-idea form. Waitlist entries store an email and consent record. Ideas are submitted directly to Realtime Database with Firebase Authentication, App Check, a honeypot, strict field validation, and a limit of three ideas per anonymous account. Suggestions are private and are not listed publicly. The form uses Firebase services available on the Spark plan; publish the project's complete `ios/database.rules.json` ruleset before accepting ideas. Setup notes are in `docs/waitlist-firebase-setup.md` in the RideShareTribe project workspace. App screenshots will be added when supplied. Group trips, trip chat, trip history, and safety reports remain under active beta development.
