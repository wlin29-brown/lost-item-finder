import {afterAll,beforeAll,describe,it,expect} from "vitest";
import type {Server} from "node:http";
import {createApp} from "../src/app";
import {MatchingService} from "../src/services/matchingService";
import {verifyFirebaseToken} from "../src/middleware/verifyFirebaseToken";
import type {MatchableListing} from "../../shared/types/Matching";
let server:Server,base:string;
const q:MatchableListing={id:"q",status:"lost",ownerId:"owner",isResolved:false};
const c:MatchableListing={...q,id:"c",status:"found",ownerId:"finder"};
beforeAll(async()=>{
  const service=new MatchingService({get:async id=>[q,c].find(x=>x.id===id),listVisible:async()=>[q,c]},
    {encode:async items=>items.map(x=>({id:x.id,text:[1,0],image:null,warnings:[]}))});
  const auth=verifyFirebaseToken(async token=>{
    if(token==="invalid")throw new Error("invalid");
    return {uid:token==="owner"?"owner":"other",email:token==="outside"?"user@example.com":"user@brown.edu",email_verified:token!=="unverified"};
  });
  const app=createApp({service,authenticate:auth});
  await new Promise<void>((resolve,reject)=>{server=app.listen(0,"127.0.0.1",error=>error?reject(error):resolve());});
  const address=server.address();if(!address||typeof address==="string")throw new Error("No port");
  base=`http://127.0.0.1:${address.port}`;
});
afterAll(async()=>{await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));});
describe("authenticated matching HTTP contract",()=>{
  it("rejects absent and invalid tokens",async()=>{
    expect((await fetch(`${base}/api/matches/q`)).status).toBe(401);
    expect((await fetch(`${base}/api/matches/q`,{headers:{Authorization:"Bearer invalid"}})).status).toBe(401);
  });
  it("rejects unverified, outside-domain and non-owner callers",async()=>{
    for(const token of ["unverified","outside","other"]){
      expect((await fetch(`${base}/api/matches/q`,{headers:{Authorization:`Bearer ${token}`}})).status).toBe(403);
    }
  });
  it("returns ranking and validates topK",async()=>{
    const headers={Authorization:"Bearer owner"};
    const response=await fetch(`${base}/api/matches/q?topK=3`,{headers});
    expect(response.status).toBe(200);expect((await response.json()).matches[0].listing.id).toBe("c");
    expect((await fetch(`${base}/api/matches/q?topK=0`,{headers})).status).toBe(400);
    expect((await fetch(`${base}/api/matches/q?topK=1&topK=2`,{headers})).status).toBe(400);
    expect((await fetch(`${base}/api/matches/unknown`,{headers})).status).toBe(404);
  });
  it("does not expose demo catalog by default",async()=>{
    expect((await fetch(`${base}/api/demo/listings`)).status).toBe(404);
    expect((await fetch(`${base}/api/listings`,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"})).status).toBe(401);
  });
});
