import {Router,type RequestHandler} from "express";
import {matchingController} from "../controllers/matchingController";
import type {MatchingService} from "../services/matchingService";
export const MATCHING_ROUTE_PREFIX = "/api/matches";
export function matchingRoutes(service:MatchingService,authenticate:RequestHandler) {
  const router=Router();
  router.get("/:listingId",authenticate,matchingController(service));
  return router;
}
