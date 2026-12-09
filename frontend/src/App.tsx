import {useEffect,useState} from "react";
import {MatchingDemoPage} from "./pages/MatchingDemoPage";
import {BrowsePage} from "./pages/BrowsePage";
import {CreateEditListingPage} from "./pages/CreateEditListingPage";
import {ItemDetailsPage} from "./pages/ItemDetailsPage";
import {AuthStatus} from "./components/AuthStatus";
import {subscribeToAuth} from "./services/authService";
import {getMyListings} from "./services/listingService";
export function App(){
  const [page,setPage]=useState<"browse"|"create"|"matching"|"details">("browse");
  const [detailId,setDetailId]=useState<string>("");
  const [query,setQuery]=useState<string>();
  const [session,setSession]=useState<{userId?:string;demo?:boolean;error?:string;ready:boolean}>({ready:false});
  useEffect(()=>{
    let version=0;
    const unsubscribe=subscribeToAuth(()=>{
      const current=++version;
      setSession({ready:false});setQuery(undefined);setPage("browse");
      void getMyListings().then(data=>{if(current===version)setSession({userId:data.userId,demo:data.demo,ready:true});})
        .catch(error=>{if(current===version)setSession({ready:true,error:error.message});});
    });
    return()=>{version++;unsubscribe();};
  },[]);
  const match=(id?:string)=>{setQuery(id);setPage("matching");};
  const showDetails=(id:string)=>{setDetailId(id);setPage("details");};
  return <>
    <nav className="app-nav" aria-label="Main navigation">
      <button aria-current={page==="browse"?"page":undefined} onClick={()=>setPage("browse")}>Browse</button>
      <button aria-current={page==="create"?"page":undefined} onClick={()=>setPage("create")}>Report an item</button>
      <button aria-current={page==="matching"?"page":undefined} onClick={()=>match()}>Find matches</button>
      <div className="auth-status"><AuthStatus/></div>
    </nav>
    <p className="demo-notice">{session.demo?"Local demo · ":""}New listings are kept until the backend restarts.</p>
    {page==="browse"?<BrowsePage onMatch={match} currentUserId={session.userId} onReport={()=>setPage("create")} onDetails={showDetails}/>:
      page==="details"?<ItemDetailsPage id={detailId} onBack={()=>setPage("browse")}/>:
      !session.ready?<main className="page"><p role="status">Checking your account…</p></main>:
      !session.userId?<main className="page"><h1>{page==="create"?"Report an item":"Find your item"}</h1><p role="alert">{session.error??"Sign in with your Brown account to continue."}</p></main>:
      page==="create"?<CreateEditListingPage onCreated={()=>setPage("browse")}/>:
      <MatchingDemoPage key={`${session.userId}:${query??"select"}`} initialId={query}/>}
  </>;
}
