import type { Listing } from "../../../shared/types/Listing";
export {scorePair,cosine,metadataScore,DEFAULT_THRESHOLDS} from "./scoring";

// Very simple baseline score for experimentation, not the final matching algorithm.
export function scoreTextSimilarity(a: Listing, b: Listing): number {
  const words = (value: string) =>
    new Set(value.toLocaleLowerCase().split(/[^a-z0-9]+/).filter(Boolean));

  const wordsA = words(`${a.title} ${a.description}`);
  const wordsB = words(`${b.title} ${b.description}`);
  const intersection = [...wordsA].filter((word) => wordsB.has(word)).length;
  const union = new Set([...wordsA, ...wordsB]).size;

  return union === 0 ? 0 : intersection / union;
}
