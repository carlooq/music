import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

async function mountWordApi(server) {
  const { default: handleWord } = await import(pathToFileURL(resolve("api/advent-word.js")).href);
  server.middlewares.use("/api/advent-word", handleWord);
}

export default defineConfig({
  plugins: [
    react(),
    { name:"advent-word-api", configureServer:mountWordApi, configurePreviewServer:mountWordApi },
  ],
});
