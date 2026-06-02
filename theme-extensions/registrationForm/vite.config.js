import react from "@vitejs/plugin-react";
import { resolve } from "path";
import { defineConfig } from "vite";
import { getOutputDir } from "../vite-utils.ts";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: {
    "process.env.NODE_ENV": JSON.stringify(
      process.env.NODE_ENV || "production",
    ),
  },
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.tsx"),
      name: "RegistrationFormReact",
      fileName: (format) => `registration-form-react.js`,
      formats: ["umd"],
    },
    outDir: getOutputDir(mode, __dirname),
    emptyOutDir: false,
    rollupOptions: {
      external: ["react", "react-dom"],
      output: {
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
        },
      },
    },
    // minify: "terser",
    // terserOptions: {
    //   format: {
    //     comments: false,
    //   },
    // },
  },
}));
