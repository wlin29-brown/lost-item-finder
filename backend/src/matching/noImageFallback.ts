// Missing images are represented as null, never zero-valued evidence.
// scorePair selects text-only, image-only or cross-modal fallback from the
// available pairwise vectors; metadata alone never produces a candidate.
export {scorePair as scoreAvailableEvidence} from "./scoring";
