import type { Request, Response } from "express";
import { getAllListings, getListingById } from "../services/listingService";

export function getListingsController(_req: Request, res: Response): void {
  res.json(getAllListings());
}

export function getListingByIdController(req: Request, res: Response): void {
  const listing = getListingById(String(req.params.id));
  if (!listing || listing.isResolved) {
    res.status(404).json({ error: "Listing not found." });
    return;
  }
  res.json(listing);
}
