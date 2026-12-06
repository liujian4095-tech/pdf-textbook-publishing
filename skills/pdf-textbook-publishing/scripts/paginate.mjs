export function paginate({info, chapters, title, single}) {
    const holder=document.querySelector('#measure'),nodes=[...holder.children]
    const regularLineHeight=getComputedStyle(holder).lineHeight
    const temp=document.createElement('section');temp.className='sheet';temp.innerHTML='<main class="flow"></main>'
    document.body.append(temp)
    const capacity=temp.firstElementChild.getBoundingClientRect().height-1.5, target=capacity*.994
    temp.remove()
    const heights=v=>{holder.style.setProperty('--v',v);return nodes.map(el=>el.getBoundingClientRect().height)}
    const lowV=-3.0, highV=1.4, low=heights(lowV), normal=heights(0), high=heights(highV)
    const groups=[];for(let k=0;k<info.length;k++){const s=info[k].seq;if(groups.at(-1)?.seq!==s)groups.push({s:k,e:k,seq:s});groups.at(-1).e=k+1}
    const locks=new Set()
    const glue=(a,b)=>{for(let k=a+1;k<=b;k++)locks.add(k)}
    const packs=new Map()
    info.forEach((b,k)=>{if(b.pack===undefined||b.pack===null||b.pack===false||b.pack==='')return;const key=b.seq+'/'+String(b.pack);const q=packs.get(key)||[];q.push(k);packs.set(key,q)})
    for(const k of packs.values())glue(k[0],k.at(-1))
    const heading=new Set(['lesson','section','sub','reviewtitle','minititle'])
    const lastText=nodes.map(el=>el.textContent.trim())
    // Prefer one page for neighbouring labelled alternatives, while allowing long lists to flow.
    const startsNumberedItem = lastText.map(text => /^(?:第[一二三四五六七八九十百0-9]+[，、,]|[（(][一二三四五六七八九十0-9]+[）)]|[0-9]+[.)、]\s)/u.test(text))
    for(let k=0;k+1<info.length;k++){
      const current=info[k],next=info[k+1]
      if(current.seq!==next.seq)continue
      // Keep each variable key, unit, or explicit interpretation alongside its expression.
      if(current.t==='eq'){
        if((next.t==='table'&&/^符号/.test(lastText[k+1])) ||
           next.t==='note' || /^(其中|式中|单位为|这里的)/.test(lastText[k+1]))
          glue(k,k+1)
      }
      if(current.t==='figure' && (next.t==='ask'||next.t==='minititle'))glue(k,k+1)
    }
    const noBreak=(j,end)=>{
      if(j+1===end)return false
      if(locks.has(j+1)||heading.has(info[j].t)||/[：:]$/.test(lastText[j]))return true
      return false
    }
    const pages=[]
    const contents = []
    const newContents = () => {
      const front=document.createElement('section')
      front.className='sheet front'
      front.innerHTML='<main class="flow"><div class="front-head"></div><h2>目录</h2><nav class="toc-list"></nav></main>'
      front.querySelector('.front-head').textContent=title
      const firstBody=document.querySelector('.sheet:not(.front)')
      document.body.insertBefore(front, firstBody)
      contents.push(front)
      return front
    }
    if(!single){
      newContents()
      pages.push({page:1,physicalPage:1,bodyPage:null,seq:0,fill:0})
    }
    const kToPage=new Map()
    for(const group of groups){
      const {s:start,e:end}=group
      const dp=Array(end+1).fill(Infinity),previous=Array(end+1);dp[start]=0
      for (const permitShortTail of [false,true]) {
      if(Number.isFinite(dp[end]))break
      for(let a=start;a<end;a++){
        if(!Number.isFinite(dp[a]))continue
        let lo=0,reg=0,hi=0
        for(let j=a;j<end;j++){
          lo+=low[j];reg+=normal[j];hi+=high[j];if(lo>capacity)break
          if(noBreak(j,end))continue
          let penalty=0
          const isLast=j+1===end
          // Original short-tail constraint. Permit an unavoidable short tail if no full path exists.
          if(!permitShortTail && isLast && a>start && reg/capacity<.51)continue
          if(!isLast){
            const later=info[j+1],here=info[j]
            if(later.t==='eq')penalty+=here.t==='eq'?6.5:2.4
            if(later.t==='table' && here.t==='para' && lastText[j].length<43)penalty+=2.8
            if(here.t==='figure' && later.t==='para')penalty+=95
            if(here.t==='eq' && later.t==='para' && !/[：:]$/.test(lastText[j+1]))penalty+=38
            if(later.t==='figure' && here.t==='para' && /图|如下|抽象|对比|示意/.test(lastText[j]))penalty+=22
            if(here.t==='para' && later.t==='para' && startsNumberedItem[j] && startsNumberedItem[j+1])penalty+=36
            if(here.t==='para' && a<j && heading.has(info[j-1].t) && normal[j]<43)penalty+=3
            if(later.t==='ask')penalty+=2
          }
          const gap=Math.max(0,(target-reg)/capacity)
          const waste=Math.max(0,(target-hi)/capacity)
          const tail=isLast?Math.max(0,.62-reg/capacity):0
          const cost=dp[a]+250+penalty*.35+gap*gap*(isLast?0:45)+waste*waste*(isLast?0:360)+tail*tail*80
          if(cost<dp[j+1]){dp[j+1]=cost;previous[j+1]=a}
        }
      }
      }
      if(!Number.isFinite(dp[end])){
        const tall=nodes.slice(start,end).map((el,k)=>[info[k+start].k,el.className,Math.round(low[k+start])]).sort((a,b)=>b[2]-a[2]).slice(0,4)
        throw Error('No valid pagination for seq '+group.seq+'; available '+Math.round(capacity)+' px, tallest blocks '+JSON.stringify(tall))
      }
      let spans=[];for(let z=end;z>start;z=previous[z])spans.unshift([previous[z],z])
      for(const [a,b] of spans){
        const p=pages.length+1,bodyPage=p-(single?0:1)
        const sheet=document.createElement('section');sheet.className='sheet';sheet.dataset.page=p;sheet.dataset.bodyPage=bodyPage
        sheet.innerHTML='<main class="flow"></main><footer class="foot">'+bodyPage+'</footer>'
        const body=sheet.firstElementChild
        if(a===start && info[a].chapterAnchor)body.id=info[a].chapterAnchor
        for(let i=a;i<b;i++){body.append(nodes[i]);kToPage.set(info[i].k,p)}
        document.body.append(sheet)
        const depth=()=>body.lastElementChild.getBoundingClientRect().bottom-body.getBoundingClientRect().top
        let lo=lowV, hi=highV
        const isEnd=b===end
        const naturalDepth=depth()
        if(!isEnd||naturalDepth>target){
          for(let i=0;i<14;i++){const mid=(lo+hi)/2;body.style.setProperty('--v',mid);if(depth()>target)hi=mid;else lo=mid}
        }else lo=0
        body.style.setProperty('--v',lo)
        if(!isEnd && depth()<capacity*.966){
          const slots=[...body.children].slice(0,-1).filter(el=>el.matches('.para,.eq,.table,.figure,.list,.note,.ask,.source'))
          const extra=Math.min((capacity*.966-depth())/Math.max(1,slots.length),2.5)
          for(const slot of slots)slot.style.paddingBottom=(parseFloat(getComputedStyle(slot).paddingBottom)+extra)+'px'
        }
        if(depth()>capacity+1)throw Error('Sheet '+p+' overflowed after final layout')
        pages.push({page:p,physicalPage:p,bodyPage,seq:group.seq,lesson:info[a].lesson,s:info[a].k,e:info[b-1].k+1,fill:depth()/capacity,spacing:lo})
      }
    }
    const toc=[]
    if(!single){
      let nav=contents[0].querySelector('nav')
      function contentsRow(anchor, title, physicalPage, chapter, review = false) {
        const bodyPage = physicalPage - 1
        const link = document.createElement('a')
        link.href = '#' + anchor
        link.className = chapter ? 'toc-chapter' : review ? 'toc-primary toc-review' : 'toc-primary'
        const label = document.createElement('span'), leader = document.createElement('span'), folio = document.createElement('span')
        label.textContent = title
        leader.className = 'toc-line'
        folio.className = 'toc-folio'
        folio.textContent = bodyPage
        link.append(label, leader, folio)
        return {link, row: {href:'#'+anchor, title, bodyPage, physicalPage, chapter}}
      }
      const fits = () => nav.getBoundingClientRect().bottom <= nav.parentElement.getBoundingClientRect().bottom + 0.5
      for (const block of info.filter(b => b.navTitle)) {
        const page = kToPage.get(block.k)
        const entries = []
        if (block.chapterAnchor) entries.push(contentsRow(block.chapterAnchor, chapters[block.chapter], page, true))
        entries.push(contentsRow(block.anchor, block.navTitle, page, false, block.t === 'reviewtitle'))
        const previousRows = nav.childElementCount
        nav.append(...entries.map(entry => entry.link))
        if (!fits() && previousRows) {
          nav = newContents().querySelector('nav')
          nav.append(...entries.map(entry => entry.link))
        }
        if (!fits()) throw Error('Contents heading and its entry exceed one page: ' + block.navTitle)
        for (const {row} of entries) toc.push({...row, frontPage:contents.length})
      }
      const extra=contents.length-1
      pages.shift()
      for(const p of pages){p.page+=extra;p.physicalPage+=extra}
      for(const [k,v] of kToPage)kToPage.set(k,v+extra)
      for(const s of document.querySelectorAll('.sheet[data-page]'))s.dataset.page=Number(s.dataset.page)+extra
      for(const row of toc)row.physicalPage+=extra
      pages.unshift(...contents.map((el,i)=>({page:i+1,physicalPage:i+1,bodyPage:null,seq:0,
        fill:el.querySelector('nav').getBoundingClientRect().height/capacity})))
    }
    for(const link of document.querySelectorAll('[data-page-ref]')){
      const anchor=link.getAttribute('data-page-ref'), dest=document.getElementById(anchor)?.closest('.sheet')
      if(!dest?.dataset.bodyPage)throw Error('Unresolved page reference: '+anchor)
      link.textContent=dest.dataset.bodyPage
    }
    holder.remove()
    function bounds(el){const p=el.closest('.sheet').getBoundingClientRect(),r=el.getBoundingClientRect();return [r.x-p.x,r.y-p.y,r.width,r.height]}
    const rects=el=>{const box=bounds(el);return {box,boxPt:box.map(x=>x*.75)}}
    const items=nodes.map((el,j)=>({k:info[j].k,page:kToPage.get(info[j].k),...rects(el),minimumHeight:low[j],naturalHeight:normal[j],maximumHeight:high[j],anchor:info[j].anchor,seq:info[j].seq,text:el.innerText}))
    const formulas=[...document.querySelectorAll('[data-expr]')].map(el=>({n:+el.dataset.expr,page:+el.closest('.sheet').dataset.page,...rects(el.querySelector('.katex')),text:el.innerText}))
    const fail=[]
    for(const el of nodes){const flow=el.parentElement.getBoundingClientRect();const r=el.getBoundingClientRect();if(r.bottom>flow.bottom+.8||r.right>flow.right+.8||r.left<flow.left-.8)fail.push([el.dataset.k,'block-overflow'])}
    // A centered formula can spill into its neighbour while the table still fits the page.
    for (const base of document.querySelectorAll('[data-expr] .katex .base')) {
      const container = base.closest('td,th') || base.closest('.flow')
      const area = container.getBoundingClientRect()
      const ink = base.getBoundingClientRect()
      if (ink.left < area.left - 1 || ink.right > area.right + 1) {
        fail.push([base.closest('.block').id, 'formula outside its column or page'])
      }
    }
    for(const img of document.images){if(!img.complete||!img.naturalWidth)fail.push(['missing image',img.getAttribute('src').slice(0,70)])}
    for(const link of document.querySelectorAll('a[href^="#"]')){
      if(!document.getElementById(decodeURIComponent(link.hash.slice(1))))fail.push(['unresolved link',link.hash])
    }
    for(const flow of document.querySelectorAll('.sheet:not(.front) .flow')){
      if(flow.scrollWidth>flow.clientWidth+1)fail.push(['horizontal overflow',flow.closest('.sheet').dataset.page])
    }
    if(fail.length)throw Error(JSON.stringify(fail))
    return {boxUnit:'CSS px (96/in)',pdfBoxUnit:'pt (72/in)',bodyLineHeight:regularLineHeight,pages,items,formulas,toc,fail}
  }
