import type {User} from "../../../shared/types/User";

export interface UserDocRef { get(): Promise<{ exists: boolean; data(): unknown }>; set(data: object, options?: { merge: boolean }): Promise<unknown> }
export type GetUserDoc = (uid: string) => Promise<UserDocRef>;
export const firestoreUserDoc: GetUserDoc = async (uid) => { const { default: admin } = await import("../database/firebaseAdmin"); if (!admin.apps.length) throw new Error("Firebase is not configured."); return admin.firestore().collection("users").doc(uid); }

export async function upsertUser(input: { uid: string; email: string; displayName: string }, getDoc: GetUserDoc = firestoreUserDoc): Promise<User> {
  const docRef = await getDoc(input.uid);
  const snapshot = await docRef.get();

  if (!snapshot.exists) {
    const now = new Date().toISOString();
    const user: User = { uid: input.uid, email: input.email, displayName: input.displayName, createdAt: now };
    await docRef.set(user);
    return user;
  }

  await docRef.set({ email: input.email, displayName: input.displayName }, { merge: true });
  const data = snapshot.data() as User;
  return { ...data, email: input.email, displayName: input.displayName };
}
