import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["backend/tests/**/*Tests.ts", "frontend/tests/**/*Tests.ts"], testTimeout: 15000 } });
