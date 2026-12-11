import type { Listing } from "../types/Listing";

// extra stuff for the board in demo mode only
// times are relative to now so there's always something from today
export function demoBoardListings(now = Date.now()): Listing[] {
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();
  const item = (id: string, h: number, rest: Omit<Listing, "id" | "date" | "createdAt" | "ownerId">): Listing => ({
    id, ownerId: "demo-board", date: hoursAgo(h).slice(0, 10), createdAt: hoursAgo(h), ...rest
  });
  return [
    item("board-hoodie", 2, { title: "Grey Brown hoodie", description: "left it on a chair at the Ratty during lunch rush. size L, small coffee stain on the left sleeve. it was my roommate's so pls 🙏", category: "clothing", status: "lost", location: "Sharpe Refectory (the Ratty)", isResolved: false }),
    item("board-charger", 4, { title: "MacBook charger", description: "white USB-C charger still plugged in by the windows on the 3rd floor. I left it with the front desk if it's yours", category: "electronics", status: "found", location: "CIT 3rd floor", isResolved: false }),
    item("board-airpods", 6, { title: "AirPods Pro, right one only", description: "just the right AirPod, no case. found it under a seat after my 10am in Salomon 101", category: "electronics", status: "found", location: "Salomon Center", isResolved: false }),
    item("board-keys", 27, { title: "Keys on a mango keychain", description: "two dorm keys and a little rubber mango keychain. think they fell out of my tote walking back from the Main Green", category: "keys", status: "lost", location: "Wriston Quad", isResolved: false }),
    item("board-bottle", 30, { title: "Green Owala water bottle", description: "sage green Owala, lots of stickers, one says 'hydrate or diedrate'. left it at the gym", category: "other", status: "lost", location: "Nelson Fitness Center", isResolved: false }),
    item("board-earring", 70, { title: "Gold hoop earring", description: "one small gold hoop on the floor near the coffee line. it's in an envelope at the Blue Room register", category: "accessories", status: "found", location: "Blue Room", isResolved: false }),
    item("board-idcard", 80, { title: "Brown ID, first name Maya", description: "found a Brown ID on a bench outside the Rock. only putting the first name here, message me to get it back", category: "id-cards", status: "found", location: "Rockefeller Library", isResolved: false }),
    item("board-notebook", 120, { title: "Spiral notebook with ENGN notes", description: "blue spiral notebook, all my ENGN 30 sketches are in it. finals week so I really need it back", category: "books", status: "lost", location: "Barus and Holley 166", isResolved: false }),
    item("board-calc", 100, { title: "Stewart calc textbook", description: "multivariable calc book with a lot of pencil notes inside. owner picked it up, thank you!!", category: "books", status: "found", location: "Barus and Holley", isResolved: true }),
    item("board-umbrella", 150, { title: "Black umbrella", description: "big black umbrella with a wooden handle, left it after class. got it back from the front desk", category: "other", status: "lost", location: "List Art Center", isResolved: true })
  ];
}
