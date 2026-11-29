import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {performance} from "node:perf_hooks";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {LocalEmbeddingClient} from "../backend/src/matching/embeddingClient";
import {scorePair} from "../backend/src/matching/scoring";
import {QwenVerifier,acceptsVerification,QWEN_SYSTEM_PROMPT,type VerificationRecord} from "../backend/src/matching/qwenVerifier";
import {buildDetailBenchmark} from "./detailDataset";
import {metrics,type ScoredCase} from "./evaluationMetrics";
import type {Case} from "./matchingDataset";
import type {RankedMatch,EvidenceProfile} from "../shared/types/Matching";

const root=process.cwd(),url=process.env.QWEN_URL??"http://127.0.0.1:11435";
const runId=process.env.QWEN_RUN_ID??"";
if(runId&&!/^[a-zA-Z0-9_-]{1,64}$/.test(runId))throw new Error("QWEN_RUN_ID must contain only letters, digits, underscores or hyphens");
const protocol=JSON.parse(await fs.readFile("evaluation/qwen-protocol.json","utf8"));
const get=async(p:string)=>(await fetch(`${url}${p}`,{signal:AbortSignal.timeout(10000)})).json();
const version=await get("/api/version"),tags=await get("/api/tags");
const model=tags.models.find((m:{name:string})=>m.name===protocol.model);assert(model,"Pull the exact local instruct model first");
const showResponse=await fetch(`${url}/api/show`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:protocol.model})});
assert(showResponse.ok);const show=await showResponse.json();
assert(show.capabilities.includes("vision"),"Model must support image input");
assert.equal(show.details.quantization_level,protocol.quantization);
const {rows,classes,suites}=await buildDetailBenchmark();
const selected:{suite:string;split:string;profile:EvidenceProfile;item:Case}[]=[];
for(const s of suites) {
  if(s.name==="clip_text_hard")for(const split of ["validation","test"] as const)for(const item of s[split])selected.push({suite:s.name,split,profile:s.profile,item});
  if(s.name==="fresh_details")for(const item of s.test)selected.push({suite:s.name,split:"diagnostic",profile:s.profile,item});
  if(s.name.startsWith("coil_"))for(const item of s.test) {
    const image=item.query.id.match(/^(?:photo|fusion)-(\d+)-(\d+)$/),text=item.query.id.match(/^query-caption-(\d+)$/);
    if((image&&protocol.photoQueryObjects.includes(Number(image[1]))&&protocol.photoQueryViews.includes(Number(image[2])))||
      (text&&protocol.photoQueryObjects.includes(Number(text[1]))))selected.push({suite:s.name,split:"test_subset",profile:s.profile,item});
  }
}
const fingerprints:Record<string,string>={};
for(const file of ["evaluation/qwen-protocol.json","evaluation/hard-text.json","evaluation/fresh-details.json","backend/src/matching/detailEvidence.ts","backend/src/matching/calibration.json","backend/src/matching/detail-calibration.json"])
  fingerprints[file]=createHash("sha256").update(await fs.readFile(file)).digest("hex");
fingerprints.prompt=createHash("sha256").update(QWEN_SYSTEM_PROMPT).digest("hex");
const imageRoot=path.join(root,".cache/coil/coil-20-proc");
const verifier=new QwenVerifier({baseUrl:url,model:protocol.model,modelDigest:model.digest,imageRoot,cacheDir:path.join(root,`.cache/qwen-verdicts/${version.version}`,runId),numContext:protocol.numContext,numPredict:protocol.numPredict,seed:protocol.seed});
const encoder=new LocalEmbeddingClient({imageRoot});
const contentScore=(m:RankedMatch)=>m.profile==="text"?m.components.text!:m.profile==="image"?m.components.image!:m.profile==="text_image"?.65*m.components.text!+.35*m.components.image!:
  [m.components.imageText,m.components.textImage].filter((x):x is number=>x!==null).reduce((a,b)=>a+b,0)/[m.components.imageText,m.components.textImage].filter(x=>x!==null).length;
