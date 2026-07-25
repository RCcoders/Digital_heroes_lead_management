import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  test: {
    environment: "node",
    // Unit tests run without any external services
    include: ["tests/unit/**/*.test.ts"],
    // Rules tests require the Firestore emulator — run separately with:
    //   firebase emulators:exec --only firestore "vitest run tests/rules/"
    exclude: ["tests/rules/**"],
  },
});
