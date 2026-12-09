import type { EvidenceProfile, MatchableListing } from "../../../shared/types/Matching";
import type { EmbeddingProvider } from "../matching/embeddingClient";
import {candidateListings, rankMatches} from "../matching/rankMatches";
import calibration from "../matching/calibration.json";
import {rankWithQwen} from "../matching/rankWithQwen";
import type {VerificationProvider} from "../matching/qwenVerifier";

export class MatchingError extends Error {
  constructor(public status: number, message:string) {super(message);}
}
export interface ListingRepository {
  get(id:string): Promise<MatchableListing | undefined>;
  listVisible(userId:string): Promise<MatchableListing[]>;
}
export class MatchingService {
  constructor(private repository:ListingRepository, private encoder:EmbeddingProvider,
    private thresholds:Record<EvidenceProfile,number> = calibration,
    private qwen?:{verifier:VerificationProvider;candidateK:number}) {}
  get mode(){return this.qwen?"clip_qwen" as const:"clip_rules" as const;}
  async findMatches(id:string, userId:string, topK=3) {
    if (!Number.isInteger(topK)||topK<1||topK>20) throw new MatchingError(400,"topK must be an integer from 1 to 20");
    const query=await this.repository.get(id);
    if(!query) throw new MatchingError(404,"Listing not found");
    if(query.ownerId!==userId) throw new MatchingError(403,"Find Matches is available for your own listings");
    if(query.isResolved) return {...rankMatches(query,[],[],topK,this.thresholds),mode:this.mode};
    const candidates=candidateListings(query,await this.repository.listVisible(userId));
    if(candidates.length>499) throw new MatchingError(503,"This local prototype supports up to 499 candidate listings");
    let embeddings;
    try {embeddings=await this.encoder.encode([query,...candidates]);}
    catch {throw new MatchingError(503,"Local matching models are unavailable. Check the backend console and model setup.");}
    if(this.qwen) {
      try{return await rankWithQwen(query,candidates,embeddings,topK,this.thresholds,this.qwen);}
      catch(error){
        console.error("Qwen verification failed:",error instanceof Error?error.message:"unknown error");
        throw new MatchingError(503,"Qwen verification is unavailable. Check the local model cache, server and Qwen configuration, or switch MATCH_MODE to clip_rules.");
      }
    }
    return {...rankMatches(query,candidates,embeddings,topK,this.thresholds),mode:this.mode};
  }
}
