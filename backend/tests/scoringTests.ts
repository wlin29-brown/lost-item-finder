import {describe,it,expect} from "vitest";
import {cosine,metadataScore,scorePair,DEFAULT_THRESHOLDS} from "../src/matching/scoring";
import {rankMatches} from "../src/matching/rankMatches";
import type {ItemEmbedding,MatchableListing} from "../../shared/types/Matching";

const a:MatchableListing={id:"A",status:"lost",ownerId:"u",isResolved:false};
const b:MatchableListing={...a,id:"B",status:"found"};
const vec=(id:string,values:Partial<ItemEmbedding>={}):ItemEmbedding=>({id,text:null,image:null,warnings:[],...values});
describe("matching evidence",()=>{
  it("computes cosine and handles missing, zero and invalid vectors",()=>{
    expect(cosine([2,0],[4,3])).toBeCloseTo(.8);
    expect(cosine([0,0],[1,0])).toBeNull();
    expect(cosine(null,[1,0])).toBeNull();
    expect(()=>cosine([1],[1,0])).toThrow();
    expect(()=>cosine([NaN],[1])).toThrow();
  });
  it("scores image-only versus text-only with no metadata in both directions",()=>{
    const photo=vec("A",{image:[1,0]}),text=vec("B",{text:[.3,Math.sqrt(.91)]});
    const forward=scorePair(a,b,photo,text)!;
    const reverse=scorePair(b,a,text,photo)!;
    expect(forward.profile).toBe("cross"); expect(forward.score).toBeCloseTo(.3);
    expect(reverse.score).toBeCloseTo(forward.score);
    expect(forward.weights).toEqual({imageText:1}); expect(forward.components.metadata).toBeNull();
    expect(rankMatches(a,[b],[photo,text],3,{...DEFAULT_THRESHOLDS,cross:.27}).matches).toHaveLength(1);
  });
  it("uses the shared CLIP text embedding for text comparisons",()=>{
    const result=scorePair(a,b,vec("A",{text:[1,0]}),vec("B",{text:[.8,.6]}))!;
    expect(result.profile).toBe("text"); expect(result.score).toBeCloseTo(.8);
    expect(result.weights).toEqual({text:1});
  });
  it("falls back when one image is unavailable without zero penalty",()=>{
    const result=scorePair(a,b,vec("A",{text:[1,0],image:[1,0]}),vec("B",{text:[1,0]}))!;
    expect(result.score).toBe(1); expect(result.profile).toBe("text");
  });
  it("combines text and image with no cross-signal double counting",()=>{
    const result=scorePair(a,b,vec("A",{text:[1,0],image:[1,0]}),vec("B",{text:[1,0],image:[0,1]}))!;
    expect(result.score).toBeCloseTo(.65); expect(result.profile).toBe("text_image");
  });
  it("does not match on metadata alone, and distinguishes unscorable input",()=>{
    expect(scorePair({...a,location:"Rock"},{...b,location:"Rock"},vec("A"),vec("B"))).toBeNull();
    expect(rankMatches(a,[b],[]).state).toBe("insufficient_evidence");
  });
  it("supports image-only pairs",()=>{
    expect(scorePair(a,b,vec("A",{image:[1,0]}),vec("B",{image:[1,0]}))?.profile).toBe("image");
  });
  it("handles optional metadata and soft date/category differences",()=>{
    expect(metadataScore(a,b)).toBeNull();
    expect(metadataScore({...a,category:"other"},{...b,category:"other"})).toBeNull();
    expect(metadataScore({...a,location:"Sci-Li"},{...b,location:"Sciences Library"})).toBe(1);
    expect(metadataScore({...a,date:"2026-02-30"},{...b,date:"2026-02-28"})).toBeNull();
    const result=scorePair({...a,category:"books"},{...b,category:"other"},vec("A",{text:[1,0]}),vec("B",{text:[1,0]}))!;
    expect(result.score).toBe(1);
  });
  it("caps metadata influence at ten percent",()=>{
    const result=scorePair({...a,location:"Rock"},{...b,location:"Rock"},vec("A",{text:[0,1]}),vec("B",{text:[1,0]}))!;
    expect(result.score).toBeCloseTo(.1);
  });
  it("filters self, same kind and resolved items; handles resolved query",()=>{
    const embeddings=[vec("A",{text:[1,0]}),vec("B",{text:[1,0]})];
    expect(rankMatches(a,[a,b,{...b,id:"C",isResolved:true},{...a,id:"D"}],embeddings).matches.map(x=>x.listing.id)).toEqual(["B"]);
    expect(rankMatches({...a,isResolved:true},[b],embeddings).state).toBe("resolved");
  });
  it("applies threshold inclusively and deterministic top K",()=>{
    const rows=[b,{...b,id:"C"}];
    const embeddings=[vec("A",{text:[1,0]}),...rows.map(x=>vec(x.id,{text:[.8,.6]}))];
    expect(rankMatches(a,rows,embeddings,1,{...DEFAULT_THRESHOLDS,text:.8}).matches.map(x=>x.listing.id)).toEqual(["B"]);
    expect(rankMatches(a,rows,embeddings,3,{...DEFAULT_THRESHOLDS,text:.81}).state).toBe("no_matches");
  });
  it("handles empty gallery and rejects invalid options",()=>{
    const e=[vec("A",{text:[1,0]})];
    expect(rankMatches(a,[],e).state).toBe("no_matches");
    expect(()=>rankMatches(a,[b,b],e)).toThrow();
    expect(()=>rankMatches(a,[],e,0)).toThrow();
    expect(()=>rankMatches(a,[],e,3,{...DEFAULT_THRESHOLDS,cross:NaN})).toThrow();
  });
  it("orders mixed evidence by normalized threshold margin, not raw cosine",()=>{
    const textOnly={...b,id:"text"},imageOnly={...b,id:"image"};
    const e=[vec("A",{image:[1,0]}),vec("text",{text:[.5,Math.sqrt(.75)]}),vec("image",{image:[.83,Math.sqrt(1-.83**2)]})];
    expect(rankMatches(a,[textOnly,imageOnly],e).matches.map(x=>x.listing.id)).toEqual(["text","image"]);
  });
  it("rejects a same-class candidate even with identical metadata if its score is below threshold",()=>{
    const query={...a,category:"accessories" as const,date:"2026-11-01",location:"Rock"};
    const candidate={...b,category:query.category,date:query.date,location:query.location};
    // Matching metadata raises .8 to .82 but must not bypass the .9 content-profile threshold.
    const e=[vec("A",{text:[1,0]}),vec("B",{text:[.8,.6]})];
    const result=rankMatches(query,[candidate],e,3,{...DEFAULT_THRESHOLDS,text:.9});
    expect(result.state).toBe("no_matches");expect(result.considered).toBe(1);
    expect(result.unscorable).toBe(0);expect(result.matches).toEqual([]);
  });
  it("does not fill top K with same-class distractors after the correct item is removed",()=>{
    const candidates=[b,{...b,id:"C"}];
    const e=[vec("A",{image:[1,0]}),vec("B",{image:[.95,Math.sqrt(1-.95**2)]}),vec("C",{image:[.8,.6]})];
    const thresholds={...DEFAULT_THRESHOLDS,image:.9};
    expect(rankMatches(a,candidates,e,3,thresholds).matches.map(x=>x.listing.id)).toEqual(["B"]);
    expect(rankMatches(a,candidates.slice(1),e,3,thresholds).state).toBe("no_matches");
  });
  it("cannot infer physical identity when two items have indistinguishable evidence",()=>{
    const candidates=[b,{...b,id:"C"}];
    const e=[vec("A",{text:[1,0]}),vec("B",{text:[1,0]}),vec("C",{text:[1,0]})];
    const result=rankMatches(a,candidates,e);
    expect(result.matches.map(x=>x.listing.id)).toEqual(["B","C"]);
    expect(result.matches[0].score).toBe(result.matches[1].score);
  });
  it("rejects weak cross-modal evidence in both directions without missing metadata becoming a zero score",()=>{
    const photo=vec("A",{image:[1,0]}),text=vec("B",{text:[.2,Math.sqrt(.96)]});
    const thresholds={...DEFAULT_THRESHOLDS,cross:.3};
    expect(scorePair(a,b,photo,text,thresholds)?.score).toBeCloseTo(.2);
    expect(rankMatches(a,[b],[photo,text],3,thresholds).state).toBe("no_matches");
    expect(rankMatches(b,[a],[photo,text],3,thresholds).state).toBe("no_matches");
  });
});
