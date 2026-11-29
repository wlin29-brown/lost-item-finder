import type {EvidenceProfile,ItemEmbedding,MatchableListing,MatchingResponse,RankedMatch} from "../../../shared/types/Matching";
import {scorePair,clipContentScore} from "./scoring";
import {rankMatches} from "./rankMatches";
import {acceptsVerification,type VerificationProvider} from "./qwenVerifier";

export async function rankWithQwen(query:MatchableListing,candidates:MatchableListing[],embeddings:ItemEmbedding[],topK:number,
  thresholds:Record<EvidenceProfile,number>,options:{verifier:VerificationProvider;candidateK:number}):Promise<MatchingResponse> {
  if(!Number.isInteger(options.candidateK)||options.candidateK<1||options.candidateK>20)throw new Error("Qwen candidateK must be 1..20");
  // Reuse input validation, warning propagation and missing-evidence semantics.
  const diagnostic=rankMatches(query,candidates,embeddings,topK,thresholds);
  const response:MatchingResponse={...diagnostic,mode:"clip_qwen",matches:[],reviewed:0};
  if(diagnostic.state==="resolved"||diagnostic.state==="insufficient_evidence")return response;
  const index=new Map(embeddings.map(e=>[e.id,e]));
  const q=index.get(query.id);
  if(!q)return {...response,state:"insufficient_evidence"};
  const ranked=candidates.filter(x=>x.id!==query.id&&x.status!==query.status&&!x.isResolved).flatMap(x=>{
    const e=index.get(x.id);if(!e)return [];
    const result=scorePair(query,x,q,e,thresholds,{enabled:false});return result?[result]:[];
  }).sort((a,b)=>clipContentScore(b)-clipContentScore(a)||a.listing.id.localeCompare(b.listing.id)).slice(0,options.candidateK);
  let unknown=0;
  const matches:RankedMatch[]=[];
  // A failed image already reported by the embedding worker is not silently
  // reintroduced into Qwen; use remaining text exactly as the baseline does.
  const usable=(x:MatchableListing)=>index.get(x.id)?.image?x:{...x,imageUrl:undefined};
  for(const candidate of ranked) {
    const record=await options.verifier.verify(usable(query),usable(candidate.listing));
    response.reviewed!++;
    if(record.verification.decision==="insufficient")unknown++;
    if(acceptsVerification(record.verification)) {
      const score=clipContentScore(candidate);
      matches.push({...candidate,score,baseScore:score,rankingScore:score,threshold:null,acceptance:"qwen_verdict",
        weights:candidate.profile==="text_image"?{text:.65,image:.35}:candidate.profile==="cross"?Object.fromEntries(Object.entries(candidate.weights).filter(([key])=>key!=="metadata")):{[candidate.profile]:1},
        detailEvidence:{compared:0,conflicts:[],penalty:0},verification:record.verification});
    }
  }
  response.matches=matches.slice(0,topK);
  response.state=response.matches.length?"matches":ranked.length&&unknown===ranked.length?"insufficient_evidence":"no_matches";
  return response;
}
