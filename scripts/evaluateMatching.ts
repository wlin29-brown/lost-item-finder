import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import {performance} from "node:perf_hooks";
import {LocalEmbeddingClient} from "../backend/src/matching/embeddingClient";
import {scorePair} from "../backend/src/matching/scoring";
import {metrics,selectThreshold,type ScoredCase} from "./evaluationMetrics";
import type {MatchableListing,EvidenceProfile} from "../shared/types/Matching";

import {buildBenchmark,type Case} from "./matchingDataset";
const {rows,classes,suites}=await buildBenchmark();
const client=new LocalEmbeddingClient({imageRoot:path.join(process.cwd(),".cache/coil/coil-20-proc")});
await fs.mkdir("evaluation/results",{recursive:true});
try {
  const input=[...rows.values()],start=performance.now();
  const encoded=await client.encode(input),coldSeconds=(performance.now()-start)/1000;
  // Missing fixtures must fail the experiment, never silently change its modality.
  for(let i=0;i<input.length;i++) {
    const e=encoded[i];assert.equal(e.id,input[i].id);assert.deepEqual(e.warnings,[]);
    assert.equal(e.text?.length??0,input[i].description||input[i].title?512:0);
    assert.equal(e.image?.length??0,input[i].imageUrl?512:0);
    assert(!("clipText" in e),"legacy dual-text payload");
    for(const v of [e.text,e.image]) if(v) assert(Math.abs(Math.hypot(...v)-1)<1e-5);
  }
  const warm=performance.now();await client.encode(input);const warmSeconds=(performance.now()-warm)/1000;
  const embeddings=new Map(encoded.map(x=>[x.id,x]));
  const ranked=(cases:Case[],profile:EvidenceProfile):ScoredCase[]=>cases.map(c=>({id:c.id,kind:c.kind,truth:c.truth,
    ranked:c.gallery.map(x=>{
      // Preserve the reproducible CLIP-only baseline after adding detail verification.
      const match=scorePair(c.query,x,embeddings.get(c.query.id)!,embeddings.get(x.id)!,undefined,{enabled:false});
      assert(match);assert.equal(match.profile,profile);
      return {id:x.id,score:match.score,sameClass:!!classes.get(c.query.id)&&classes.get(c.query.id)===classes.get(x.id)};
    }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))}));
  const scored=suites.map(s=>({...s,validation:ranked(s.validation,s.profile),test:ranked(s.test,s.profile)}));
  const thresholds={} as Record<EvidenceProfile,number>, conservative={} as Record<EvidenceProfile,number>;
  const selection=[];
  for(const profile of ["text","image","cross","text_image"] as const) {
    const validation=scored.filter(s=>s.profile===profile).flatMap(s=>s.validation);
    const normal=selectThreshold(validation),strict=selectThreshold(validation,.1);
    thresholds[profile]=normal.threshold;conservative[profile]=strict.threshold;
    selection.push({profile,policy:"maximum validation candidate F1; tie: lower no-match FPR, then higher threshold",normal,strict});
  }
  const results=scored.map(s=>{
    const threshold=thresholds[s.profile],test=metrics(s.test,threshold);
    const result={suite:s.name,profile:s.profile,threshold,validation:metrics(s.validation,threshold),test,
      conservative:{threshold:conservative[s.profile],validation:metrics(s.validation,conservative[s.profile]),test:metrics(s.test,conservative[s.profile])},
      testByKind:Object.fromEntries([...new Set(s.test.map(x=>x.kind))].map(kind=>[kind,metrics(s.test.filter(x=>x.kind===kind),threshold)]))};
    console.log(s.name,JSON.stringify({...test,queries:undefined,threshold}));return result;
  });
  const report={model:"OpenCLIP ViT-B-32/laion2b_s34b_b79k",device:"cpu",embeddingDimensions:512,records:input.length,
    uniquePhotographs:80,coldSeconds,warmSeconds,modelLoadSeconds:client.loadSeconds,thresholds,conservativeThresholds:conservative,
    limitations:["Small diagnostic benchmark, not campus accuracy or ownership verification.",
      "Text: 6 validation and 6 held-out test families, manually authored. Each gallery has 3 same-class objects.",
      "COIL query object IDs are odd/even disjoint; fixed 20-object gallery identities overlap across splits.",
      "COIL absent cases remove the exact object, retaining 19 distractors. Views and present/absent pairs are correlated, not independent trials.",
      "COIL images are grayscale lab turntable views. Query angles 0/90/180 degrees; gallery 30 degrees.",
      "Fusion captions are manually authored paraphrases, not independent real user descriptions.",
      "Thresholds use only validation; conservative alternative constrains validation no-match FPR <= 10%, not guaranteed on test.",
      "Homogeneous evidence profiles evaluated here; mixed-profile margin ranking remains a heuristic."],selection,results};
  await fs.writeFile("evaluation/results/clip-only.json",JSON.stringify(report,null,2));
  await fs.writeFile("evaluation/results/thresholds.json",JSON.stringify(thresholds,null,2));
  console.log(JSON.stringify({coldSeconds,warmSeconds,modelLoadSeconds:client.loadSeconds,thresholds,conservative}));
} finally {client.close();}
