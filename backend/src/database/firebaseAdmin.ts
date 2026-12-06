import {config} from "dotenv";
import {fileURLToPath} from "node:url";
import admin from "firebase-admin";

config({path:fileURLToPath(new URL("../../.env",import.meta.url))});

if (!admin.apps.length && process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    }),
  });
}

export default admin;
export const firebaseAuth = admin.apps.length ? admin.auth() : undefined;
