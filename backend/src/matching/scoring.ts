import type { EvidenceProfile, ItemEmbedding, MatchableListing, RankedMatch } from "../../../shared/types/Matching";
import calibration from "./calibration.json";
import detailCalibration from "./detail-calibration.json";
import {compareDetails} from "./detailEvidence";

// CLIP-only validation candidate-F1 operating point. This is retrieval, not identity verification.
// See evaluation/REPORT.md for false positives and the conservative alternative.
export const DEFAULT_THRESHOLDS: Record<EvidenceProfile, number> = calibration;

export function cosine(a?: number[] | null, b?: number[] | null): number | null {
  if (!a || !b) return null;
  if (!a.length || a.length !== b.length || ![...a, ...b].every(Number.isFinite)) throw new Error("Invalid embedding dimensions or values");
  const na = Math.hypot(...a), nb = Math.hypot(...b);
  if (!na || !nb) return null;
  return Math.max(-1, Math.min(1, a.reduce((s, v, i) => s + (v / na) * (b[i] / nb), 0)));
}
const norm = (s?: string) => s?.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() ?? "";
const aliases: Record<string, string> = { rock: "rockefeller library", "the rock": "rockefeller library", scili: "sciences library", "sci li": "sciences library", ratty: "sharpe refectory" };
function dateValue(s?: string) {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const ms = Date.parse(s);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === s ? ms : null;
}
export function metadataScore(a: MatchableListing, b: MatchableListing): number | null {
  const entries: [number, number][] = [];
  // "other" is unknown category, not positive evidence for all miscellaneous objects.
  if (a.category && b.category && a.category !== "other" && b.category !== "other") entries.push([a.category === b.category ? 1 : 0, .3]);
  const da = dateValue(a.date), db = dateValue(b.date);
  if (da !== null && db !== null) entries.push([Math.exp(-Math.abs(da-db)/86400000/7), .3]);
  if (norm(a.location) && norm(b.location)) {
    const tokens = (s?: string) => new Set((aliases[norm(s)] ?? norm(s)).split(" "));
    const x = tokens(a.location), y = tokens(b.location);
    entries.push([[...x].filter(t => y.has(t)).length / new Set([...x, ...y]).size, .4]);
  }
  return entries.length ? entries.reduce((s, [v,w]) => s + v*w, 0) / entries.reduce((s, [,w]) => s+w, 0) : null;
}

export interface DetailPolicy {enabled?:boolean;penaltyPerConflict?:number;maxPenalty?:number}
export interface ScoredMatch extends RankedMatch {threshold:number}
export function scorePair(a: MatchableListing, b: MatchableListing, ea: ItemEmbedding, eb: ItemEmbedding,
  thresholds = DEFAULT_THRESHOLDS, detailPolicy:DetailPolicy = {}): ScoredMatch | null {
  const text = cosine(ea.text, eb.text), image = cosine(ea.image, eb.image);
  const imageText = cosine(ea.image, eb.text), textImage = cosine(ea.text, eb.image);
  const metadata = metadataScore(a, b);
  let profile: EvidenceProfile, content: number;
  let weights: Record<string, number>;
  // Prefer same-modality evidence. Cross-modal fallback avoids adding correlated
  // signals twice and avoids mixing raw text and cross-modal cosine scales.
  if (text !== null && image !== null) { profile = "text_image"; content = .65*text + .35*image; weights = {text: .65, image: .35}; }
  else if (text !== null) { profile = "text"; content = text; weights = {text: 1}; }
  else if (image !== null) { profile = "image"; content = image; weights = {image: 1}; }
  else {
    const cross = [imageText, textImage].filter((x): x is number => x !== null);
    if (!cross.length) return null;
    profile = "cross"; content = cross.reduce((s,x) => s+x, 0)/cross.length;
    weights = { ...(imageText !== null ? {imageText: 1/cross.length} : {}), ...(textImage !== null ? {textImage: 1/cross.length} : {}) };
  }
  // Cross-only scores use their own threshold, with no metadata boost.
  // Other profiles give metadata at most 10%, so it cannot dominate content.
  const metaWeight = metadata !== null && profile !== "cross" ? .1 : 0;
  const baseScore = (1-metaWeight)*content + metaWeight*(metadata ?? 0);
  const details=detailPolicy.enabled===false?{compared:0,conflicts:[]}:compareDetails(a,b);
  const penaltyPerConflict=detailPolicy.penaltyPerConflict??detailCalibration.penaltyPerConflict;
  const maxPenalty=detailPolicy.maxPenalty??detailCalibration.maxPenalty;
  if(!Number.isFinite(penaltyPerConflict)||penaltyPerConflict<0||!Number.isFinite(maxPenalty)||maxPenalty<0)throw new Error("Invalid detail penalty");
  const penalty=Math.min(maxPenalty,penaltyPerConflict*details.conflicts.length);
  const score=Math.max(-1,baseScore-penalty);
  weights = Object.fromEntries(Object.entries(weights).map(([k,w]) => [k,w*(1-metaWeight)]));
  if (metaWeight) weights.metadata = metaWeight;
  // A transparent ordering heuristic, not a calibrated probability. Comparing
  // raw .3 cross-modal cosine to .8 image cosine would bias mixed galleries.
  const threshold = thresholds[profile];
  const rankingScore = threshold >= 1 ? (score >= threshold ? 1 : -1) : (score-threshold)/(1-threshold);
  return { listing: b, score, baseScore, detailEvidence:{...details,penalty}, profile, threshold, rankingScore,acceptance:"score_threshold",
    components: {text, image, imageText, textImage, metadata}, weights };
}

// Qwen retrieval follows the previously benchmarked raw CLIP content score.
// It does not apply metadata, rule penalties or final CLIP acceptance thresholds.
export function clipContentScore(match:RankedMatch):number {
  const c=match.components;
  if(match.profile==="text")return c.text!;
  if(match.profile==="image")return c.image!;
  if(match.profile==="text_image")return .65*c.text!+.35*c.image!;
  const values=[c.imageText,c.textImage].filter((x):x is number=>x!==null);
  return values.reduce((a,b)=>a+b,0)/values.length;
}
