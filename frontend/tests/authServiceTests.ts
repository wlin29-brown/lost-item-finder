import {beforeEach,afterEach,it,expect,vi} from "vitest";
const mocks=vi.hoisted(()=>({
  auth:{currentUser:null as null|{getIdToken:()=>Promise<string>},authStateReady:vi.fn(async()=>{})},
  popup:vi.fn(),signOut:vi.fn(),subscribe:vi.fn(),
}));
vi.mock("../src/firebase/firebaseConfig",()=>({auth:mocks.auth}));
vi.mock("firebase/auth",()=>({GoogleAuthProvider:class {setCustomParameters(){}},signInWithPopup:mocks.popup,signOut:mocks.signOut,onAuthStateChanged:mocks.subscribe}));
import {signInWithBrown} from "../src/services/authService";
import {createListingMock,getMyListings} from "../src/services/listingService";
import {findMatches} from "../src/services/matchingService";
beforeEach(()=>{vi.clearAllMocks();mocks.auth.currentUser=null;});
afterEach(()=>vi.unstubAllGlobals());
it("accepts Brown accounts and signs out a non-Brown Google account",async()=>{
  mocks.popup.mockResolvedValueOnce({user:{email:"Student@BROWN.EDU"}});
  expect((await signInWithBrown()).email).toBe("Student@BROWN.EDU");
  mocks.popup.mockResolvedValueOnce({user:{email:"user@gmail.com"}});
  await expect(signInWithBrown()).rejects.toThrow("Brown University");
  expect(mocks.signOut).toHaveBeenCalledWith(mocks.auth);
});
it("surfaces popup cancellation errors",async()=>{
  mocks.popup.mockRejectedValueOnce(new Error("Popup closed"));
  await expect(signInWithBrown()).rejects.toThrow("Popup closed");
});
it("attaches the Firebase token to create, personal-list and matching requests without sending ownerId",async()=>{
  mocks.auth.currentUser={getIdToken:async()=>"verified-token"};
  const fetcher=vi.fn(async()=>({ok:true,json:async()=>({})}));vi.stubGlobal("fetch",fetcher);
  const input={title:"Camera",description:"Black",category:"electronics" as const,status:"lost" as const,location:"Rock",date:"2026-11-01"};
  await createListingMock(input,"forged");await getMyListings();await findMatches("item");
  for(const call of fetcher.mock.calls as unknown as [string,RequestInit][])expect(call[1].headers).toMatchObject({Authorization:"Bearer verified-token"});
  const calls=fetcher.mock.calls as unknown as [string,RequestInit][];
  expect(JSON.parse(calls[0][1].body as string)).not.toHaveProperty("ownerId");
  expect(mocks.auth.authStateReady).toHaveBeenCalledTimes(3);
});
