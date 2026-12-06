import {afterEach,it,expect,vi} from "vitest";
import request from "supertest";
import {createApp} from "../src/app";
import {createAuthentication} from "../src/middleware/authenticate";
import {MatchingService} from "../src/services/matchingService";
import {getAllListings,getListingById} from "../src/services/listingService";
import {mockListings} from "../../shared/mocks/mockListings";

const originalLength=mockListings.length;
afterEach(()=>mockListings.splice(originalLength));
const input={title:"Camera",description:"Black Canon camera with a red strap.",status:"lost",category:"electronics",date:"2026-11-01",location:"Rock"};
function setup(demo=false, unavailable=false) {
  const verify=vi.fn(async(token:string)=>{
    if(token==="expired")throw new Error("expired");
    return {uid:token,email:token==="outside"?"user@example.com":"user@brown.edu",email_verified:token!=="unverified"};
  });
  const load=vi.fn(async()=>unavailable?undefined:verify);
  const service=new MatchingService({get:async id=>getListingById(id),listVisible:async()=>getAllListings()},
    {encode:async items=>items.map(x=>({id:x.id,text:[1,0],image:null,warnings:[]}))});
  return {load,verify,app:createApp({service,demo,getListings:getAllListings,authenticate:createAuthentication(demo,load)})};
}
it("normal mode requires authentication for publishing and personal listings, while search stays public",async()=>{
  const {app,load}=setup();
  await request(app).post("/api/listings").send(input).expect(401);
  await request(app).get("/api/my/listings").expect(401);
  await request(app).get("/api/listings/search").expect(200);
  expect(load).not.toHaveBeenCalled();
});
it("uses verified UID for posting, own-list lookup and matching; rejects another user's query",async()=>{
  const {app}=setup();
  const found=await request(app).post("/api/listings").set("Authorization","Bearer finder").send({...input,status:"found"}).expect(201);
  const lost=await request(app).post("/api/listings").set("Authorization","Bearer owner").send({...input,ownerId:"forged"}).expect(201);
  expect(lost.body.ownerId).toBe("owner");
  const own=await request(app).get("/api/my/listings").set("Authorization","Bearer owner").expect(200);
  expect(own.body.listings.map((x:{id:string})=>x.id)).toEqual([lost.body.id]);
  expect(own.body.demo).toBe(false);
  const matched=await request(app).get(`/api/matches/${lost.body.id}`).set("Authorization","Bearer owner").expect(200);
  expect(matched.body.mode).toBe("clip_rules");expect(matched.body.matches[0].listing.id).toBe(found.body.id);
  await request(app).get(`/api/matches/${lost.body.id}`).set("Authorization","Bearer finder").expect(403);
});
it("rejects expired, unverified and outside-domain tokens on publication",async()=>{
  const {app}=setup();
  for(const [token,status] of [["expired",401],["unverified",403],["outside",403]] as const)
    await request(app).post("/api/listings").set("Authorization",`Bearer ${token}`).send(input).expect(status);
  expect(mockListings).toHaveLength(originalLength);
});
it("demo mode permits explicit demo identity but never falls back for invalid tokens",async()=>{
  const {app,load}=setup(true);
  const demo=await request(app).get("/api/my/listings").expect(200);
  expect(demo.body.userId).toBe("demo-user");expect(load).not.toHaveBeenCalled();
  await request(app).get("/api/my/listings").set("Authorization","Bearer expired").expect(401);
  const real=await request(app).get("/api/my/listings").set("Authorization","Bearer owner").expect(200);
  expect(real.body.userId).toBe("owner");
});
it("missing server configuration returns a clear error instead of accepting a token",async()=>{
  const {app}=setup(false,true);
  const response=await request(app).get("/api/my/listings").set("Authorization","Bearer owner").expect(503);
  expect(response.body.error).toContain("credentials");
});
