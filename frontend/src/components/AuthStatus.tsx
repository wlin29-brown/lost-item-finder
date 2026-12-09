import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { subscribeToAuth, signOutUser } from "../services/authService";
import { SignInButton } from "./SignInButton";

export function AuthStatus() {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToAuth((currentUser) => {
      setUser(currentUser);
    });
    return unsubscribe;
  }, []);

  const isBrownUser =
    user?.email?.toLowerCase().endsWith("@brown.edu") ?? false;

  if (user && isBrownUser) {
    return (
      <div>
        <span>Signed in as {user.email}</span>{" "}
        <button type="button" onClick={()=>{setError("");void signOutUser().catch(e=>setError(e.message));}}>
          Sign out
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  }

  return <SignInButton />;
}
