import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";
import { getOutputDir } from "../vite-utils.ts";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: getOutputDir(mode, __dirname),
    rollupOptions: {
      input: {
        ["quick-order-form"]: "src/main.jsx",
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
      },
    },
    watch: {},
    emptyOutDir: false,
  },
}));
