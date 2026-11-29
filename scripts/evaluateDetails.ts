import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {performance} from "node:perf_hooks";
import {LocalEmbeddingClient} from "../backend/src/matching/embeddingClient";
import {scorePair,DEFAULT_THRESHOLDS} from "../backend/src/matching/scoring";
import {metrics,type ScoredCase} from "./evaluationMetrics";
import {buildBenchmark,type Case,type Suite} from "./matchingDataset";
import type {ItemEmbedding,RankedMatch,MatchableListing,EvidenceProfile} from "../shared/types/Matching";

const {rows,classes,suites}=await buildBenchmark();
const fresh=JSON.parse(await fs.readFile("evaluation/fresh-details.json","utf8")) as {families:{family:string;gallery:string[];queries:{text:string;truth:number|null;kind:string}[]}[]};
const extra:Case[]=[];
const base={status:"found" as const,isResolved:false,ownerId:"benchmark",date:"2026-11-01",location:"Rockefeller Library"};
for(const f of fresh.families) {
  const gallery=f.gallery.map((description,i)=>({...base,id:`fresh-${f.family}-g${i}`,description}));
  for(const x of gallery){assert(!rows.has(x.id));rows.set(x.id,x);classes.set(x.id,f.family);}
  f.queries.forEach((q,i)=>{
    const query:MatchableListing={...base,id:`fresh-${f.family}-q${i}`,status:"lost",description:q.text};
    assert(!rows.has(query.id));rows.set(query.id,query);classes.set(query.id,f.family);
    extra.push({id:query.id,kind:q.kind,query,gallery,truth:q.truth===null?[]:[gallery[q.truth].id]});
  });
}
suites.push({name:"fresh_details",profile:"text",validation:[],test:extra});
const fingerprints:Record<string,string>={};
for(const file of ["backend/src/matching/detailEvidence.ts","evaluation/hard-text.json","evaluation/fresh-details.json","backend/src/matching/calibration.json"])
  fingerprints[file]=createHash("sha256").update(await fs.readFile(file)).digest("hex");
