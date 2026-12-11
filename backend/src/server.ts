import {LocalEmbeddingClient} from "./matching/embeddingClient";
import {MatchingService} from "./services/matchingService";
import {getAllListings,getListingById} from "./services/listingService";
import {matchingDemoListings} from "../../shared/mocks/matchingListings";
import {createApp} from "./app";
import {loadMatchingConfig} from "./matching/config";
import {LocalQwenProvider} from "./matching/localQwenProvider";
import {createAuthentication} from "./middleware/authenticate";
import {mockListings} from "../../shared/mocks/mockListings";
import {demoBoardListings} from "../../shared/mocks/demoBoardListings";

const demo=process.argv.includes("--demo");
// extra board items for live demos (npm run dev only, tests skip them)
if(demo&&process.argv.includes("--board"))mockListings.push(...demoBoardListings());
const listings=()=>demo?[...getAllListings(),...matchingDemoListings]:getAllListings();

(async () => {
  if (!demo) {
    const { createFireStoreListingStore } = await import("./database/firestoreListingStore");
    const store = await createFireStoreListingStore();
    if (store) { await (await import("./services/listingService")).init(store); }
  }

  const encoder=new LocalEmbeddingClient();
  const config=loadMatchingConfig();

  const qwen=config.mode==="clip_qwen"?new LocalQwenProvider(config.qwen):undefined;
  const service=new MatchingService({get:async id=>getListingById(id)??(demo?matchingDemoListings.find(x=>x.id===id):undefined),listVisible:async()=>listings()},encoder,undefined,
    qwen?{verifier:qwen,candidateK:config.qwen.candidateK}:undefined);
  const app=createApp({service,demo,getListings:listings,authenticate:createAuthentication(demo)});

  const port=Number(process.env.PORT??3001);
  const server=app.listen(port,"127.0.0.1",(err)=>{
    if (err) {
      console.error(`Failed to start server: ${err instanceof Error ? err.message : err}`);
      process.exit(1);
    }
    console.log(`Matching API on http://127.0.0.1:${port} (${demo?"local demo fixtures":"authentication required"}; matching=${service.mode})`);
  });

  let stopping=false;
  function shutdown(){if(stopping)return;stopping=true;encoder.close();server.close();void qwen?.close();}
  process.on("SIGINT",shutdown);process.on("SIGTERM",shutdown);
})().catch((err)=>{console.error("Fatal startup error:",err);process.exit(1);});
