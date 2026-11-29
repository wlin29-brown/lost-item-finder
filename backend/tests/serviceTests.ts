import {describe,it,expect,vi} from "vitest";
import {MatchingService} from "../src/services/matchingService";
import type {MatchableListing,ItemEmbedding} from "../../shared/types/Matching";

const q:MatchableListing={id:"query",status:"lost",isResolved:false,ownerId:"owner",description:"A backpack"};
const c:MatchableListing={...q,id:"candidate",status:"found",ownerId:"finder"};
const vector=(id:string):ItemEmbedding=>({id,text:[1,0],image:null,warnings:[]});
function setup(query:MatchableListing|undefined=q){
  const encode=vi.fn(async(items:MatchableListing[])=>items.map(x=>vector(x.id)));
  const listVisible=vi.fn(async()=>[q,c,{...c,id:"resolved",isResolved:true}]);
  return {service:new MatchingService({get:async()=>query,listVisible},{encode}),encode,listVisible};
}
describe("matching service authorization and failure handling",()=>{
  it("checks ownership before loading models or retrieving candidates",async()=>{
    const {service,encode,listVisible}=setup();
    await expect(service.findMatches("query","other")).rejects.toMatchObject({status:403});
    expect(encode).not.toHaveBeenCalled();expect(listVisible).not.toHaveBeenCalled();
  });
  it("returns 404 and rejects invalid K",async()=>{
    const service=new MatchingService({get:async()=>undefined,listVisible:async()=>[]},{encode:async()=>[]});
    await expect(service.findMatches("missing","owner")).rejects.toMatchObject({status:404});
    await expect(service.findMatches("missing","owner",2.5)).rejects.toMatchObject({status:400});
  });
  it("only encodes eligible visible candidates",async()=>{
    const {service,encode}=setup();
    const result=await service.findMatches("query","owner");
    expect(encode.mock.calls[0][0].map(x=>x.id)).toEqual(["query","candidate"]);
    expect(result.matches[0].listing.id).toBe("candidate");
  });
  it("returns resolved without inference",async()=>{
    const {service,encode}=setup({...q,isResolved:true});
    expect((await service.findMatches("query","owner")).state).toBe("resolved");
    expect(encode).not.toHaveBeenCalled();
  });
  it("reports model failure as 503, not no matches",async()=>{
    const {service,encode}=setup();encode.mockRejectedValueOnce(new Error("model missing"));
    await expect(service.findMatches("query","owner")).rejects.toMatchObject({status:503});
  });
});
