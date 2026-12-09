# Authentication pipeline progress audit:

[x] Setup: Firebase project, Google sign-in on, Firestore created, .env files filled in and git-ignored, teammates sent .env values

[x] Step 1: backend runs (package.json, Firebase Admin init); /api/health OK and Firestore credentials verified

[x] Step 2: verifyFirebaseToken + requireBrownEmail middleware; 8/8 auth tests pass

[x] Step 3: frontend Google sign-in (hd: brown.edu), SignInButton, AuthStatus

[ ] Step 4: protected /api/auth/me that creates or updates users/{uid}

[ ] Step 5: Firestore security rules

[ ] Step 6: move listings from mock data to Firestore

[ ] Step 7: protected POST /api/listings for Dwayne's create page, then rerun the spoof script against it

[ ] Step 8: _finally_ merge jon/auth and resolve the frontend overlap with Dwayne's branch