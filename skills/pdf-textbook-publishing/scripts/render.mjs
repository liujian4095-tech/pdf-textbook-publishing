// Render from the source manuscript. Temporary pages stay beside the destination.
import fs from 'node:fs/promises'
import path from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import {loadBook, esc, inside} from './manuscript.mjs'
import {paginate} from './paginate.mjs'
import {loadAssets} from './load-assets.mjs'

const [manifest, destination] = process.argv.slice(2)
if (!manifest || !destination) throw Error('Usage: node render.mjs BOOK.json NEW_OUTPUT_DIRECTORY')
const project = path.dirname(await fs.realpath(manifest))
const outputPath = path.resolve(destination)
const here = path.dirname(fileURLToPath(import.meta.url))
const projectRequire = createRequire(path.join(project, 'package.json'))
const {chromium} = projectRequire('playwright')
const katex = projectRequire('katex')
const mathDir = path.dirname(projectRequire.resolve('katex'))
const fontDir = await fs.realpath(process.env.BOOK_FONT_DIR || path.join(project, 'fonts-src'))
const url = p => pathToFileURL(p).href
const {book,single,chapters,blocks,formulas} = await loadBook(manifest,project,katex.renderToString)
for(const f of ['SourceHanSansCN-Regular.otf','SourceHanSansCN-Bold.otf']) await fs.access(path.join(fontDir,f))
const css=(await fs.readFile(path.join(here,'../assets/textbook.css'),'utf8')).replaceAll('url("fonts-src/', 'url("'+url(fontDir)+'/')
const baseURL=url(project) + '/'
const metadata = book.metadata ?? {}
const language = metadata.language || 'zh-CN'
const html='<!doctype html><html lang="'+esc(language)+'"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src file: data:; style-src file: \'unsafe-inline\'; font-src file: data:; connect-src file:; frame-src \'none\'; object-src \'none\'"><title>'+esc(book.title)+'</title><link rel="stylesheet" href="'+esc(url(path.join(mathDir,'katex.min.css')))+'"><style>'+css+'</style></head><body><div id="measure">'+blocks.map(b=>'<div id="'+esc(b.anchor)+'" class="block '+b.t+(b.alignLeft?' align-left':'')+'" data-k="'+b.k+'">'+b.html+'</div>').join('')+'</div></body></html>'
await fs.mkdir(path.dirname(outputPath),{recursive:true})
// Exclusive reservation protects existing publications, including concurrent runs.
await fs.mkdir(outputPath,{mode:0o700})
const target = await fs.realpath(outputPath)
const scratch=path.join(target,'measure.html'), printed=path.join(target,'book.html')
let browser
try {
  await fs.writeFile(scratch,html)
  browser=await chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),args:['--allow-file-access-from-files','--disable-extensions']})
  const page=await browser.newPage({viewport:{width:1000,height:1320},deviceScaleFactor:1,serviceWorkers:'block'})
  await page.route('**/*', async route=>{
    const uri=new URL(route.request().url())
    if(uri.protocol==='data:')return route.continue()
    if(uri.protocol==='file:'){
      const p=await fs.realpath(fileURLToPath(uri)).catch(()=>null)
      if(p && [project,fontDir,mathDir,target].some(dir=>inside(dir,p)))return route.continue()
    }
    return route.abort()
  })
  await page.emulateMedia({media:'print'})
  await page.goto(url(scratch),{waitUntil:'load'})
  await page.evaluate(({base,chaptersByBlock})=>{
    const holder=document.getElementById('measure')
    const unrendered = holder.querySelector('[data-tex]')
    if (unrendered) throw Error('Unrendered TeX at ' + unrendered.closest('[data-k]').id)
    if(holder.querySelector('script,iframe,object,embed,base,link,meta,form'))throw Error('Use passive textbook markup')
    const counters=new Map(), labels=new Map()
    for(const el of holder.querySelectorAll('*')){
      if([...el.attributes].some(a=>/^on/i.test(a.name)))throw Error('Active event attributes are not textbook content')
      if(el.matches('img[src]'))el.src=new URL(el.getAttribute('src'),base).href
      if(el.matches('a[href]')&&!/^(https?:\/\/|#)/i.test(el.getAttribute('href')))throw Error('Unsupported reader link')
      if(el.hasAttribute('data-number')){
        const block=el.closest('[data-k]'),ch=chaptersByBlock[Number(block.dataset.k)]+1,kind=el.dataset.number
        const word={figure:'图',table:'表',equation:'式'}[kind]
        if(!word||labels.has(block.id))throw Error('Invalid number marker in '+block.id)
        const key=ch+'-'+kind, n=(counters.get(key)||0)+1;counters.set(key,n)
        el.textContent=word+' '+ch+'-'+n;labels.set(block.id,el.textContent)
      }
    }
    for(const link of holder.querySelectorAll('[data-ref],[data-page-ref]')){
      const id=link.dataset.ref||link.dataset.pageRef
      if(!document.getElementById(id))throw Error('Unresolved cross-reference: '+id)
      link.setAttribute('href','#'+id)
      if(link.hasAttribute('data-page-ref')){link.textContent='000';link.classList.add('page-ref')}
      else if(labels.has(id))link.textContent=labels.get(id)
      else throw Error('Unnumbered reference: '+id)
    }
  },{base:baseURL,chaptersByBlock:blocks.map(b=>b.chapter)})
  // Chromium's file-origin fetch behavior differs between native platforms.
  // Supply local vector text after resolving the same course asset boundary.
  const imageUrls = await page.locator('img').evaluateAll(images => images.map(img => img.src))
  const vectors = {}
  for (const src of new Set(imageUrls)) {
    const uri = new URL(src)
    if (uri.protocol !== 'file:' || !uri.pathname.toLowerCase().endsWith('.svg')) continue
    const file = await fs.realpath(fileURLToPath(uri))
    if (!inside(project, file)) throw Error('SVG must be inside the course directory')
    vectors[src] = await fs.readFile(file, 'utf8')
  }
  await page.evaluate(loadAssets,{base:baseURL,vectors})
  const info=blocks.map(({html,alignLeft,...b})=>b)
  const layout=await page.evaluate(paginate,{info,chapters,title:book.series||book.title,single})
  if (layout.formulas.length !== formulas.length || layout.formulas.some((item, i) => item.n !== i)) {
    throw Error('The printed mathematical expressions differ from the manuscript sequence')
  }
  await fs.writeFile(printed,await page.content())
  await page.goto(url(printed),{waitUntil:'load'})
  await page.evaluate(async()=>{await Promise.all([...document.images].map(x=>x.decode()));await document.fonts.ready})
  await page.pdf({path:path.join(target,'raw.pdf'),preferCSSPageSize:true,printBackground:true,tagged:true})
  await fs.writeFile(path.join(target,'layout.json'),JSON.stringify({...layout,title:book.title,metadata,language}))
  await fs.writeFile(path.join(target,'formulas.json'),JSON.stringify(formulas))
  const python = process.env.BOOK_PYTHON || (process.platform === 'win32' ? 'python' : 'python3')
  execFileSync(python,[path.join(here,'navigation.py'),target],{stdio:'inherit'})
  for(const f of [scratch,printed,path.join(target,'raw.pdf')])await fs.unlink(f)
} catch(error) {
  await fs.rm(target,{recursive:true,force:true})
  throw error
} finally {if(browser)await browser.close()}
