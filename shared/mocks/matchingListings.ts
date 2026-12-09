import type {MatchableListing} from "../types/Matching";
const lost={status:"lost" as const,isResolved:false,ownerId:"demo-user"};
const found={status:"found" as const,isResolved:false,ownerId:"demo-finder"};
export const matchingDemoListings:MatchableListing[]=[
  {...lost,id:"demo-bag",title:"Black backpack",description:"Black backpack with a red keychain and two front pockets.",location:"Rock",date:"2026-11-16",category:"accessories"},
  {...found,id:"demo-bag-found",title:"Dark school bag",description:"Dark backpack with two front pockets and a small red keychain.",location:"Rockefeller Library",date:"2026-11-17",category:"accessories"},
  {...found,id:"demo-bag-other",title:"Gray backpack",description:"Gray backpack with one front pocket and no keychain.",location:"Rock",date:"2026-11-16",category:"accessories"},
  {...lost,id:"demo-image-only",imageUrl:"/demo/obj1__0.png"},
  {...found,id:"demo-duck-text",description:"A small plastic toy duck with a round head, a beak and a large dark eye."},
  {...found,id:"demo-duck-photo",imageUrl:"/demo/obj1__6.png"},
  {...lost,id:"demo-text-only",description:"A miniature closed-roof sports car with four wheels and side windows."},
  {...found,id:"demo-car-photo",imageUrl:"/demo/obj3__6.png"},
  {...found,id:"demo-cup-photo",imageUrl:"/demo/obj12__6.png"},
  {...lost,id:"demo-no-match",title:"Purple yoga mat",description:"Rolled purple exercise mat with a carrying strap."},
  {...lost,id:"demo-detail-present",description:"My white AirPods Pro case has a whale decal in blue and scratches near the hinge.",category:"electronics",location:"Rockefeller Library",date:"2026-11-01"},
  {...lost,id:"demo-detail-absent",description:"White AirPods Pro in a white case with a green dinosaur sticker and a scratched hinge.",category:"electronics",location:"Rockefeller Library",date:"2026-11-01"},
  {...found,id:"demo-detail-found",description:"White AirPods Pro in a white case with a blue whale sticker and a scratched hinge.",category:"electronics",location:"Rockefeller Library",date:"2026-11-01"},
  {...found,id:"demo-detail-other",description:"White AirPods Pro in a white case with a red apple sticker and an intact hinge.",category:"electronics",location:"Rockefeller Library",date:"2026-11-01"},
];
