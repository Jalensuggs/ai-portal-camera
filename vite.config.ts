import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// tsc -b 会连 vite.config.ts 一起类型检查，这里的 Node 全局变量没有 @types/node
declare const process: { env: Record<string, string | undefined> }

export default defineConfig({
  base: process.env.GITHUB_PAGES ? "/ai-portal-camera/" : "/",
  
  plugins: [react()],
  assetsInclude: ['**/*.task'],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
    css: true,
  },
})
