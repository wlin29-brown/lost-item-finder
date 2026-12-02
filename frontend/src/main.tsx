import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowsePage } from "./pages/BrowsePage";
import { CreateEditListingPage } from "./pages/CreateEditListingPage";

// Simple two-page switcher until we add a real router.
function App() {
  const [page, setPage] = useState<"browse" | "create">("browse");
  return (
    <>
      <nav>
        <button type="button" onClick={() => setPage("browse")}>Browse</button>
        <button type="button" onClick={() => setPage("create")}>Report an item</button>
      </nav>
      {page === "browse" ? (
        <BrowsePage />
      ) : (
        <CreateEditListingPage onCreated={() => setPage("browse")} />
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
