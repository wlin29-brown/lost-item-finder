import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowsePage } from "./pages/BrowsePage";
import { CreateEditListingPage } from "./pages/CreateEditListingPage";
import { ItemDetailsPage } from "./pages/ItemDetailsPage";
import { mockListings } from "../../shared/mocks/mockListings";
import "./styles.css";

// Simple two-page switcher until we add a real router.
function App() {
  const [page, setPage] = useState<"browse" | "create" | "details">("browse");
  // Which listing the user clicked on. null means "nothing picked yet".
  const [selectedId, setSelectedId] = useState<string | null>(null);

  function openListing(id: string) {
    setSelectedId(id);
    setPage("details");
  }

  return (
    <>
      <nav>
        <button type="button" onClick={() => setPage("browse")}>Browse</button>
        <button type="button" onClick={() => setPage("create")}>Report an item</button>
        <button type="button" onClick={() => setPage("details")}>Item details</button>

      </nav>
      {page === "browse" && <BrowsePage onSelectListing={openListing} />}
  {page === "create" && <CreateEditListingPage onCreated={() => setPage("browse")} />}
  {page === "details" && <ItemDetailsPage id={selectedId ?? mockListings[0].id} />} 
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
