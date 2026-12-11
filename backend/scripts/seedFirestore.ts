import admin from "../src/database/firebaseAdmin";
import type { Listing } from "../../shared/types/Listing";

/**
 * Inserts realistic sample lost-and-found listings into Firestore.
 *
 * Run from the repository root with:
 *   npm run seed:firestore
 *
 * The deterministic document IDs make this script safe to rerun: existing
 * mock documents are updated, while unrelated listings are left untouched.
 */

const listings: Listing[] = [
  {
    id: "mock-airpods-sci-li",
    title: "White AirPods Pro case",
    description: "White AirPods Pro charging case found on a table near the second-floor study area. The earbuds were not inside.",
    category: "electronics", status: "found", location: "Sciences Library (SciLi)", date: "2026-12-10",
    ownerId: "mock-student-001", isResolved: false, createdAt: "2026-12-10T15:20:00.000Z",
  },
  {
    id: "mock-blue-water-bottle-keeney",
    title: "Blue Hydro Flask water bottle",
    description: "Dark blue insulated water bottle with a few small stickers near the bottom. Left beside the sinks.",
    category: "other", status: "lost", location: "Keeney Quadrangle", date: "2026-12-10",
    ownerId: "mock-student-002", isResolved: false, createdAt: "2026-12-10T18:05:00.000Z",
  },
  {
    id: "mock-calculus-textbook-barus",
    title: "Calculus textbook",
    description: "A used copy of a calculus textbook with handwritten notes and a name written inside the front cover.",
    category: "books", status: "found", location: "Barus & Holley", date: "2026-12-09",
    ownerId: "mock-student-003", isResolved: false, createdAt: "2026-12-09T19:10:00.000Z",
  },
  {
    id: "mock-black-wallet-olney",
    title: "Black leather wallet",
    description: "Slim black leather wallet. It appears to contain several cards; identifying details are intentionally not listed.",
    category: "accessories", status: "lost", location: "Olney-Margolies Athletic Center", date: "2026-12-09",
    ownerId: "mock-student-004", isResolved: false, createdAt: "2026-12-09T22:15:00.000Z",
  },
  {
    id: "mock-gray-scarf-rock",
    title: "Gray knitted scarf",
    description: "Long gray knitted scarf with a small loose thread near one end, found on a chair.",
    category: "clothing", status: "found", location: "Rockefeller Library", date: "2026-12-08",
    ownerId: "mock-student-005", isResolved: false, createdAt: "2026-12-08T16:45:00.000Z",
  },
  {
    id: "mock-keys-engineering-research",
    title: "Keys on a red carabiner",
    description: "Two metal keys and a small blue tag attached to a red carabiner. No identifying information visible.",
    category: "keys", status: "found", location: "Engineering Research Center", date: "2026-12-08",
    ownerId: "mock-student-006", isResolved: false, createdAt: "2026-12-08T20:30:00.000Z",
  },
  {
    id: "mock-student-id-riedman",
    title: "Brown student ID card",
    description: "A Brown ID card was found near the entrance. The cardholder's name and ID number are not included in this public listing.",
    category: "id-cards", status: "found", location: "Rider Hall", date: "2026-12-07",
    ownerId: "mock-student-007", isResolved: false, createdAt: "2026-12-07T13:25:00.000Z",
  },
  {
    id: "mock-charger-amos-house",
    title: "USB-C laptop charger",
    description: "65W white USB-C power adapter with a white cable. Left plugged into an outlet in the common area.",
    category: "electronics", status: "lost", location: "Amos House", date: "2026-12-07",
    ownerId: "mock-student-008", isResolved: false, createdAt: "2026-12-07T17:40:00.000Z",
  },
  {
    id: "mock-green-beanie-campus-center",
    title: "Green knit beanie",
    description: "Dark forest-green knit hat, no visible logo. May have been left near the seating area.",
    category: "clothing", status: "found", location: "Brown University Campus Center", date: "2026-12-06",
    ownerId: "mock-student-009", isResolved: false, createdAt: "2026-12-06T14:00:00.000Z",
  },
  {
    id: "mock-umbrella-ayers",
    title: "Compact black umbrella",
    description: "Small folding black umbrella with a curved handle. Found after the afternoon rain.",
    category: "other", status: "found", location: "Ayers House", date: "2026-12-06",
    ownerId: "mock-student-010", isResolved: false, createdAt: "2026-12-06T19:15:00.000Z",
  },
  {
    id: "mock-airpods-lost-urry",
    title: "AirPods Pro earbuds",
    description: "Lost a pair of AirPods Pro, likely in or around the lecture seating. The case is white and has a small scratch on the back.",
    category: "electronics", status: "lost", location: "Salomon Center", date: "2026-12-05",
    ownerId: "mock-student-011", isResolved: false, createdAt: "2026-12-05T21:05:00.000Z",
  },
  {
    id: "mock-purple-notebook-watson",
    title: "Purple spiral notebook",
    description: "A5-sized purple spiral notebook with handwritten lecture notes. There is a small constellation sticker on the cover.",
    category: "books", status: "found", location: "Watson Institute", date: "2026-12-05",
    ownerId: "mock-student-012", isResolved: false, createdAt: "2026-12-05T16:30:00.000Z",
  },
  {
    id: "mock-silver-ring-hope",
    title: "Silver-colored ring",
    description: "Simple narrow silver-colored band found on the floor. Claimant should be able to describe a distinguishing detail.",
    category: "accessories", status: "found", location: "Hope College", date: "2026-12-04",
    ownerId: "mock-student-013", isResolved: false, createdAt: "2026-12-04T12:50:00.000Z",
  },
  {
    id: "mock-bike-lock-pembroke",
    title: "Small bicycle lock key",
    description: "Single small key on a plain metal ring. Found near the bike racks.",
    category: "keys", status: "lost", location: "Pembroke Campus", date: "2026-12-04",
    ownerId: "mock-student-014", isResolved: false, createdAt: "2026-12-04T18:20:00.000Z",
  },
  {
    id: "mock-red-mittens-antonio",
    title: "Red winter mittens",
    description: "Pair of red fleece mittens, adult size. One mitten has a small dark mark on the palm.",
    category: "clothing", status: "lost", location: "Andrews Dining Hall", date: "2026-12-03",
    ownerId: "mock-student-015", isResolved: false, createdAt: "2026-12-03T20:00:00.000Z",
  },
  {
    id: "mock-calculator-barus-holley",
    title: "TI-84 graphing calculator",
    description: "Black TI-84 graphing calculator with a transparent protective cover. Found under a desk.",
    category: "electronics", status: "found", location: "Barus & Holley", date: "2026-12-03",
    ownerId: "mock-student-016", isResolved: false, createdAt: "2026-12-03T22:10:00.000Z",
  },
  {
    id: "mock-brown-tote-ibc",
    title: "Canvas tote bag",
    description: "Natural canvas tote bag with a small Brown University logo. Contains no personal items in this sample listing.",
    category: "accessories", status: "found", location: "Nelson Fitness Center", date: "2026-12-02",
    ownerId: "mock-student-017", isResolved: false, createdAt: "2026-12-02T17:35:00.000Z",
  },
  {
    id: "mock-glasses-rockefeller",
    title: "Black-framed eyeglasses",
    description: "Black rectangular eyeglasses in a dark blue hard case. Found on a table near the windows.",
    category: "accessories", status: "lost", location: "Rockefeller Library", date: "2026-12-02",
    ownerId: "mock-student-018", isResolved: false, createdAt: "2026-12-02T23:00:00.000Z",
  },
  {
    id: "mock-usb-drive-scili",
    title: "Silver USB flash drive",
    description: "Small silver USB flash drive with a short black loop. Found beside a desktop computer.",
    category: "electronics", status: "found", location: "Sciences Library (SciLi)", date: "2026-12-01",
    ownerId: "mock-student-019", isResolved: false, createdAt: "2026-12-01T15:45:00.000Z",
  },
  {
    id: "mock-blue-folder-steinert",
    title: "Blue document folder",
    description: "Blue plastic folder containing a few sheets of blank paper. No personal documents are described in this listing.",
    category: "other", status: "lost", location: "Steinert Hall", date: "2026-11-30",
    ownerId: "mock-student-020", isResolved: false, createdAt: "2026-11-30T19:25:00.000Z",
  },
  {
    id: "mock-yellow-water-bottle-ec",
    title: "Yellow insulated water bottle",
    description: "Bright yellow reusable bottle with a black screw-top lid, found on a bench outside.",
    category: "other", status: "found", location: "Engineering Research Center", date: "2026-11-29",
    ownerId: "mock-student-021", isResolved: false, createdAt: "2026-11-29T13:10:00.000Z",
  },
  {
    id: "mock-brown-sweatshirt-keeney",
    title: "Brown University sweatshirt",
    description: "Gray crewneck sweatshirt with Brown lettering across the front. Left in a lounge.",
    category: "clothing", status: "found", location: "Keeney Quadrangle", date: "2026-11-28",
    ownerId: "mock-student-022", isResolved: false, createdAt: "2026-11-28T18:55:00.000Z",
  },
  {
    id: "mock-pink-pencil-case-jasper",
    title: "Pink pencil case",
    description: "Small pink zippered pencil pouch with a white star pattern. A few pens were inside when found.",
    category: "other", status: "lost", location: "J. Walter Wilson", date: "2026-11-27",
    ownerId: "mock-student-023", isResolved: false, createdAt: "2026-11-27T16:15:00.000Z",
  },
  {
    id: "mock-watch-olney",
    title: "Digital wristwatch",
    description: "Black digital wristwatch with a plain black band. Found near the gym lockers.",
    category: "accessories", status: "found", location: "Olney-Margolies Athletic Center", date: "2026-11-26",
    ownerId: "mock-student-024", isResolved: true, createdAt: "2026-11-26T21:30:00.000Z",
  },
];

async function main(): Promise<void> {
  if (!admin.apps.length) {
    throw new Error(
      "Firebase Admin is not configured. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY to backend/.env.",
    );
  }

  const collectionName = process.env.FIRESTORE_LISTINGS_COLLECTION || "listings";
  const db = admin.firestore();
  const batch = db.batch();

  for (const listing of listings) {
    const { id, ...data } = listing;
    batch.set(db.collection(collectionName).doc(id), data);
  }

  await batch.commit();
  console.log(`Seeded ${listings.length} mock listings into Firestore collection "${collectionName}".`);
  console.log("Rerunning this script updates these same mock documents; it does not delete other listings.");
}

main().catch((error: unknown) => {
  console.error("Failed to seed Firestore:", error);
  process.exitCode = 1;
});
