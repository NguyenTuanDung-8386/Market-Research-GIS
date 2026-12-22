import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { VITE_WEMAP_TOKEN } = loadEnv(mode, process.cwd(), 'VITE_WEMAP_')
  return {
    plugins: [
      {
        name: 'wemap-web-config',
        transformIndexHtml() {
          if (!VITE_WEMAP_TOKEN) return []
          return [
            {
              tag: 'meta',
              attrs: { name: 'wemap-token', content: VITE_WEMAP_TOKEN },
              injectTo: 'head',
            },
          ]
        },
      },
    ],
  }
})
