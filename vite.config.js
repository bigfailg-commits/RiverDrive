import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset URLs work both at the GitHub Pages project path
  // and when the built game is hosted from a different directory.
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true
  },
  server: {
    host: "0.0.0.0"
  }
});
