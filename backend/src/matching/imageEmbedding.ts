import type {MatchableListing} from "../../../shared/types/Matching";
// Local public-storage path or explicitly allowlisted HTTPS storage URL.
// Decoding, path confinement and CLIP inference happen in embedding_worker.py.
export function imageInput(item:MatchableListing):string|undefined {
  return item.imageUrl?.trim() || undefined;
}
