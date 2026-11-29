import {describe,it,expect,vi} from "vitest";
import {loadMatchingConfig} from "../src/matching/config";
import defaults from "../src/matching/hyperparameters.json";
import {MatchingService} from "../src/services/matchingService";
import type {MatchableListing,ItemEmbedding} from "../../shared/types/Matching";
import type {VerificationProvider,VerificationRecord} from "../src/matching/qwenVerifier";

const query:MatchableListing={id:"q",status:"lost",ownerId:"owner",isResolved:false,description:"Blue bottle"};
const candidate={...query,id:"b",status:"found" as const,ownerId:"finder"};
const vec=(id:string,text:number[]|null=[1,0],image:number[]|null=null):ItemEmbedding=>({id,text,image,warnings:[]});
const verdict=(decision:"compatible"|"different"|"insufficient"="compatible"):VerificationRecord=>({key:"key",verification:{decision,conflicts:decision==="different"?["different item"]:[],matching_details:[],explanation:"Test result"},wallSeconds:0,loadSeconds:0,promptSeconds:0,decodeSeconds:0,inputTokens:0,outputTokens:0,cacheHit:false});
function setup(items:MatchableListing[]=[candidate],embeddings:ItemEmbedding[]=[vec("q"),vec("b")],q=query) {
  const verify=vi.fn<VerificationProvider["verify"]>().mockResolvedValue(verdict());
  const repo={get:async()=>q,listVisible:async()=>items};
  const encoder={encode:vi.fn(async()=>embeddings)};
  return {verify,repo,encoder,service:new MatchingService(repo,encoder,undefined,{verifier:{verify},candidateK:5})};
}
describe("matching mode configuration",()=>{
  it("defaults to existing CLIP plus rules and permits explicit file or environment selection",()=>{
    expect(loadMatchingConfig({}).mode).toBe("clip_rules");
    expect(loadMatchingConfig({MATCH_MODE:"clip_qwen"}).mode).toBe("clip_qwen");
    expect(loadMatchingConfig({}, {...defaults,mode:"clip_qwen"}).mode).toBe("clip_qwen");
    expect(loadMatchingConfig({MATCH_MODE:"clip_rules"},{...defaults,mode:"clip_qwen"}).mode).toBe("clip_rules");
  });
  it("rejects typo modes and invalid or remote Qwen settings",()=>{
    expect(()=>loadMatchingConfig({MATCH_MODE:"qwen"})).toThrow();
    for(const qwen of [{...defaults.qwen,candidateK:0},{...defaults.qwen,temperature:NaN},{...defaults.qwen,baseUrl:"https://example.com"},{...defaults.qwen,numContext:1}])
      expect(()=>loadMatchingConfig({}, {...defaults,qwen})).toThrow();
  });
});
describe("switchable matching service",()=>{
  it("never calls a verifier in the default path",async()=>{
    const {repo,encoder,verify}=setup();
    const result=await new MatchingService(repo,encoder).findMatches("q","owner");
    expect(result.mode).toBe("clip_rules");expect(result.matches[0].listing.id).toBe("b");expect(verify).not.toHaveBeenCalled();
  });
  it("can accept cross-modal candidates below the original CLIP cutoff",async()=>{
    const q={...query,description:undefined,imageUrl:"/uploads/bottle.png"};
    const {service}=setup([candidate],[vec("q",null,[1,0]),vec("b",[.2,Math.sqrt(.96)])],q);
    const result=await service.findMatches("q","owner");
    expect(result.mode).toBe("clip_qwen");expect(result.matches[0].score).toBeCloseTo(.2);
    expect(result.matches[0].threshold).toBeNull();expect(result.matches[0].acceptance).toBe("qwen_verdict");
    expect(result.matches[0].verification?.decision).toBe("compatible");
  });
  it("applies candidateK before verification and does not fill rejected slots",async()=>{
    const {repo,encoder,verify}=setup([candidate,{...candidate,id:"c"}],[vec("q"),vec("b"),vec("c",[.9,Math.sqrt(.19)])]);
    verify.mockResolvedValue(verdict("different"));
    const result=await new MatchingService(repo,encoder,undefined,{verifier:{verify},candidateK:1}).findMatches("q","owner",3);
    expect(verify).toHaveBeenCalledTimes(1);expect(verify.mock.calls[0][1].id).toBe("b");
    expect(result.state).toBe("no_matches");expect(result.reviewed).toBe(1);
  });
  it("honors return K and propagates verification reasons",async()=>{
    const {service,verify}=setup([candidate,{...candidate,id:"c"}],[vec("q"),vec("b"),vec("c")]);
    const result=await service.findMatches("q","owner",1);
    expect(verify).toHaveBeenCalledTimes(2);expect(result.matches).toHaveLength(1);
    expect(result.matches[0].verification?.explanation).toBe("Test result");
  });
  it("returns information insufficiency when every reviewed candidate is uncertain",async()=>{
    const {service,verify}=setup();verify.mockResolvedValue(verdict("insufficient"));
    expect((await service.findMatches("q","owner")).state).toBe("insufficient_evidence");
  });
  it("checks authorization and resolution before any verification",async()=>{
    const {service,verify,encoder}=setup();
    await expect(service.findMatches("q","other")).rejects.toMatchObject({status:403});
    expect(verify).not.toHaveBeenCalled();expect(encoder.encode).not.toHaveBeenCalled();
    const resolved=setup([],[],{...query,isResolved:true});
    expect((await resolved.service.findMatches("q","owner")).state).toBe("resolved");expect(resolved.verify).not.toHaveBeenCalled();
  });
  it("does not start Qwen for empty or unscorable galleries",async()=>{
    const empty=setup([],[vec("q")]);expect((await empty.service.findMatches("q","owner")).state).toBe("no_matches");expect(empty.verify).not.toHaveBeenCalled();
    const missing=setup([candidate],[vec("q",null),vec("b")]);expect((await missing.service.findMatches("q","owner")).state).toBe("insufficient_evidence");expect(missing.verify).not.toHaveBeenCalled();
  });
  it("removes failed photos before text-only verification and keeps their warnings",async()=>{
    const {service,verify}=setup([candidate],[{...vec("q"),warnings:["image_unavailable"]},vec("b")],{...query,imageUrl:"/missing.png"});
    const result=await service.findMatches("q","owner");
    expect(verify.mock.calls[0][0].imageUrl).toBeUndefined();expect(result.warnings).toEqual(["image_unavailable"]);
  });
  it("returns 503 on verifier failure rather than silently using rules or reporting no match",async()=>{
    const {service,verify}=setup();verify.mockRejectedValue(new Error("offline"));
    const spy=vi.spyOn(console,"error").mockImplementation(()=>undefined);
    try{await expect(service.findMatches("q","owner")).rejects.toMatchObject({status:503});}finally{spy.mockRestore();}
  });
  it("does not return partial matches when a later candidate verification fails",async()=>{
    const {service,verify}=setup([candidate,{...candidate,id:"c"}],[vec("q"),vec("b"),vec("c")]);
    verify.mockResolvedValueOnce(verdict()).mockRejectedValueOnce(new Error("model disconnected"));
    const spy=vi.spyOn(console,"error").mockImplementation(()=>undefined);
    try{await expect(service.findMatches("q","owner",1)).rejects.toMatchObject({status:503});expect(verify).toHaveBeenCalledTimes(2);}finally{spy.mockRestore();}
  });
});
