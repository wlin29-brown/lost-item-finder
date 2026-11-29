import type {RequestHandler} from "express";
export type VerifyIdToken=(token:string)=>Promise<{uid:string;email?:string;email_verified?:boolean}>;
// Inject Firebase Admin auth().verifyIdToken(token) when the team's Firebase
// setup is ready. No unsigned tokens or caller-supplied user IDs are trusted.
export function verifyFirebaseToken(verify:VerifyIdToken):RequestHandler {
  return async(req,res,next)=>{
    const match=/^Bearer (\S+)$/.exec(req.headers.authorization??"");
    if(!match) {res.status(401).json({error:"Sign in to find matches"});return;}
    try {
      const claims=await verify(match[1]);
      if(!claims.uid||!claims.email_verified||!claims.email?.toLowerCase().endsWith("@brown.edu")) {
        res.status(403).json({error:"A verified Brown account is required"});return;
      }
      res.locals.userId=claims.uid;next();
    } catch {res.status(401).json({error:"Invalid or expired sign-in token"});}
  };
}
