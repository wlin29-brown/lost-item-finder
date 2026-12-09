import { useState } from "react";
import { signInWithBrown } from "../services/authService";

export function SignInButton() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleClick = async () => {
    setError(null);
    setPending(true);
    try {
      await signInWithBrown();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "An error occurred during sign in."
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button type="button" onClick={handleClick} disabled={pending}>
        Sign in with Brown
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
