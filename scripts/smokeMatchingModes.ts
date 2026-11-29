import assert from "node:assert/strict";
import fs from "node:fs/promises";
import http,{type Server} from "node:http";
import {performance} from "node:perf_hooks";
import {loadMatchingConfig} from "../backend/src/matching/config";
import {LocalQwenProvider} from "../backend/src/matching/localQwenProvider";
import {LocalEmbeddingClient} from "../backend/src/matching/embeddingClient";
import {MatchingService} from "../backend/src/services/matchingService";
import {createApp} from "../backend/src/app";
import {matchingDemoListings} from "../shared/mocks/matchingListings";

async function listen(server:Server) {
  await new Promise<void>(resolve=>server.listen(0,"127.0.0.1",resolve));
  const address=server.address();assert(address&&typeof address!=="string");return `http://127.0.0.1:${address.port}`;
}
async function stop(server:Server){server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));}
const reserve=http.createServer();const modelUrl=await listen(reserve);await stop(reserve);
const defaults=loadMatchingConfig({});assert.equal(defaults.mode,"clip_rules");
const config=loadMatchingConfig({MATCH_MODE:"clip_qwen"});config.qwen.baseUrl=modelUrl;
const provider=new LocalQwenProvider(config.qwen),encoder=new LocalEmbeddingClient();
const repository={get:async(id:string)=>matchingDemoListings.find(x=>x.id===id),listVisible:async()=>matchingDemoListings};
const rules=new MatchingService(repository,encoder);
const qwen=new MatchingService(repository,encoder,undefined,{verifier:provider,candidateK:config.qwen.candidateK});
const authenticate=(_req:any,res:any,next:()=>void)=>{res.locals.userId="demo-user";next();};
const rulesServer=http.createServer(createApp({service:rules,authenticate})),qwenServer=http.createServer(createApp({service:qwen,authenticate}));
const results=[];
let failedProvider:LocalQwenProvider|undefined,badServer:Server|undefined,failureServer:Server|undefined;
try {
  const rulesUrl=await listen(rulesServer),qwenUrl=await listen(qwenServer);
  assert.equal((await(await fetch(`${rulesUrl}/api/health`)).json()).matchingMode,"clip_rules");
  assert.equal((await(await fetch(`${qwenUrl}/api/health`)).json()).matchingMode,"clip_qwen");
  const normal=await(await fetch(`${rulesUrl}/api/matches/demo-detail-present`)).json();
  assert.equal(normal.mode,"clip_rules");assert(normal.matches.some((x:any)=>x.listing.id==="demo-detail-found"));
  await assert.rejects(fetch(`${modelUrl}/api/version`,{signal:AbortSignal.timeout(1000)}));
  for(const [id,target] of [["demo-detail-present","demo-detail-found"],["demo-detail-absent",null],["demo-image-only","demo-duck-photo"]] as const) {
    const started=performance.now(),response=await fetch(`${qwenUrl}/api/matches/${id}`,{signal:AbortSignal.timeout(240000)});
    assert.equal(response.status,200);const body=await response.json();assert.equal(body.mode,"clip_qwen");assert(body.reviewed>0);
    if(target)assert(body.matches.some((x:any)=>x.listing.id===target),JSON.stringify(body));else assert.equal(body.state,"no_matches");
    for(const match of body.matches){assert.equal(match.threshold,null);assert.equal(match.acceptance,"qwen_verdict");}
    results.push({id,seconds:(performance.now()-started)/1000,result:body});
    console.log(`PASS ${id} (${((performance.now()-started)/1000).toFixed(2)}s)`);
  }
  assert((await(await fetch(`${modelUrl}/api/ps`)).json()).models.some((m:any)=>m.name===config.qwen.model));
  badServer=http.createServer((_req,res)=>{res.statusCode=503;res.end("unavailable");});
  const badUrl=await listen(badServer);
  failedProvider=new LocalQwenProvider({...config.qwen,autoStart:false,baseUrl:badUrl});
  failureServer=http.createServer(createApp({service:new MatchingService(repository,encoder,undefined,{verifier:failedProvider,candidateK:5}),authenticate}));
  const failureUrl=await listen(failureServer);
  const failed=await fetch(`${failureUrl}/api/matches/demo-detail-present`);
  assert.equal(failed.status,503);assert.match((await failed.json()).error,/Qwen verification is unavailable/);
  await provider.close();
  await new Promise(resolve=>setTimeout(resolve,300));
  await assert.rejects(fetch(`${modelUrl}/api/version`,{signal:AbortSignal.timeout(1000)}));
  await fs.writeFile("evaluation/results/matching-modes-smoke.json",JSON.stringify({defaultMode:defaults.mode,autoStartVerified:true,autoStopVerified:true,failureStatus:503,results},null,2));
  console.log("PASS: default rules, Qwen automatic startup, text+image matching, explicit 503, owned runtime shutdown.");
}finally {
  await provider.close();await failedProvider?.close();encoder.close();
  await stop(rulesServer);await stop(qwenServer);if(failureServer)await stop(failureServer);if(badServer)await stop(badServer);
}
