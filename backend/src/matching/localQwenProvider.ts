import fs from "node:fs/promises";
import {createWriteStream} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {spawn,type ChildProcess} from "node:child_process";
import {type MatchingConfig,localQwenUrl} from "./config";
import {QwenVerifier,type VerificationProvider,type VerificationRecord} from "./qwenVerifier";
import type {MatchableListing} from "../../../shared/types/Matching";

const root=fileURLToPath(new URL("../../../",import.meta.url));
export class LocalQwenProvider implements VerificationProvider {
  private ready?:Promise<QwenVerifier>;
  private child?:ChildProcess;
  private closed=false;
  private queue:Promise<unknown>=Promise.resolve();
  private pending=0;
  constructor(private config:MatchingConfig["qwen"],private imageRoot=process.env.MATCH_IMAGE_ROOT??path.join(root,"public")) {localQwenUrl(config.baseUrl);}
  private async json(route:string,body?:unknown) {
    const response=await fetch(`${this.config.baseUrl.replace(/\/$/,"")}${route}`,{method:body===undefined?"GET":"POST",
      headers:{"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(2000)});
    if(!response.ok)throw new Error(`Ollama ${route} returned HTTP ${response.status}`);
    return response.json();
  }
  private async connect():Promise<QwenVerifier> {
    if(this.closed)throw new Error("Qwen provider is closed");
    let version;
    try{version=await this.json("/api/version");}
    catch(error){
      if(!this.config.autoStart)throw new Error("Qwen server is not running and autoStart is false",{cause:error});
      const exe=path.resolve(root,this.config.runtimePath);await fs.access(exe);
      const cache=path.join(root,".cache");await fs.mkdir(cache,{recursive:true});
      if(this.closed)throw new Error("Qwen provider is closed");
      const log=createWriteStream(path.join(cache,"qwen-api-server.log"),{flags:"a"});
      const child=spawn(exe,["serve"],{cwd:root,windowsHide:true,stdio:["ignore","pipe","pipe"],env:{...process.env,
        OLLAMA_HOST:localQwenUrl(this.config.baseUrl).host,OLLAMA_MODELS:path.resolve(root,this.config.modelCache),OLLAMA_NO_CLOUD:"1",OLLAMA_NUM_PARALLEL:"1",OLLAMA_MAX_LOADED_MODELS:"1",OLLAMA_CONTEXT_LENGTH:String(this.config.numContext)}});
      this.child=child;
      child.stdout?.pipe(log,{end:false});child.stderr?.pipe(log,{end:false});
      let startupError:Error|undefined;
      log.on("error",error=>{startupError=error;child.kill();});
      child.once("error",error=>{startupError=error;log.end();});
      child.once("exit",()=>{if(this.child===child)this.child=undefined;log.end();});
      const deadline=Date.now()+15000;
      while(Date.now()<deadline&&!this.closed) {
        if(startupError)throw startupError;
        try{version=await this.json("/api/version");break;}catch{await new Promise(resolve=>setTimeout(resolve,250));}
      }
      if(!version)throw new Error("Project Ollama did not start; inspect .cache/qwen-api-server.log");
    }
    if(typeof version.version!=="string")throw new Error("The configured server is not an Ollama runtime");
    const tags=await this.json("/api/tags");
    const model=tags.models?.find((x:{name:string})=>x.name===this.config.model);
    if(!model||model.remote_model||model.remote_host)throw new Error("Configured local Qwen weights are not cached. Run the model setup/pull commands in README.");
    const show=await this.json("/api/show",{model:this.config.model});
    if(!show.capabilities?.includes("vision"))throw new Error("Configured Qwen model/runtime does not support image input");
    if(this.closed)throw new Error("Qwen provider is closed");
    return new QwenVerifier({...this.config,modelDigest:model.digest,imageRoot:this.imageRoot,
      cacheDir:path.join(root,".cache/qwen-api-verdicts",String(version.version))});
  }
  verify(a:MatchableListing,b:MatchableListing):Promise<VerificationRecord> {
    if(this.closed)return Promise.reject(new Error("Qwen provider is closed"));
    if(this.pending>=8)return Promise.reject(new Error("Qwen verification is busy; please retry"));
    this.pending++;
    const work=this.queue.then(async()=>{
      if(this.closed)throw new Error("Qwen provider is closed");
      try {
        this.ready??=this.connect();
        return await(await this.ready).verify(a,b);
      }catch(error){this.ready=undefined;throw error;}
    });
    this.queue=work.catch(()=>undefined);
    return work.finally(()=>{this.pending--;});
  }
  async close() {
    this.closed=true;
    // A manually started/shared server is never stopped by the application.
    const child=this.child;
    if(child) {
      try{await this.json("/api/generate",{model:this.config.model,keep_alive:0});}catch{/* Stop only our own child below. */}
      child.kill();this.child=undefined;
    }
  }
}
