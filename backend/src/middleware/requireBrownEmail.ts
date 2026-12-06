import type {Request,Response,NextFunction} from "express";

export default function requireBrownEmail(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const email = req.user.email.toLowerCase();

  if (!req.user.emailVerified || !email.endsWith("@brown.edu")) {
    return res.status(403).json({
      error: "A verified @brown.edu account is required",
    });
  }

  res.locals.userId = req.user.uid;
  next();
}
