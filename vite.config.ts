import { readdirSync } from 'node:fs'
import { relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const publicDir = fileURLToPath(new URL('./public/', import.meta.url))
const assetDir = resolve(publicDir, 'assets')
const inventoryId = 'virtual:portfolio-assets'
const resolvedId = '\0' + inventoryId

function assetInventory(): Plugin {
  return {
    name: 'portfolio-asset-inventory',
    resolveId(id) {
      if (id === inventoryId) return resolvedId
    },
    load(id) {
      if (id !== resolvedId) return
      const files = readdirSync(assetDir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && !entry.name.startsWith('.'))
        .map(entry => relative(publicDir, resolve(entry.parentPath, entry.name)).split(sep).join('/'))
      return `export default ${JSON.stringify(files)}`
    },
    configureServer(server) {
      const refresh = (file: string) => {
        if (!file.startsWith(assetDir + sep)) return
        const inventory = server.moduleGraph.getModuleById(resolvedId)
        if (!inventory) return
        server.moduleGraph.invalidateModule(inventory)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refresh).on('unlink', refresh)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    base: './',
    plugins: [
      tailwindcss(),
      assetInventory(),
      {
        name: 'portfolio-open-graph',
        transformIndexHtml(html) {
          if (!env.VITE_SITE_URL) return html
          const url = new URL('assets/images/profile/photo.jpg', env.VITE_SITE_URL.replace(/\/?$/, '/'))
          return html.replace(/content="[^"]*assets\/images\/profile\/photo.jpg"/, () => `content="${url.href}"`)
        },
      },
    ],
  }
})
