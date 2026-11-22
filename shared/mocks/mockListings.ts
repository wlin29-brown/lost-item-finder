import type { Listing } from "../types/Listing";

// Shared mock data: use this same shape in frontend and backend tests.
export const mockListings: Listing[] = [
  {
    id: "listing-001",
    title: "Blue Hydro Flask",
    description: "Blue 32 oz water bottle with stickers on the side.",
    category: "other",
    status: "lost",
    location: "SciLi",
    date: "2026-11-19",
    ownerId: "mock-user-1",
    isResolved: false,
    createdAt: "2026-11-19T14:30:00.000Z"
  },
  {
    id: "listing-002",
    title: "Found AirPods case",
    description: "White AirPods case found near the Rock entrance.",
    category: "electronics",
    status: "found",
    location: "Rockefeller Library",
    date: "2026-11-20",
    ownerId: "mock-user-2",
    isResolved: false,
    createdAt: "2026-11-20T16:10:00.000Z"
  },
  {
    id: "listing-003",
    title: "Black North Face jacket",
    description: "Black jacket left in a lecture room. Size medium.",
    category: "clothing",
    status: "lost",
    location: "Barus and Holley",
    date: "2026-11-18",
    ownerId: "mock-user-3",
    isResolved: false,
    createdAt: "2026-11-18T20:00:00.000Z"
  },
  {
    id: "listing-004",
    title: "Brown student ID",
    description: "Student ID card found on the Main Green.",
    category: "id-cards",
    status: "found",
    location: "Main Green",
    date: "2026-11-21",
    ownerId: "mock-user-4",
    isResolved: false,
    createdAt: "2026-11-21T12:00:00.000Z"
  }
];
