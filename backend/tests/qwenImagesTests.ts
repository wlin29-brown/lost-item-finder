import {describe,it,expect,vi} from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {QwenVerifier} from "../src/matching/qwenVerifier";

describe("Qwen local image and verdict cache",()=>{
  it("supports public URL paths, rejects escapes and invalidates verdicts after image edits",async()=>{
    const dir=await fs.mkdtemp(path.join(os.tmpdir(),"qwen-image-test-"));
    const root=path.join(dir,"public");await fs.mkdir(path.join(root,"demo"),{recursive:true});
    const file=path.join(root,"demo","item.png");await fs.writeFile(file,"first");
    await fs.writeFile(path.join(dir,"outside.png"),"outside");
    const fetchMock=vi.spyOn(globalThis,"fetch").mockImplementation(async()=>new Response(JSON.stringify({done:true,done_reason:"stop",message:{content:JSON.stringify({decision:"compatible",conflicts:[],matching_details:[],explanation:"test"})}})));
    try {
      const verifier=new QwenVerifier({baseUrl:"http://127.0.0.1:11435",model:"test",modelDigest:"digest",imageRoot:root,cacheDir:path.join(dir,"cache"),numContext:8192,numPredict:384,seed:42});
      const a={id:"a",status:"lost" as const,ownerId:"u",isResolved:false,imageUrl:"/demo/item.png"};
      const b={...a,id:"b",status:"found" as const,imageUrl:undefined,description:"Item"};
      const first=await verifier.verify(a,b),cached=await verifier.verify(a,b);
      expect(cached.cacheHit).toBe(true);expect(fetchMock).toHaveBeenCalledTimes(1);
      await fs.writeFile(file,"second");const edited=await verifier.verify(a,b);
      expect(edited.key).not.toBe(first.key);expect(fetchMock).toHaveBeenCalledTimes(2);
      await expect(verifier.verify({...a,imageUrl:"../outside.png"},b)).rejects.toThrow("outside image root");
      await expect(verifier.verify({...a,imageUrl:"https://example.com/photo.jpg"},b)).rejects.toThrow("local storage");
      expect(fetchMock).toHaveBeenCalledTimes(2);
    }finally{
      fetchMock.mockRestore();
      const relative=path.relative(await fs.realpath(os.tmpdir()),await fs.realpath(dir));
      if(path.isAbsolute(relative)||path.dirname(relative)!=="."||!relative.startsWith("qwen-image-test-"))throw new Error("Refusing cleanup outside the owned test folder");
      await fs.rm(dir,{recursive:true,force:true});
    }
  });
});
