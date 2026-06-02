import { vitePlugin as remix } from "@remix-run/dev";
import fs from "fs";
import path from "path";
import { defineConfig, type UserConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

// Related: https://github.com/remix-run/remix/issues/2835#issuecomment-1144102176
// Replace the HOST env var with SHOPIFY_APP_URL so that it doesn't break the remix server. The CLI will eventually
// stop passing in HOST, so we can remove this workaround after the next major release.
if (
  process.env.HOST &&
  (!process.env.SHOPIFY_APP_URL ||
    process.env.SHOPIFY_APP_URL === process.env.HOST)
) {
  process.env.SHOPIFY_APP_URL = process.env.HOST;
  delete process.env.HOST;
}

const host = new URL(process.env.SHOPIFY_APP_URL || "http://localhost")
  .hostname;

let hmrConfig;
if (host === "localhost") {
  hmrConfig = {
    protocol: "ws",
    host: "localhost",
    port: 64999,
    clientPort: 64999,
  };
} else {
  hmrConfig = {
    protocol: "wss",
    host: host,
    port: parseInt(process.env.FRONTEND_PORT!) || 8002,
    clientPort: 443,
  };
}

function getAllFiles(directory: string) {
  const files = fs.readdirSync(directory);
  const entries: Record<string, string> = {};

  files.forEach((file) => {
    const ext = path.extname(file);
    const baseName = path.basename(file, ext);
    entries[`${baseName}${ext === ".js" ? ext : ""}`] = path.join(
      directory,
      file,
    );
  });
  return entries;
}

export default defineConfig(({ mode }) => {
  const targetDir = path.resolve(
    __dirname,
    "extensions",
    "theme-extension",
    "assets",
  );

  if (mode === "registration-form") {
    return {
      build: {
        rollupOptions: {
          input: getAllFiles(
            path.resolve(__dirname, "theme-extensions/registration-form"),
          ),
          output: {
            entryFileNames: "[name]", // Output JS files with their respective names
            chunkFileNames: "[name]",
            assetFileNames: "[name].[ext]", // Output CSS files with their respective names
            dir: targetDir,
          },
        },
        emptyOutDir: false,
        watch: {},
      },
      publicDir: false,
      root: path.resolve(__dirname, "vite-theme-extensions"),
    };
  }

  return {
    server: {
      port: Number(process.env.PORT || 3000),
      hmr: hmrConfig,
      fs: {
        // See https://vitejs.dev/config/server-options.html#server-fs-allow for more information
        allow: ["app", "node_modules"],
      },
    },
    plugins: [
      remix({
        ignoredRouteFiles: ["**/.*"],
      }),
      tsconfigPaths(),
    ],
    build: {
      assetsInlineLimit: 0,
    },
  } satisfies UserConfig;
});
