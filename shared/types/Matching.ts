import type { Listing } from "./Listing";


export type MatchableListing = Pick<Listing, "id" | "status" | "isResolved" | "ownerId"> &
  Partial<Pick<Listing, "title" | "description" | "category" | "date" | "location" | "imageUrl" | "createdAt">>;
export type EvidenceProfile = "text" | "image" | "text_image" | "cross";
export type MatchingMode = "clip_rules" | "clip_qwen";
export interface ItemEmbedding {
  id: string;

  text: number[] | null;
  image: number[] | null;
  warnings: string[];
}
export interface RankedMatch {
  listing: MatchableListing;
  score: number;
  baseScore: number;
  detailEvidence: {
    compared: number;
    penalty: number;
    conflicts: {field:string;left:{value:string;evidence:string};right:{value:string;evidence:string}}[];
  };
  threshold: number | null;
  acceptance?: "score_threshold" | "qwen_verdict";
  verification?: {decision:"compatible"|"different"|"insufficient";conflicts:string[];matching_details:string[];explanation:string};
  rankingScore: number;
  profile: EvidenceProfile;
  components: { text: number | null; image: number | null; imageText: number | null; textImage: number | null; metadata: number | null };
  weights: Record<string, number>;
}
export interface MatchingResponse {
  mode?: MatchingMode;
  reviewed?: number;
  queryId: string;
  state: "matches" | "no_matches" | "insufficient_evidence" | "resolved";
  matches: RankedMatch[];
  considered: number;
  unscorable: number;
  warnings: string[];
}
