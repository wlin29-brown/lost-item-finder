import express, {type ErrorRequestHandler,type RequestHandler} from "express";
import type {MatchableListing} from "../../shared/types/Matching";
import {MatchingError,MatchingService} from "./services/matchingService";
import {matchingRoutes,MATCHING_ROUTE_PREFIX} from "./routes/matchingRoutes";
import listingRoutes from "./routes/listingRoutes";
import searchRoutes from "./routes/searchRoutes";
import {createListingController} from "./controllers/createListingController";
import {getAllListings} from "./services/listingService";

export function createApp(options:{service:MatchingService;authenticate:RequestHandler;demo?:boolean;listings?:MatchableListing[];getDemoListings?:()=>MatchableListing[];getListings?:()=>MatchableListing[]}) {
  const app=express();
  app.disable("x-powered-by");
  app.get("/api/health",(_req,res)=>res.json({ok:true,status:"ok",demo:!!options.demo,matchingMode:options.service.mode,
    models:options.service.mode==="clip_qwen"?"local OpenCLIP + Qwen (loaded on demand)":"local OpenCLIP + detail rules"}));
  // Only explicit local demo mode exposes its fixture catalog.
  if(options.demo) {
    app.get("/api/demo/listings",(_req,res)=>res.json({listings:options.getListings?.()??options.getDemoListings?.()??options.listings??[],userId:"demo-user"}));
  }
  app.get("/api/my/listings",options.authenticate,(_req,res)=>{
    const listings=options.getListings?.()??options.getDemoListings?.()??options.listings??getAllListings();
    res.json({userId:res.locals.userId,demo:!!options.demo,
      listings:listings.filter(x=>x.ownerId===res.locals.userId&&!x.isResolved)});
  });
  app.post("/api/listings",options.authenticate,express.json({limit:"32kb"}),createListingController);
  // Search must precede /:id, preserving the upstream API contract.
  app.use("/api/listings/search",searchRoutes);
  app.use("/api/listings",listingRoutes);
  app.use(MATCHING_ROUTE_PREFIX,matchingRoutes(options.service,options.authenticate));
  const errors:ErrorRequestHandler=(err,_req,res,_next)=>{
    if(err?.type==="entity.parse.failed" || err?.type==="entity.too.large") {res.status(err.status).json({error:"Invalid listing request body."});return;}
    if(err instanceof MatchingError) {res.status(err.status).json({error:err.message});return;}
    console.error(err instanceof Error?err.message:"Matching error");
    res.status(500).json({error:"Matching request failed"});
  };
  app.use(errors);
  return app;
}
