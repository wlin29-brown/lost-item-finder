import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {performance} from "node:perf_hooks";
import {LocalEmbeddingClient} from "../backend/src/matching/embeddingClient";
import {MatchingService} from "../backend/src/services/matchingService";
import {createApp} from "../backend/src/app";
import {matchingDemoListings} from "../shared/mocks/matchingListings";
import calibration from "../backend/src/matching/calibration.json";
import {scorePair} from "../backend/src/matching/scoring";

const client=new LocalEmbeddingClient();
const service=new MatchingService({get:async id=>matchingDemoListings.find(x=>x.id===id),listVisible:async()=>matchingDemoListings},client);
const app=createApp({service,authenticate:(_req,res,next)=>{res.locals.userId="demo-user";next();}});
const server=app.listen(0,"127.0.0.1");
await new Promise<void>(resolve=>server.once("listening",resolve));
const addr=server.address();assert(addr&&typeof addr!=="string");
const base=`http://127.0.0.1:${addr.port}/api/matches`;
const results=[];
try {
  for(const [id,target] of [["demo-bag","demo-bag-found"],["demo-image-only","demo-duck-photo"],["demo-text-only",null],["demo-no-match",null],["demo-detail-present","demo-detail-found"],["demo-detail-absent",null]] as const){
    const start=performance.now();const response=await fetch(`${base}/${id}`);assert.equal(response.status,200);
    const body=await response.json();
    if(target) assert(body.matches.some((x:{listing:{id:string}})=>x.listing.id===target),JSON.stringify(body));
    else assert.equal(body.state,"no_matches");
    results.push({query:id,seconds:(performance.now()-start)/1000,result:body});
  }
  const detailQuery=matchingDemoListings.find(x=>x.id==="demo-detail-absent")!;
  const detailCandidate=matchingDemoListings.find(x=>x.id==="demo-detail-found")!;
  const [detailA,detailB]=await client.encode([detailQuery,detailCandidate]);
  const detailScore=scorePair(detailQuery,detailCandidate,detailA,detailB)!;
  assert(detailScore.baseScore>=calibration.text);assert(detailScore.score<calibration.text);
  assert(detailScore.detailEvidence.conflicts.some(x=>x.field==="mark.motif"));
  // The previously returned cross pairs are now below the stricter validation threshold.
  // Check their actual nonzero CLIP scores in both directions, plus rejection in the API.
  const crossPairs=[];
  for(const [queryId,candidateId] of [["demo-image-only","demo-duck-text"],["demo-text-only","demo-car-photo"]]) {
    const query=matchingDemoListings.find(x=>x.id===queryId)!,candidate=matchingDemoListings.find(x=>x.id===candidateId)!;
    const [a,b]=await client.encode([query,candidate]);
    const forward=scorePair(query,candidate,a,b)!,reverse=scorePair(candidate,query,b,a)!;
    assert.equal(forward.profile,"cross");assert(forward.score>0);
    assert(Math.abs(forward.score-reverse.score)<1e-6);assert(forward.score<calibration.cross);
    crossPairs.push({queryId,candidateId,score:forward.score,threshold:calibration.cross,rejected:true});
  }
  const broken=await client.encode([{id:"broken",status:"lost",isResolved:false,ownerId:"demo-user",imageUrl:"/missing.png"}]);
  assert.equal(broken[0].image,null);assert.deepEqual(broken[0].warnings,["image_unavailable"]);
  await fs.writeFile("evaluation/results/integration-smoke.json",JSON.stringify({model:"CLIP + explicit text details",results,crossPairs,detailRejection:detailScore,missingImageHandled:true},null,2));
  console.log("PASS: HTTP → local CLIP → detail verification; text/image, both cross directions, true match retained, same-class absent rejected, broken image.");
} finally {client.close();server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}
