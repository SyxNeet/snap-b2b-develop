import path from "path";
import { defineConfig } from "vite";
import { getOutputDir } from "../vite-utils";

export default defineConfig(({ mode }) => ({
  plugins: [],
  build: {
    rollupOptions: {
      input: path.resolve(__dirname, "src/main.ts"), // Entry file
      output: {
        entryFileNames: "index.js", // Output filename
        format: "iife", // Output format
      },
    },
    outDir: getOutputDir(mode, __dirname, "./dist"), // Specify output directory
    emptyOutDir: false, // Clears the output directory before each build
  },
}));
