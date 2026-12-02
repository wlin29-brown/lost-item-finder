import type {Request, Response} from "express";
import {validateListingInput, type NewListingInput} from "../../../shared/listingValidation";
import {createListing} from "../services/listingService";

// Mounted only by the explicitly enabled local demo; identity comes from middleware.
export function createListingController(req: Request, res: Response): void {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      ["title", "description", "category", "status", "location", "date"].some(key => typeof body[key] !== "string") ||
      (body.imageUrl !== undefined && typeof body.imageUrl !== "string")) {
    res.status(400).json({error: "Invalid listing fields."}); return;
  }
  const input: NewListingInput = {title:body.title, description:body.description, category:body.category,
    status:body.status, location:body.location, date:body.date, imageUrl:body.imageUrl || undefined};
  const errors = validateListingInput(input);
  if (Object.keys(errors).length) {res.status(400).json({error:Object.values(errors)[0], fields:errors}); return;}
  res.status(201).json(createListing(input, res.locals.userId));
}
