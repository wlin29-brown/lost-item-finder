// rough spots on our hand drawn campus map (x and y are % of the whole map you can drag around)
// match is lowercase words we look for in the typed location
export const campusSpots = [
  { name: "Main Green", x: 43.3, y: 50, match: ["main green", "the green"] },
  { name: "Salomon", x: 51.3, y: 55.3, match: ["salomon"] },
  { name: "Blue Room", x: 52, y: 41.3, match: ["blue room", "faunce"] },
  { name: "The Rock", x: 33.3, y: 70, match: ["rock", "rockefeller"] },
  { name: "List Art Center", x: 25.3, y: 70, match: ["list art", "list "] },
  { name: "SciLi", x: 61.3, y: 64.7, match: ["scili", "sciences library"] },
  { name: "Barus and Holley", x: 70, y: 70, match: ["barus", "b&h", "holley"] },
  { name: "CIT", x: 64.7, y: 35.3, match: [" cit"] },
  { name: "The Ratty", x: 59.3, y: 78.7, match: ["ratty", "sharpe"] },
  { name: "Wriston Quad", x: 48, y: 78, match: ["wriston"] },
  { name: "Nelson", x: 76, y: 26, match: ["nelson", "gym"] },
  { name: "Andrews", x: 43.3, y: 22, match: ["andrews", "pembroke"] }
];

export function findSpot(location: string) {
  const typed = ` ${location.toLowerCase()} `;
  return campusSpots.find((spot) => spot.match.some((word) => typed.includes(word)));
}
