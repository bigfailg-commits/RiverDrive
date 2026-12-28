import { defineConfig } from "vite";

export default defineConfig({
  base: "/bigfail/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true
  },
  server: {
    host: "0.0.0.0"
  }
});
