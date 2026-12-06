import { AuthenticatedRequestUser } from "../../../shared/types/User";
import type {RequestHandler} from "express";
import requireBrownEmail from "./requireBrownEmail";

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

export function makeVerifyFirebaseToken(verifyIdToken: VerifyIdToken): RequestHandler {
  return async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !/^Bearer \S+$/.test(authHeader)) {
      res.status(401).json({ error: "A Firebase ID token is required" }); return;
    }

    const token = authHeader.slice(7);

    try {
      const decoded = await verifyIdToken(token);
      if (!decoded.uid) throw new Error("Missing user ID");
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

// Preserve the matching API's existing middleware factory and Brown checks.
export function verifyFirebaseToken(verify: VerifyIdToken): RequestHandler {
  const authenticate=makeVerifyFirebaseToken(verify);
  return (req,res,next)=>authenticate(req,res,error=>{
    if(error){next(error);return;}
    requireBrownEmail(req,res,next);
  });
}
