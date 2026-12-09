import { defineConfig } from "vite";
import {fileURLToPath} from "node:url";

export default defineConfig({
  publicDir: fileURLToPath(new URL("../public", import.meta.url)),
  esbuild: {jsx: "automatic"},
  server: {
    port: 5173,
    host: "127.0.0.1",
    fs: {allow: [".."]},
    proxy: {
      "/api": process.env.MATCH_API_URL ?? "http://127.0.0.1:3001"
    }
  }
});
