import path from "node:path";

/**
 * Resolve STORAGE_DIR without trusting process.cwd() alone.
 * Next.js standalone changes the working directory to `.next/standalone`,
 * so a relative `./storage` would miss the app's real media folder.
 */
export function resolveStorageDir(
  configured: string,
  cwd: string,
  exists: (candidate: string) => boolean = () => false,
) {
  if (path.isAbsolute(configured)) return path.resolve(configured);
  const fromCwd = path.resolve(cwd, configured);
  if (exists(fromCwd)) return fromCwd;
  const standalone = `${path.sep}.next${path.sep}standalone`;
  if (cwd.endsWith(standalone)) {
    const fromApp = path.resolve(cwd, "../..", configured);
    if (exists(fromApp)) return fromApp;
  }
  return fromCwd;
}
