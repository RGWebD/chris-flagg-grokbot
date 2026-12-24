import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  publicDir: "public",
  build: {
    outDir: "docs",
    emptyOutDir: true,
    assetsDir: "assets",
    sourcemap: false,
  },
});
