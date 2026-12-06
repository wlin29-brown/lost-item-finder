import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import { auth as firebaseAuth } from "../firebase/firebaseConfig";

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ hd: "brown.edu", prompt: "select_account" });

export async function signInWithBrown(): Promise<User> {
  const result = await signInWithPopup(firebaseAuth, provider);
  const email = result.user.email;
  if (!email || !email.toLowerCase().endsWith("@brown.edu")) {
    await signOut(firebaseAuth);
    throw new Error("Please sign in with your Brown University account.");
  }
  return result.user;
}

export function signOutUser(): Promise<void> {
  return signOut(firebaseAuth);
}

export function subscribeToAuth(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(firebaseAuth, callback);
}

export async function getIdToken(): Promise<string | null> {
  const user = firebaseAuth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}
