export async function loadAssets({base}) {
    const imgs=[...document.querySelectorAll('img')]
    for(const img of imgs){const src=img.getAttribute('src');if(src&&!/^(?:data:|[a-z]+:\/\/)/i.test(src))img.src=new URL(src,base).href}
    await Promise.all(imgs.map(async(img,index)=>{
      const src=img.src
      // Inline vector artwork shares the actual embedded book font and remains selectable.
      if(!/data:image\/svg\+xml/i.test(src)&&!/[.]svg(?:[?#].*)?$/i.test(src))return img.decode()
      let xml
      if(src.startsWith('data:')){
        const comma=src.indexOf(',');const bytes=src.slice(comma+1)
        xml=src.slice(0,comma).includes(';base64')?new TextDecoder().decode(Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))):decodeURIComponent(bytes)
      }else{
        const res=await fetch(src); if(!res.ok&&res.status!==0)throw Error('SVG could not load: '+src);xml=await res.text()
      }
      const svg=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement
      if(svg.localName!=='svg'||svg.querySelector('parsererror'))throw Error('Invalid source SVG at image '+index)
      const idMap=new Map([...svg.querySelectorAll('[id]')].map(el=>[el.id,'fig'+index+'-'+el.id]))
      for(const el of [svg,...svg.querySelectorAll('*')]){
        if(el.id&&idMap.has(el.id))el.id=idMap.get(el.id)
        for(const attr of [...el.attributes]){
          if(attr.name==='id')continue
          let v=attr.value.replace(/url\(\s*#([^\s)]+)\s*\)/g,(s,k)=>idMap.has(k)?'url(#'+idMap.get(k)+')':s)
          if((attr.name==='href'||attr.name==='xlink:href') && v[0]==='#' && idMap.has(v.slice(1)))v='#'+idMap.get(v.slice(1))
          if(attr.name==='aria-labelledby'||attr.name==='aria-describedby')v=v.split(/\s+/).map(k=>idMap.get(k)||k).join(' ')
          if(v!==attr.value)el.setAttribute(attr.name,v)
        }
      }
      for(const attr of ['class','style','width','height'])if(img.hasAttribute(attr))svg.setAttribute(attr,img.getAttribute(attr))
      img.replaceWith(document.importNode(svg,true))
    }))
    await Promise.all([document.fonts.load('400 14px "Book Sans"','系统'),document.fonts.load('700 14px "Book Sans"','系统')])
    await document.fonts.ready
    if (![...document.fonts].filter(f=>f.family.includes('Book Sans')).every(f=>f.status==='loaded'))throw Error('Required body font missing')
  }
