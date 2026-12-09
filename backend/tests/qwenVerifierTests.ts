import {describe,it,expect} from "vitest";
import {QwenVerifier,validateVerification,acceptsVerification} from "../src/matching/qwenVerifier";
describe("experimental Qwen verification contract",()=>{
  it("accepts a compatible verdict only when no explicit conflicts are reported",()=>{
    const v=validateVerification({decision:"compatible",conflicts:[],matching_details:["blue bottle"],explanation:"Same described details."});
    expect(acceptsVerification(v)).toBe(true);
    expect(acceptsVerification({...v,conflicts:["different brand"]})).toBe(false);
    expect(acceptsVerification({...v,decision:"insufficient"})).toBe(false);
    expect(acceptsVerification({...v,decision:"different"})).toBe(false);
  });
  it("treats malformed model output as an error",()=>{
    expect(()=>validateVerification({decision:"yes"})).toThrow();
    expect(()=>validateVerification({decision:"compatible",conflicts:[],matching_details:[],explanation:7})).toThrow();
  });
  it("does not permit accidentally sending benchmark images to a remote model server",()=>{
    expect(()=>new QwenVerifier({baseUrl:"https://example.com",model:"x",modelDigest:"x",imageRoot:".",cacheDir:".",numContext:8192,numPredict:384,seed:42})).toThrow();
  });
});
