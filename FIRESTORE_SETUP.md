# Firestore setup for Lost & Found

This project already includes a Firestore-backed `ListingStore`. The default `npm run dev` command intentionally runs the local mock-data demo. Use `npm run dev:firestore` to run the same frontend with Firestore-backed listings and demo authentication.

## 1. Create the Firebase project

1. Open https://console.firebase.google.com/ and create/select a project.
2. In **Build → Firestore Database**, create a database.
3. In **Project settings → Service accounts**, generate a private key. Keep the downloaded JSON file private and outside this repository.

## 2. Configure the backend

Copy `backend/.env.example` to `backend/.env`, then fill in the service-account values:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIRESTORE_LISTINGS_COLLECTION=listings
PORT=3001
```

The Admin SDK loader reads `backend/.env` (not the root `.env`). The private key must retain escaped `\n` line breaks inside the quoted value. Never commit `backend/.env` or share the private key. The repository `.gitignore` excludes `.env` files.

## 3. Add sample documents

Create a collection named `listings` (or the collection configured above). Add documents with these fields:

| Field | Type | Example |
|---|---|---|
| `title` | string | `AirPods Pro` |
| `description` | string | `White earbuds found near the library` |
| `category` | string | `electronics` |
| `status` | string | `found` |
| `location` | string | `SciLi` |
| `date` | string | `2026-12-08` |
| `ownerId` | string | `demo-user` |
| `isResolved` | boolean | `false` |
| `createdAt` | string | `2026-12-08T12:00:00.000Z` |
| `imageUrl` | string (optional) | `https://...` |

The Firestore document ID is used as the listing ID if the document has no `id` field. Documents created by the app also store `id`.

## 4. Run the Firestore demo

From the repository root:

```bash
npm install
npm run dev:firestore
```

Open http://127.0.0.1:5173. The API runs on http://127.0.0.1:3001. The Firestore demo keeps demo authentication enabled so you can test the database without setting up Google sign-in first. Do not deploy this demo-auth mode publicly.

Useful checks:

- `GET http://127.0.0.1:3001/api/health`
- `GET http://127.0.0.1:3001/api/listings`
- `GET http://127.0.0.1:3001/api/listings/search?keyword=airpods`

A startup message should say `Firestore listing store initialized.` If credentials are missing or Firestore cannot be reached, the explicit Firestore demo mode exits instead of silently switching to mock data.

## 5. Security and current limitations

`firestore.rules` denies direct browser reads and writes. The backend uses Firebase Admin, which bypasses Firestore Security Rules, so backend authorization is important. The `--firestore-demo` mode intentionally bypasses sign-in for local development only. For authenticated use, configure the frontend Firebase web app and backend service account, then run `npm run dev:auth` (without demo mode).

The current listing service loads the collection into memory at server startup. Search filters are then applied by the existing TypeScript search modules. This is suitable for a small prototype, but it is not real-time and is not efficient for a large collection. Restart the backend to reload external Firestore changes.
