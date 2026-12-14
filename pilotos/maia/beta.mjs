import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {build} from 'vite'
import assert from 'node:assert/strict'
process.env.VITE_MAIA_BETA='1'
await build({build:{outDir:'offline',copyPublicDir:false,cssCodeSplit:false,rollupOptions:{output:{inlineDynamicImports:true}}}})
const file=ext=>{
 const fs=readdirSync('offline/assets').filter(f=>f.endsWith(ext))
 assert.equal(fs.length,1)
 return readFileSync('offline/assets/'+fs[0],'utf8')
}
const icon='data:image/svg+xml;base64,'+readFileSync('public/branding/masalto-isotipo.svg').toString('base64')
const js=file('.js').replaceAll('/branding/masalto-isotipo.svg',icon).replaceAll('</script','<\\/script')
const out='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#111111"><title>MasAlto Layout · Beta</title><link rel="icon" href="'+icon+'"><style>'+file('.css')+'</style><body><div id="root"></div><script type="module">'+js+'</script></body></html>'
assert(!/Editor de planos|Bienvenido al Editor|MásAlto Layout/i.test(out))
assert(out.includes('MAIA') && out.includes('MasAlto Layout'))
mkdirSync('beta-dist',{recursive:true})
writeFileSync('beta-dist/index.html',out)
