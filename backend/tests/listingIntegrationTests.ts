import {afterAll,beforeAll,it,expect} from "vitest";
import type {Server} from "node:http";
import {createApp} from "../src/app";
import {MatchingService} from "../src/services/matchingService";
import {getAllListings,getListingById} from "../src/services/listingService";
import {mockListings} from "../../shared/mocks/mockListings";

let server:Server,base:string;
const initialLength=mockListings.length;
const input={title:"Black Canon camera",description:"Black Canon camera with a red strap and a white owl sticker.",
  status:"lost",category:"electronics",date:"2026-11-01",location:"Rockefeller Library"};
beforeAll(async()=>{
  const service=new MatchingService({get:async id=>getListingById(id),listVisible:async()=>getAllListings()},
    {encode:async items=>items.map(x=>({id:x.id,text:[1,0],image:null,warnings:[]}))});
  const app=createApp({service,demo:true,getDemoListings:getAllListings,authenticate:(_req,res,next)=>{res.locals.userId="demo-user";next();}});
  server=await new Promise<Server>(resolve=>{const s=app.listen(0,"127.0.0.1",()=>resolve(s));});
  const address=server.address();if(!address||typeof address==="string")throw new Error("No port");
  base=`http://127.0.0.1:${address.port}`;
});
afterAll(async()=>{mockListings.splice(initialLength);await new Promise<void>(resolve=>server.close(()=>resolve()));});
const post=(body:unknown)=>fetch(`${base}/api/listings`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});

it("uses one live data source for create, browse, search, detail, and CLIP+rules matching",async()=>{
  const found=await (await post({...input,status:"found"})).json();
  const response=await post({...input,id:"forged",ownerId:"other",isResolved:true,createdAt:"forged"});
  expect(response.status).toBe(201);
  const lost=await response.json();
  expect(lost.ownerId).toBe("demo-user");expect(lost.id).not.toBe("forged");expect(lost.isResolved).toBe(false);
  expect((await (await fetch(`${base}/api/listings`)).json()).some((x:{id:string})=>x.id===lost.id)).toBe(true);
  expect((await (await fetch(`${base}/api/listings/${lost.id}`)).json()).id).toBe(lost.id);
  const search=await (await fetch(`${base}/api/listings/search?keyword=Canon%20owl&status=lost`)).json();
  expect(search.listings.map((x:{id:string})=>x.id)).toEqual([lost.id]);
  expect((await (await fetch(`${base}/api/demo/listings`)).json()).listings.some((x:{id:string})=>x.id===lost.id)).toBe(true);
  const matches=await (await fetch(`${base}/api/matches/${lost.id}`)).json();
  expect(matches.mode).toBe("clip_rules");expect(matches.matches[0].listing.id).toBe(found.id);
});
it("rejects malformed inputs and invalid fields before storing",async()=>{
  const length=getAllListings().length;
  for(const body of [null,{}, {...input,title:1},{...input,category:"bad"},{...input,status:"bad"},
    {...input,date:"2026-02-30"},{...input,imageUrl:"file:///secret"}]) expect((await post(body)).status).toBe(400);
  expect(getAllListings()).toHaveLength(length);
});
it("preserves search validation and health contracts",async()=>{
  expect((await fetch(`${base}/api/listings/search?dateFrom=2026-12-02&dateTo=2026-01-01`)).status).toBe(400);
  expect(await (await fetch(`${base}/api/health`)).json()).toMatchObject({status:"ok",matchingMode:"clip_rules"});
});
