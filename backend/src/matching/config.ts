import defaults from "./hyperparameters.json";
import type {MatchingMode} from "../../../shared/types/Matching";

export interface MatchingConfig {
  mode:MatchingMode;
  qwen:{autoStart:boolean;baseUrl:string;model:string;candidateK:number;numContext:number;numPredict:number;temperature:number;seed:number;timeoutMs:number;keepAlive:string;runtimePath:string;modelCache:string};
}
export function localQwenUrl(value:string) {
  const url=new URL(value);
  if(url.protocol!=="http:"||!["127.0.0.1","localhost","[::1]"].includes(url.hostname)||url.username||url.password||url.search||url.hash||url.pathname!=="/")throw new Error("Qwen URL must be a local HTTP origin");
  return url;
}
export function loadMatchingConfig(env:NodeJS.ProcessEnv=process.env,source:unknown=defaults):MatchingConfig {
  const config=structuredClone(source) as MatchingConfig;
  if(env.MATCH_MODE!==undefined)config.mode=env.MATCH_MODE as MatchingMode;
  if(!["clip_rules","clip_qwen"].includes(config.mode))throw new Error("MATCH_MODE / matching mode must be clip_rules or clip_qwen");
  const q=config.qwen;if(!q||typeof q.autoStart!=="boolean")throw new Error("Invalid Qwen configuration");
  localQwenUrl(q.baseUrl);
  for(const [name,min,max] of [["candidateK",1,20],["numContext",2048,32768],["numPredict",128,2048],["timeoutMs",1000,600000],["seed",0,2147483647]] as const)
    if(!Number.isInteger(q[name])||q[name]<min||q[name]>max)throw new Error(`Invalid Qwen ${name}: expected integer ${min}..${max}`);
  if(!Number.isFinite(q.temperature)||q.temperature<0||q.temperature>2)throw new Error("Invalid Qwen temperature");
  if(typeof q.keepAlive!=="string"||!/^\d+(s|m|h)$/.test(q.keepAlive))throw new Error("Invalid Qwen keepAlive (e.g. 5m)");
  for(const key of ["model","runtimePath","modelCache"] as const)if(typeof q[key]!=="string"||!q[key].trim())throw new Error(`Invalid Qwen ${key}`);
  return config;
}
