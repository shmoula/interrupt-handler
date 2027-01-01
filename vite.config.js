import { defineConfig } from "vite";

export default defineConfig({
  // Relative paths, so the build works from any folder, such as an itch.io upload.
  base: "./",
  cacheDir: ".cache/vite",
  test: { include: ["tests/**/*.test.ts"] },
});
