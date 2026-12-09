import type {RequestHandler} from "express";
import {MatchingError, type MatchingService} from "../services/matchingService";
export function matchingController(service:MatchingService):RequestHandler {
  return async(req,res,next)=>{
    try {
      const userId = res.locals.userId as string | undefined;
      if(!userId) throw new MatchingError(401,"Sign in to find matches");
      if(req.query.topK!==undefined && typeof req.query.topK!=="string") throw new MatchingError(400,"Invalid topK");
      const result=await service.findMatches(String(req.params.listingId),userId,req.query.topK===undefined?3:Number(req.query.topK));
      res.json(result);
    } catch(error) {next(error);}
  };
}
