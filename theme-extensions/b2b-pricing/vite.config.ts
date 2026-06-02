import path from "path";
import { defineConfig } from "vite";
import { getOutputDir } from "../vite-utils";

export default defineConfig(({ mode }) => {
  return {
    plugins: [],
    build: {
      rollupOptions: {
        input: path.resolve(__dirname, "src/main.ts"), // Entry file
        output: {
          entryFileNames: "price-edit.js", // Output filename
        },
      },
      outDir: getOutputDir(mode, __dirname), // Specify output directory
      emptyOutDir: false, // Clears the output directory before each build
    },
  };
});