const client=new LocalEmbeddingClient({imageRoot:path.join(process.cwd(),".cache/coil/coil-20-proc")});
const summary=(m:ReturnType<typeof metrics>)=>{const {queries,...rest}=m;return rest;};
type PairCase={id:string;kind:string;truth:string[];pairs:{result:RankedMatch;sameClass:boolean}[]};
try {
  const start=performance.now(),input=[...rows.values()],encoded=await client.encode(input);
  const encodingSeconds=(performance.now()-start)/1000;
  const embeddings=new Map<string,ItemEmbedding>(encoded.map(x=>[x.id,x]));
  assert.equal(embeddings.size,input.length);
  for(const x of input) {
    const e=embeddings.get(x.id)!;assert.deepEqual(e.warnings,[]);
    assert.equal(e.text?.length??0,x.title||x.description?512:0);assert.equal(e.image?.length??0,x.imageUrl?512:0);
  }
  const pairStart=performance.now();
  let pairCount=0;
  const score=(cases:Case[],profile:EvidenceProfile):PairCase[]=>cases.map(c=>({id:c.id,kind:c.kind,truth:c.truth,
    pairs:c.gallery.map(x=>{
      pairCount++;
      // Compute evidence once. Parameter selection below uses validation only.
      const result=scorePair(c.query,x,embeddings.get(c.query.id)!,embeddings.get(x.id)!,DEFAULT_THRESHOLDS,{penaltyPerConflict:0});
      assert(result);assert.equal(result.profile,profile);
      return {result,sameClass:!!classes.get(c.query.id)&&classes.get(c.query.id)===classes.get(x.id)};
    })}));
  const scored=suites.map(s=>({name:s.name,profile:s.profile,validation:score(s.validation,s.profile),test:score(s.test,s.profile)}));
  const scoringSeconds=(performance.now()-pairStart)/1000;
  function rank(cases:PairCase[],penalty:number):ScoredCase[] {
    return cases.map(c=>({id:c.id,kind:c.kind,truth:c.truth,ranked:c.pairs.map(({result,sameClass})=>({
      id:result.listing.id,score:Math.max(-1,result.baseScore-Math.min(.4,penalty*result.detailEvidence.conflicts.length)),sameClass,
    })).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))}));
  }
  const validation=scored.filter(s=>s.profile==="text").flatMap(s=>s.validation);
  const baselineValidation=metrics(rank(validation,0),DEFAULT_THRESHOLDS.text);
  const minRecall=(baselineValidation.recallAt3??0)-.05;
  const candidates=[0,.04,.08,.12,.16,.20,.24,.28,.32,.40].map(penalty=>{
    const m=metrics(rank(validation,penalty),DEFAULT_THRESHOLDS.text);return {penalty,metrics:summary(m)};
  });
  // Freeze CLIP thresholds. Maximize validation candidate F1 with <=5 percentage
  // points recall loss. Ties favor lower no-match FPR, then the smaller penalty.
  const eligible=candidates.filter(x=>(x.metrics.recallAt3??0)>=minRecall);
  eligible.sort((a,b)=>b.metrics.f1-a.metrics.f1||(a.metrics.noMatchFpr??0)-(b.metrics.noMatchFpr??0)||a.penalty-b.penalty);
  const chosen=eligible[0];assert(chosen);
  console.log("Validation-selected detail penalty:",JSON.stringify(chosen));
  const results=scored.map(s=>{
    const threshold=DEFAULT_THRESHOLDS[s.profile];
    const run=(cases:PairCase[],p:number)=>metrics(rank(cases,p),threshold);
    const baseline=run(s.test,0),detail=run(s.test,chosen.penalty);
    const out={suite:s.name,profile:s.profile,threshold,baseline,detail,
      validation:{baseline:summary(run(s.validation,0)),detail:summary(run(s.validation,chosen.penalty))},
      byKind:Object.fromEntries([...new Set(s.test.map(x=>x.kind))].map(kind=>{
        const cases=s.test.filter(x=>x.kind===kind);return [kind,{baseline:summary(run(cases,0)),detail:summary(run(cases,chosen.penalty))}];
      })),
      rejectedPairs:s.test.flatMap(c=>c.pairs.filter(({result:r})=>r.baseScore>=threshold&&r.baseScore-Math.min(.4,chosen.penalty*r.detailEvidence.conflicts.length)<threshold)
        .map(({result:r})=>({queryId:c.id,candidateId:r.listing.id,correct:c.truth.includes(r.listing.id),baseScore:r.baseScore,conflicts:r.detailEvidence.conflicts}))),
    };
    console.log(s.name,JSON.stringify({baseline:summary(baseline),detail:summary(detail)}));return out;
  });
  const report={model:"OpenCLIP ViT-B-32/laion2b_s34b_b79k",detailExtractor:"Bounded English rules; local TypeScript, no model/API",device:"cpu",
    thresholds:DEFAULT_THRESHOLDS,selectedPolicy:{penaltyPerConflict:chosen.penalty,maxPenalty:.4},
    selection:{source:"reference + hard text validation ONLY",maxRecallLoss:.05,candidates},
    records:input.length,pairCount,encodingSeconds,scoringSeconds,fingerprints,
    limitations:["Prior test data are now regression data: their errors informed this rule design.",
      "Fresh 6-family diagnostic set is manually authored, not an external blind benchmark. No tuning on its scores.",
      "CLIP thresholds stay frozen; only conflict penalty is selected on prior validation.",
      "Unknown, ambiguous, uncertain, unsupported-language and unmentioned fields produce no penalty.",
      "No attributes extracted from images, so image-only/cross-modal limitations remain.",
      "Different physical objects with identical descriptions cannot be identified by this system.",
      "Component parsing and finite vocabulary can miss or misassign attributes; users may also misdescribe objects.",
      "COIL views share object identities and galleries as documented in the CLIP-only report."],results};
  await fs.mkdir("evaluation/results",{recursive:true});
  await fs.writeFile("evaluation/results/detail-aware.json",JSON.stringify(report,null,2));
  await fs.writeFile("evaluation/results/detail-policy.json",JSON.stringify(report.selectedPolicy,null,2));
  console.log(JSON.stringify({records:input.length,pairCount,encodingSeconds,scoringSeconds,selectedPolicy:report.selectedPolicy}));
} finally {client.close();}
