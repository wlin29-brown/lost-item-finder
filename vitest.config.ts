import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["backend/tests/**/*Tests.ts", "backend/tests/**/*.test.ts", "frontend/tests/**/*Tests.ts", "frontend/src/**/*.test.ts"], testTimeout: 15000 } });
