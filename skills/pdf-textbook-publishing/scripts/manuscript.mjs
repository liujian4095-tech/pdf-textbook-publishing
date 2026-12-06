import fs from 'node:fs/promises'
import path from 'node:path'

export const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const decode = s => s.replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')
export function inside(dir, file) {
  const relative = path.relative(dir, file)
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
}
const read = async p => JSON.parse(await fs.readFile(p,'utf8'))
export async function loadBook(manifest, project, renderMath) {
  const book = await read(manifest)
  const single = book.mode==='lesson'
  if (!['lesson','chapter','course'].includes(book.mode) || !book.title?.trim() || !book.chapters?.length) throw Error('Book needs title, mode and chapters')
  if (book.mode!=='course' && book.chapters.length!==1) throw Error('Select one chapter for lesson/chapter mode')
  const metadata = book.metadata ?? {}
  if (typeof metadata !== 'object' || Array.isArray(metadata)) throw Error('metadata must be an object')
  for (const field of ['author', 'subject', 'keywords', 'language']) {
    if (metadata[field] !== undefined && (typeof metadata[field] !== 'string' || !metadata[field].trim())) {
      throw Error('metadata.' + field + ' must be non-empty text')
    }
  }
  if (metadata.language) Intl.getCanonicalLocales(metadata.language)
  const kinds = new Set('lesson reviewtitle section sub minititle para list figure eq table note ask source modeldata'.split(' '))
  const blocks=[], anchors=new Set(), formulas=[]
  const chapters=book.chapters.map(c=>c.title)
  let seq=0
  for (const [ch,chapter] of book.chapters.entries()) {
    if(!chapter.title?.trim() || !chapter.units?.length) throw Error('A chapter needs a title and at least one unit')
    if(single && (chapter.units.length!==1 || chapter.units[0].kind!=='lesson')) throw Error('Lesson mode requires exactly one lesson')
    for (const [u,unit] of chapter.units.entries()) {
      seq++
      const source=await fs.realpath(path.resolve(project,unit.file))
      if(!inside(project,source) || !unit.title?.trim() || !['lesson','review'].includes(unit.kind)) throw Error('Invalid unit: '+unit.file)
      if(unit.kind==='review' && u!==chapter.units.length-1) throw Error('Place the chapter review last')
      const rows=await read(source), heading=unit.kind==='lesson'?'lesson':'reviewtitle'
      if(!Array.isArray(rows)||!rows.length) throw Error('Empty unit: '+unit.file)
      if (rows[0].t !== heading) {
        let title = esc(unit.title)
        if (!single && u === 0 && chapter.title !== unit.title && book.chapterHeadings !== false) {
          title = '<h1 class="book-chapter-title">' + esc(chapter.title) + '</h1>' +
                  '<h2 class="book-unit-title">' + title + '</h2>'
        }
        rows.unshift({t:heading, html:title})
      }
      for(const [i,row] of rows.entries()) {
        if(!kinds.has(row.t) || typeof row.html!=='string' || (i>0 && ['lesson','reviewtitle'].includes(row.t))) throw Error('Unknown or misplaced block in '+unit.file)
        const k=blocks.length, anchor=row.anchor||('block-'+seq+'-'+(i+1))
        if(!/^[\p{L}\p{N}_:-][\p{L}\p{N}_.:-]*$/u.test(anchor)||anchors.has(anchor)||anchor.startsWith('chapter-start-')) throw Error('Invalid or duplicate anchor: '+anchor)
        anchors.add(anchor)
        const html=row.html.replace(/<span\b([^>]*\bdata-tex="([^"]+)"[^>]*)>\s*<\/span>/gs,(_,attr,raw)=>{
          const tex=decode(raw),display=/\bdisplay\b/.test(attr)||row.t==='eq',n=formulas.length
          formulas.push({n,k,tex,display})
          return '<span class="math'+(display?' display':'')+'" data-expr="'+n+'">'+renderMath(tex,{displayMode:display,output:'html',strict:'ignore',throwOnError:true})+'</span>'
        })
        blocks.push({k,seq,chapter:ch,chapterAnchor:u===0&&i===0?'chapter-start-'+(ch+1):null,navTitle:i===0?unit.title:null,t:row.t,anchor,html,pack:row.pack,alignLeft:row.align==='left'})
      }
    }
  }
  return {book, single, chapters, blocks, formulas}
}
