import { defineConfig } from 'vitest/config'
// Some tests count to ten thousand or build a guide. On a busy computer that takes longer than the usual five seconds.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], testTimeout: 20_000 } })
