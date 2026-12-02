import { Router } from "express";
import {
  getListingByIdController,
  getListingsController
} from "../controllers/listingController";

const router = Router();
router.get("/", getListingsController);
router.get("/:id", getListingByIdController);

export default router;
