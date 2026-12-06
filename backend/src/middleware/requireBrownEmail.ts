import { AuthenticatedRequestUser } from "../../../shared/types/User";

export default function requireBrownEmail(
  req: Express.Request,
  res: Express.Response,
  next: Express.NextFunction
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

  next();
}
