import {describe,it,expect} from "vitest";
import {compareDetails,extractDetails} from "../src/matching/detailEvidence";
import {scorePair,DEFAULT_THRESHOLDS} from "../src/matching/scoring";
import {rankMatches} from "../src/matching/rankMatches";
import type {ItemEmbedding,MatchableListing} from "../../shared/types/Matching";
const listing=(id:string,description:string):MatchableListing=>({id,description,status:id==="q"?"lost":"found",ownerId:"u",isResolved:false});
const compare=(a:string,b:string)=>compareDetails({description:a},{description:b});
const fields=(a:string,b:string)=>compare(a,b).conflicts.map(x=>x.field);
const vector=(id:string):ItemEmbedding=>({id,text:[1,0],image:null,warnings:[]});

describe("explicit detail evidence",()=>{
  it("compares colors in the same component instead of mixing bottle, lid and sticker colors",()=>{
    const a="Blue bottle with a red lid and a white moon sticker.";
    expect(fields(a,"Blue bottle with a white lid and a red moon sticker.").sort()).toEqual(["lid.color","mark.color"]);
    expect(fields(a,"Blue bottle. Red lid. White crescent decal.")).toEqual([]);
  });
  it("uses brand aliases but does not treat a fruit sticker as the manufacturer",()=>{
    expect(fields("White Apple earbuds with a red apple sticker.","White Samsung earbuds with a red apple sticker.")).toContain("brand");
    expect(extractDetails({description:"White mug with a red apple sticker."}).brand).toBeUndefined();
    expect(fields("White AirPods Pro.","White Apple earbuds.")).not.toContain("brand");
    expect(extractDetails({description:"Black case for Sony headphones."}).brand).toBeUndefined();
  });
  it("compares known motifs and handles paraphrases without comparing arbitrary text tokens",()=>{
    expect(fields("White mug with a blue bicycle drawing.","White mug with a blue bike illustration.")).toEqual([]);
    expect(fields("Blue bottle with a white moon sticker.","Blue bottle with a white star decal.")).toContain("mark.motif");
    expect(fields("Black bag with a fox badge in red.","Black bag with a red fox patch.")).toEqual([]);
  });
  it("does not penalize an unmentioned or ambiguous attribute",()=>{
    expect(compare("Black Sony headphones with a red cable.","Headphones.").conflicts).toEqual([]);
    expect(fields("Black and white bag.","Black bag.")).toEqual([]);
    expect(fields("Blue or black bag.","Red bag.")).toEqual([]);
    expect(fields("Maybe a blue bag.","Black bag.")).toEqual([]);
    expect(fields("Not a blue bag.","Red bag.")).toEqual([]);
  });
  it("distinguishes no identifying mark from an unmentioned mark",()=>{
    expect(fields("Bottle without stickers.","Bottle with a moon sticker.")).toEqual(["mark.presence"]);
    expect(fields("Bottle.","Bottle with a moon sticker.")).toEqual([]);
  });
  it("compares explicit size, initials and connector standards",()=>{
    expect(fields("Jacket size M.","Jacket size medium.")).toEqual([]);
    expect(fields("Jacket size small.","Jacket size large.")).toContain("size");
    expect(fields("Wallet with initials AB.","Wallet with initials CD.")).toContain("initials");
    expect(fields("White USB-C cable.","White micro USB cable.")).toContain("connector");
  });
  it("keeps unknown and non-English descriptions neutral",()=>{
    expect(compare("sac rouge", "sac bleu").compared).toBe(0);
    expect(compare("A moonflower pattern.","A flower pattern.").conflicts).toEqual([]);
  });
  it("penalizes explicit contradictions but never boosts an incomplete description",()=>{
    const a=listing("q","White Samsung earbuds in a yellow case.");
    const b=listing("b","White Samsung earbuds in a purple case.");
    const result=scorePair(a,b,vector("q"),vector("b"),DEFAULT_THRESHOLDS,{penaltyPerConflict:.24})!;
    expect(result.baseScore).toBe(1);expect(result.score).toBeCloseTo(.76);
    expect(result.detailEvidence.conflicts.map(x=>x.field)).toEqual(["case.color"]);
    expect(result.detailEvidence.conflicts[0].left.evidence).toContain("yellow");
    const unknown=scorePair(a,listing("b","Earbuds."),vector("q"),vector("b"))!;
    expect(unknown.score).toBe(unknown.baseScore);expect(unknown.detailEvidence.penalty).toBe(0);
  });
  it("preserves image-only and image/text scoring when no comparable textual detail exists",()=>{
    const a=listing("q",""),b=listing("b","Blue Sony headphones.");
    const image={...vector("q"),text:null,image:[.4,Math.sqrt(.84)]};
    const result=scorePair(a,b,image,vector("b"))!;
    expect(result.profile).toBe("cross");expect(result.detailEvidence.compared).toBe(0);
    expect(result.score).toBeCloseTo(.4);
  });
  it("filters after detail verification and can return fewer than K results",()=>{
    const a=listing("q","White earbuds in a yellow case.");
    const good=listing("good","White earbuds in a yellow case.");
    const wrong=listing("wrong","Black earbuds in a purple case.");
    const e=[a,good,wrong].map(x=>vector(x.id));
    expect(rankMatches(a,[good,wrong],e).matches.map(x=>x.listing.id)).toEqual(["good"]);
    expect(rankMatches(a,[wrong],e).state).toBe("no_matches");
  });
});
