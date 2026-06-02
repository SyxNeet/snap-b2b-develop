import fs from "fs";
import path from "path";

/**
 * Find the local CDN directory with the highest version number for debug mode
 * @param baseDir - The base directory where the vite.config is located (typically __dirname)
 * @returns The path to the local CDN assets directory, or null if not found
 */
export function findLocalCdnDir(baseDir: string): string | null {
  const cdnExtensionsDir = path.resolve(
    baseDir,
    "../../cdn.shopify.com/extensions",
  );

  if (!fs.existsSync(cdnExtensionsDir)) {
    return null;
  }

  const extensionUuids = fs
    .readdirSync(cdnExtensionsDir)
    .filter((file) =>
      fs.statSync(path.join(cdnExtensionsDir, file)).isDirectory(),
    );

  let maxVersion = -1;
  let targetDir = null;

  for (const uuid of extensionUuids) {
    const uuidDir = path.join(cdnExtensionsDir, uuid);
    const versionDirs = fs
      .readdirSync(uuidDir)
      .filter((file) => fs.statSync(path.join(uuidDir, file)).isDirectory());

    for (const dirName of versionDirs) {
      // Extract version from the end of the directory name (e.g. name-301 -> 301)
      const match = dirName.match(/-(\d+)$/);
      if (match) {
        const version = parseInt(match[1], 10);
        if (version > maxVersion) {
          maxVersion = version;
          targetDir = path.join(uuidDir, dirName, "assets");
        }
      }
    }
  }

  if (targetDir) {
    console.log(`[Vite] Building to local CDN override: ${targetDir}`);
  }

  return targetDir;
}

/**
 * Get the output directory based on mode
 * @param mode - The Vite mode (e.g., 'debug', 'production')
 * @param baseDir - The base directory where the vite.config is located (typically __dirname)
 * @param defaultOutDir - The default output directory (relative to baseDir)
 * @returns The output directory path
 */
export function getOutputDir(
  mode: string,
  baseDir: string,
  defaultOutDir: string = "../../extensions/theme-extension/assets",
): string {
  const isDebug = mode === "debug";

  if (isDebug) {
    const localCdnDir = findLocalCdnDir(baseDir);
    if (localCdnDir) {
      return localCdnDir;
    }
  }

  return path.resolve(baseDir, defaultOutDir);
}
