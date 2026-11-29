import assert from "node:assert/strict";
import fs from "node:fs/promises";
import type {MatchableListing,EvidenceProfile} from "../shared/types/Matching";

export type Case={id:string;kind:string;query:MatchableListing;gallery:MatchableListing[];truth:string[]};
type Split="validation"|"test";
export type Suite={name:string;profile:EvidenceProfile;validation:Case[];test:Case[]};
type Family={split:Split;family:string;category:MatchableListing["category"];gallery:string[];queries:string[]};

export async function buildBenchmark() {
const read=async(p:string)=>JSON.parse(await fs.readFile(p,"utf8"));
const textRows:MatchableListing[]=await read("evaluation/text-listings.json");
const labels=await read("evaluation/text-labels.json");
const captions:Record<string,string>=await read("scripts/coil-captions.json");
const paraphrases:Record<string,string>=await read("evaluation/coil-query-captions.json");
const {families}:{families:Family[]}=await read("evaluation/hard-text.json");
const rows=new Map<string,MatchableListing>(textRows.map(x=>[x.id,x]));
const classes=new Map<string,string>();
const base={status:"found" as const,isResolved:false,ownerId:"benchmark"};
const put=(x:MatchableListing,family?:string)=>{assert(!rows.has(x.id),`duplicate ${x.id}`);rows.set(x.id,x);if(family)classes.set(x.id,family);return x;};
const get=(id:string)=>{const x=rows.get(id);assert(x,`missing ${id}`);return x;};
const textCases=(ids:string[]):Case[]=>ids.map(id=>({id,kind:"reference",query:get(id),gallery:textRows.filter(x=>x.status==="found"&&!x.isResolved),truth:labels.relevant[id]}));
const hard:{validation:Case[];test:Case[]}={validation:[],test:[]};
for(const f of families) {
  assert.equal(f.gallery.length,3);assert.equal(f.queries.length,4);
  const metadata={category:f.category,date:"2026-11-01",location:"Rockefeller Library"};
  const gallery=f.gallery.map((description,i)=>put({...base,...metadata,id:`hard-${f.family}-g${i}`,description},f.family));
  f.queries.forEach((description,i)=>{
    const query=put({...base,...metadata,id:`hard-${f.family}-q${i}`,status:"lost",description},f.family);
    hard[f.split].push({id:query.id,kind:i<2?"same_class_present":"same_class_absent",query,gallery,truth:i<2?[gallery[i].id]:[]});
  });
}
assert(!families.filter(x=>x.split==="test").some(x=>families.some(y=>y.split==="validation"&&y.family===x.family)));

// Shared fixed gallery; odd/even query object identities are held out across splits.
// Gallery distractors overlap. No fine-tuning or test-based threshold selection.
const objectClass:Record<number,string>={1:"duck",2:"wood",3:"car",4:"cat",5:"medicine_box",6:"car",7:"wood",8:"bottle",9:"medicine_box",10:"container",11:"wood",12:"vessel",13:"pig",14:"fitting",15:"container",16:"bottle",17:"vessel",18:"vessel",19:"car",20:"container"};
for(let n=1;n<=20;n++) {
  put({...base,id:`caption-${n}`,description:captions[n]},objectClass[n]);
  put({...base,id:`query-caption-${n}`,status:"lost",description:paraphrases[n]},objectClass[n]);
  for(const angle of [0,6,18,36]) {
    const imageUrl=`obj${n}__${angle}.png`;
    put({...base,id:`photo-${n}-${angle}`,imageUrl},objectClass[n]);
    put({...base,id:`fusion-${n}-${angle}`,imageUrl,description:angle===6?captions[n]:paraphrases[n]},objectClass[n]);
  }
}
const groups={validation:Array.from({length:10},(_,i)=>i*2+1),test:Array.from({length:10},(_,i)=>i*2+2)};
function photoCases(group:number[],profile:"image"|"cross"|"text_image"):Case[] {
  const cases:Case[]=[];
  const add=(query:MatchableListing,target:string,gallery:MatchableListing[],direction:string)=>{
    for(const absent of [false,true]) cases.push({id:`${query.id}-${direction}-${absent?"absent":"present"}`,
      kind:`${direction}_${absent?"absent":"present"}`,query:{...query,status:"lost"},
      gallery:absent?gallery.filter(x=>x.id!==target):gallery,truth:absent?[]:[target]});
  };
  for(const n of group) {
    for(const angle of [0,18,36]) {
      const prefix=profile==="text_image"?"fusion":"photo";
      const target=profile==="cross"?`caption-${n}`:`${prefix}-${n}-6`;
      const gallery=Array.from({length:20},(_,i)=>get(profile==="cross"?`caption-${i+1}`:`${prefix}-${i+1}-6`));
      add(get(`${prefix}-${n}-${angle}`),target,gallery,profile==="cross"?"image_to_text":profile);
    }
    if(profile==="cross") add(get(`query-caption-${n}`),`photo-${n}-6`,Array.from({length:20},(_,i)=>get(`photo-${i+1}-6`)),"text_to_image");
  }
  return cases;
}
const suites:Suite[]=[
  {name:"clip_text_reference",profile:"text",validation:textCases(labels.validation),test:textCases(labels.test)},
  {name:"clip_text_hard",profile:"text",...hard},
  ...(["image","cross","text_image"] as const).map(profile=>({name:`coil_${profile}_stress`,profile,validation:photoCases(groups.validation,profile),test:photoCases(groups.test,profile)})),
];

return {rows,classes,suites};
}
