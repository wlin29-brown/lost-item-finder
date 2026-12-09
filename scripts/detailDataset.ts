import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {buildBenchmark,type Case} from "./matchingDataset";
import type {MatchableListing} from "../shared/types/Matching";

export async function buildDetailBenchmark() {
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
  return {rows,classes,suites};
}
