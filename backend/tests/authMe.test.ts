import {it,expect,vi,beforeEach} from "vitest";
import request from "supertest";
import {createApp} from "../src/app";
import {createAuthentication} from "../src/middleware/authenticate";
import {MatchingService} from "../src/services/matchingService";
import {getAllListings,getListingById} from "../src/services/listingService";
import {mockListings} from "../../shared/mocks/mockListings";

beforeEach(()=>mockListings.length=0);

const fakeUser={uid:"u1",email:"user@brown.edu",displayName:"Jo",createdAt:"2026-01-01T00:00:00.000Z"};

function makeVerifier({gmail=false,brown=false}:{gmail?:boolean;brown?:boolean}){
  return vi.fn(async(token:string)=>{
    if(gmail) return {uid:token,email:"user@gmail.com",email_verified:true};
    if(brown) return {uid:token,email:"user@brown.edu",email_verified:true,name:"Jo"};
    return {uid:token,email:"user@brown.edu",email_verified:true};
  });
}

function setup(load:()=>Promise<any>,upsertUser:typeof import("../src/services/userService").upsertUser=vi.fn(async()=>fakeUser)){
  const service=new MatchingService({get:async id=>getListingById(id),listVisible:async()=>getAllListings()},
    {encode:async items=>items.map(x=>({id:x.id,text:[1,0],image:null,warnings:[]}))});
  return createApp({service,demo:false,getListings:getAllListings,authenticate:createAuthentication(false,load),upsertUser});
}

it("no token -> 401, upsertUser not called",async()=>{
  const load=vi.fn(async()=>makeVerifier({brown:true}));
  const up=vi.fn();
  const app=setup(load,up as any);
  await request(app).get("/api/auth/me").expect(401);
  expect(up).not.toHaveBeenCalled();
});

it("verified @gmail.com -> 403, upsertUser not called",async()=>{
  const load=vi.fn(async()=>makeVerifier({gmail:true}));
  const up=vi.fn();
  const app=setup(load,up as any);
  await request(app).get("/api/auth/me").set("Authorization","Bearer gmail-user").expect(403);
  expect(up).not.toHaveBeenCalled();
});

it("verified @brown.edu with name \"Jo\" -> 200, body is the mocked user, upsertUser called correctly",async()=>{
  const load=vi.fn(async()=>makeVerifier({brown:true}));
  const up=vi.fn(async(input:any)=>({uid:input.uid,email:input.email,displayName:input.displayName,createdAt:"2026-01-01T00:00:00.000Z"}));
  const app=setup(load,up as any);
  const res=await request(app).get("/api/auth/me").set("Authorization","Bearer brown-user").expect(200);
  expect(res.body.uid).toBe("brown-user");
  expect(res.body.email).toBe("user@brown.edu");
  expect(res.body.displayName).toBe("Jo");
  expect(up).toHaveBeenCalledWith({uid:"brown-user",email:"user@brown.edu",displayName:"Jo"});
});

it("GET /api/auth/me?uid=victim -> upsertUser still gets the token's uid",async()=>{
  const load=vi.fn(async()=>makeVerifier({brown:true}));
  const up=vi.fn(async(input:any)=>({uid:input.uid,email:input.email,displayName:input.displayName,createdAt:"2026-01-01T00:00:00.000Z"}));
  const app=setup(load,up as any);
  await request(app).get("/api/auth/me?uid=victim").set("Authorization","Bearer brown-user").expect(200);
  expect(up).toHaveBeenCalledWith({uid:"brown-user",email:"user@brown.edu",displayName:"Jo"});
});

it("upsertUser rejects -> 500",async()=>{
  const load=vi.fn(async()=>makeVerifier({brown:true}));
  const up=vi.fn(async()=>{throw new Error("db error");});
  const app=setup(load,up as any);
  await request(app).get("/api/auth/me").set("Authorization","Bearer brown-user").expect(500);
});
