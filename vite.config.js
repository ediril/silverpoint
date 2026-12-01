import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const SAMPLES_DIR = 'src/assets/samples'

// `virtual:sample-images`: URLs of the local test photos in SAMPLES_DIR (gitignored).
// Listed only by the dev server; a production build gets an empty list and none of the files.
function sampleImages() {
  const id = 'virtual:sample-images'
  const resolvedId = '\0' + id
  let serving = false
  return {
    name: 'sample-images',
    configResolved(config) {
      serving = config.command === 'serve'
    },
    resolveId(source) {
      if (source === id) return resolvedId
    },
    load(loadId) {
      if (loadId !== resolvedId) return
      const files = serving && fs.existsSync(SAMPLES_DIR)
        ? fs.readdirSync(SAMPLES_DIR).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort()
        : []
      return `export default ${JSON.stringify(files.map((f) => `/${SAMPLES_DIR}/${f}`))};`
    }
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), sampleImages()],
  base: command === 'build' ? './' : '/',
}))