const prepared=[];
const start=performance.now();
let embeddingSeconds=0,modelLoadSeconds=0;
try {
  const input=[...rows.values()],embeddings=await encoder.encode(input);
  embeddingSeconds=(performance.now()-start)/1000;modelLoadSeconds=encoder.loadSeconds;
  for(const e of embeddings)assert.deepEqual(e.warnings,[]);
  const map=new Map(embeddings.map(e=>[e.id,e]));
  for(const s of selected) {
    const t=performance.now();await encoder.encode([s.item.query,...s.item.gallery]);
    const warmEmbeddingSeconds=(performance.now()-t)/1000;
    const scoreStart=performance.now();
    const scored=s.item.gallery.map(x=>{
      const result=scorePair(s.item.query,x,map.get(s.item.query.id)!,map.get(x.id)!);assert(result);
      return {result,sameClass:!!classes.get(s.item.query.id)&&classes.get(s.item.query.id)===classes.get(x.id)};
    });
    const ruleSeconds=(performance.now()-scoreStart)/1000;
    const candidates=[...scored].sort((a,b)=>contentScore(b.result)-contentScore(a.result)||a.result.listing.id.localeCompare(b.result.listing.id)).slice(0,protocol.candidateK);
    prepared.push({...s,warmEmbeddingSeconds,ruleSeconds,scored,candidates});
  }
}finally{encoder.close();}
await fs.mkdir("evaluation/results",{recursive:true});
const calls=new Map<string,VerificationRecord>(),queries:any[]=[],errors:any[]=[],gpuSamples:any[]=[];
const experimentStart=performance.now();
const summary=(m:ReturnType<typeof metrics>)=>{const {queries,...rest}=m;return rest;};
const stats=(values:number[])=>{
  const x=[...values].sort((a,b)=>a-b);
  return {n:x.length,mean:x.length?x.reduce((a,b)=>a+b,0)/x.length:null,median:x.length?x[Math.floor((x.length-1)*.5)]:null,p95:x.length?x[Math.ceil(x.length*.95)-1]:null,max:x.at(-1)??null};
};
function gpuSample() {
  try{gpuSamples.push({completedQueries:queries.length,reading:execFileSync("nvidia-smi",["--query-gpu=name,memory.total,memory.used,utilization.gpu","--format=csv,noheader,nounits"],{encoding:"utf8",windowsHide:true}).trim()});}catch{/* Runtime metadata below also records GPU allocation. */}
}
gpuSample();
for(const s of prepared) {
  const queryStart=performance.now(),verdicts=[];
  for(const candidate of s.candidates) {
    try{
      const record=await verifier.verify(s.item.query,candidate.result.listing);
      if(!calls.has(record.key))calls.set(record.key,record);
      verdicts.push({id:candidate.result.listing.id,clipScore:contentScore(candidate.result),sameClass:candidate.sameClass,record});
    }catch(error){
      const failure={query:s.item.id,candidate:candidate.result.listing.id,error:String(error)};errors.push(failure);
      console.error("Verifier failure",JSON.stringify(failure));
    }
  }
  const ruleRow:ScoredCase={id:s.item.id,kind:s.item.kind,truth:s.item.truth,ranked:s.scored.map(x=>({id:x.result.listing.id,score:x.result.score,sameClass:x.sameClass})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))};
  const qwenRow:ScoredCase={id:s.item.id,kind:s.item.kind,truth:s.item.truth,ranked:verdicts.map(x=>({id:x.id,score:acceptsVerification(x.record.verification)?2+(x.clipScore+1)/2:0,sameClass:x.sameClass})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))};
  const threshold=s.scored[0]?.result.threshold??1;
  const ruleMetrics=metrics([ruleRow],threshold),qwenMetrics=metrics([qwenRow],1);
  queries.push({suite:s.suite,split:s.split,profile:s.profile,id:s.item.id,kind:s.item.kind,truth:s.item.truth,
    candidates:s.candidates.map(x=>x.result.listing.id),candidateHit:!s.item.truth.length?null:s.item.truth.some(id=>s.candidates.some(x=>x.result.listing.id===id)),
    ruleRow,qwenRow,threshold,ruleReturned:ruleMetrics.queries[0].returned,qwenReturned:qwenMetrics.queries[0].returned,
    complete:verdicts.length===s.candidates.length,verdicts,
    timings:{warmEmbeddingSeconds:s.warmEmbeddingSeconds,ruleSeconds:s.ruleSeconds,actualVerifierLoopSeconds:(performance.now()-queryStart)/1000,
      sequentialVerifierSeconds:verdicts.reduce((t,x)=>t+Math.max(0,x.record.wallSeconds-x.record.loadSeconds),0)}});
  if(queries.length%5===0||queries.length===prepared.length) {
    gpuSample();console.log(JSON.stringify({completed:queries.length,total:prepared.length,uniquePairs:calls.size,errors:errors.length,elapsedSeconds:(performance.now()-experimentStart)/1000}));
    await fs.writeFile("evaluation/results/qwen-progress.json",JSON.stringify({completed:queries.length,total:prepared.length,uniquePairs:calls.size,errors,elapsedSeconds:(performance.now()-experimentStart)/1000},null,2));
  }
}
const results=[];
for(const key of [...new Set(queries.map(q=>`${q.suite}/${q.split}`))]) {
  const all=queries.filter(q=>`${q.suite}/${q.split}`===key),valid=all.filter(q=>q.complete);
  const group=(qs:any[])=>({queries:qs.length,
    rules:summary(metrics(qs.map(q=>q.ruleRow),qs[0]?.threshold??1)),qwen:summary(metrics(qs.map(q=>q.qwenRow),1)),
    candidateRecallAt5:qs.filter(q=>q.truth.length).length?qs.filter(q=>q.candidateHit).length/qs.filter(q=>q.truth.length).length:null,
    warmRulesSeconds:stats(qs.map(q=>q.timings.warmEmbeddingSeconds+q.timings.ruleSeconds)),
    estimatedWarmQwenSeconds:stats(qs.map(q=>q.timings.warmEmbeddingSeconds+q.timings.ruleSeconds+q.timings.sequentialVerifierSeconds))});
  results.push({group:key,...group(valid),failedQueries:all.length-valid.length,byKind:Object.fromEntries([...new Set(valid.map(q=>q.kind))].map(kind=>[kind,group(valid.filter(q=>q.kind===kind))]))});
}
const loadedModels=await get("/api/ps");
const report={protocol,model:{name:model.name,digest:model.digest,size:model.size,details:show.details,capabilities:show.capabilities,runtimeVersion:version.version},
  fingerprints,embedding:{coldBatchSeconds:embeddingSeconds,modelLoadSeconds,device:"CPU",records:rows.size},
  execution:{wallSeconds:(performance.now()-experimentStart)/1000,uniquePairs:calls.size,newRequests:[...calls.values()].filter(x=>!x.cacheHit).length,
    resumedCachedPairs:[...calls.values()].filter(x=>x.cacheHit).length,pairSeconds:stats([...calls.values()].map(x=>x.wallSeconds)),loadSeconds:stats([...calls.values()].map(x=>x.loadSeconds)),
    tokensPerSecond:stats([...calls.values()].filter(x=>x.decodeSeconds>0).map(x=>x.outputTokens/x.decodeSeconds))},
  gpuSamples,loadedModels,errors,results,queries,
  limitations:["Q4_K_M quantized instruct model, not full precision. All inference local.","Prompt/protocol fixed before quality run; no test-based prompt or threshold tuning.",
    "Previously inspected synthetic data are regression diagnostics, not a blind evaluation.","Photo subset contains 4 objects, two angles, a shared 20-object gallery; observations are correlated.",
    "Only top 5 raw CLIP candidates get Qwen verification; no CLIP acceptance cutoff. Report candidate recall separately.",
    "Incomplete verifier queries are excluded from both quality summaries and counted as failures, not silently treated as no-match.",
    "Pair verdict cache makes paired present/absent cases reusable. Warm Qwen query latency sums recorded per-pair times excluding model load, not cache lookup times.",
    "Warm baseline timing assumes listing embeddings cached in the existing Python worker. Initial embedding generation is a separate common cost.",
    "Different physical items with identical observable evidence cannot be resolved by this model."]};
await fs.writeFile("evaluation/results/qwen-comparison.json",JSON.stringify(report,null,2));
for(const r of results)console.log(JSON.stringify(r));
console.log(JSON.stringify(report.execution));
if(errors.length)process.exitCode=1;
