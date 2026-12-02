import express from "express";
import cors from "cors";
import listingRoutes from "./routes/listingRoutes";
import searchRoutes from "./routes/searchRoutes";

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Mount the specific search route before /:id so "search" is not treated as an item id.
app.use("/api/listings/search", searchRoutes);
app.use("/api/listings", listingRoutes);

app.listen(port, () => {
  console.log(`Lost-and-Found API listening on http://localhost:${port}`);
});
