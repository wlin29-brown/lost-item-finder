import type {RequestHandler} from "express";
import {verifyFirebaseToken,type VerifyIdToken} from "./verifyFirebaseToken";

export function createAuthentication(demo:boolean, loadVerifier:()=>Promise<VerifyIdToken|undefined> = async()=>{
  const {firebaseAuth}=await import("../database/firebaseAdmin");
  return firebaseAuth ? token=>firebaseAuth.verifyIdToken(token) : undefined;
}):RequestHandler {
  return async(req,res,next)=>{
    // An explicit token must be verified, even in demo mode; never downgrade it.
    if(demo&&!req.headers.authorization){res.locals.userId="demo-user";next();return;}
    if(!/^Bearer \S+$/.test(req.headers.authorization??"")){
      res.status(401).json({error:"Sign in with your Brown account"});return;
    }
    try {
      const verify=await loadVerifier();
      if(!verify){res.status(503).json({error:"Firebase server credentials are not configured."});return;}
      await verifyFirebaseToken(verify)(req,res,next);
    } catch {res.status(503).json({error:"Firebase authentication is unavailable."});}
  };
}
