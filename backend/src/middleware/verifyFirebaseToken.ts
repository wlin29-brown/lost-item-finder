import { AuthenticatedRequestUser } from "../../../shared/types/User";

export type VerifyIdToken = (token: string) => Promise<{
  uid: string;
  email?: string;
  email_verified?: boolean;
}>;

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedRequestUser;
    }
  }
}

export function makeVerifyFirebaseToken(verifyIdToken: VerifyIdToken) {
  return async (req: Express.Request, res: Express.Response, next: Express.NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "A Firebase ID token is required" });
    }

    const token = authHeader.slice(7);

    try {
      const decoded = await verifyIdToken(token);
      req.user = {
        uid: decoded.uid,
        email: decoded.email ?? "",
        emailVerified: decoded.email_verified === true,
      };
      next();
    } catch {
      res.status(401).json({ error: "Invalid or expired Firebase ID token" });
    }
  };
}
