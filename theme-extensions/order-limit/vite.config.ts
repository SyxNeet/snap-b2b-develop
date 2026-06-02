import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { getOutputDir } from "../vite-utils";

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  build: {
    outDir: getOutputDir(mode, __dirname), // thư mục build ra ngoài
    emptyOutDir: false,
    rollupOptions: {
      input: {
        "order-limit": "./src/main.tsx",
      },
      output: {
        entryFileNames: "order-limit.js",
        assetFileNames: "order-limit.css",
      },
    },
    watch: {},
  },
}));
