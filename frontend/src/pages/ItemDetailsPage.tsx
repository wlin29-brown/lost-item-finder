import { useEffect, useState } from "react";
import type { Listing } from "../../../shared/types/Listing";
import { getListingById } from "../services/listingService";


// TODO: Load a listing by route id and show its details.
// Shared data shape: import Listing from shared/types/Listing.
export function ItemDetailsPage({ id }: {id: string}) {
  const [listing, setListing] = useState<Listing | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);

useEffect(() => {
  void getListingById(id).then((result) => {
    setListing(result);
    setLoading(false);
  });
}, [id]);

  if (loading) {
    return <main><p>Loading...</p></main>;
  }

  if (!listing) {
    return <main><p>Sorry, item not found :(</p></main>;
  }

  return (
    <main>
      <h1>{listing.title}</h1>
      <p>Description: {listing.description}</p>
      <p>Category: {listing.category}</p>
      <p>Status: {listing.status}</p>
      <p>Location: {listing.location}</p>
      <p>Date: {listing.date}</p>
      
    </main>
  );
}
