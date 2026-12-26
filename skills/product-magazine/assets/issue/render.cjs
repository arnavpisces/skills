// Run via build.py. Reader and PDF use the same compiled source.
const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), sharp=require('sharp');
const {pathToFileURL}=require('node:url');
const {strict:assert}=require('node:assert');
process.chdir(__dirname);
const out=process.argv[2],target=path.join(out,'Reader.html');
const data=(mime,bytes)=>'data:'+mime+';base64,'+bytes.toString('base64');
function local(name){
  const file=fs.realpathSync(name);
  assert(file.startsWith(fs.realpathSync(__dirname)+path.sep),'Outside Source: '+name);
  return file;
}
async function compile(){
  const css=fs.readFileSync('magazine.css','utf8').replace(/url\(['"]?(Fonts\/[^'")]+)['"]?\)/g,
    (_,file)=>"url('"+data('font/ttf',fs.readFileSync(local(file)))+"')");
  let text=fs.readFileSync('Guide.html','utf8');
  assert(!text.includes('[[')&&!text.includes('{{PRODUCT}}'),'Unfinished starter copy');
  assert(text.includes('<link rel="stylesheet" href="magazine.css">')&&text.includes('<script src="reader.js"></script>'),'Keep the starter stylesheet and reader tags');
  text=text.replace('<link rel="stylesheet" href="magazine.css">',()=>'<style>'+css+'</style>')
    .replace('<script src="reader.js"></script>',()=>'<script>'+fs.readFileSync('reader.js','utf8')+'</script>');
  const replacements=new Map();
  const src=/\bsrc=(["'])((?:Art|Screens)\/[^"'<>]+\.(?:png|jpe?g|webp))\1/gi;
  for(const [,q,file] of text.matchAll(src)){
    if(replacements.has(file))continue;
    const pic=sharp(local(file)),info=await pic.metadata();
    const lossless=file.startsWith('Screens/')||info.hasAlpha;
    const bytes=lossless?await pic.png().toBuffer():await pic.jpeg({quality:95,chromaSubsampling:'4:4:4'}).toBuffer();
    replacements.set(file,data(lossless?'image/png':'image/jpeg',bytes));
  }
  fs.writeFileSync(target,text.replace(src,(_,q,file)=>'src="'+replacements.get(file)+'"'));
}
// Runs in Chrome. Only intentional full bleeds can extend past the trim box.
function inspect(){
  const issues=[],pages=[...document.querySelectorAll('section.page')];
  const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
  if(!pages.length||new Set(ids).size!==ids.length)issues.push('Missing pages or duplicate IDs');
  const chapters=pages.map((p,i)=>{
    const r=p.getBoundingClientRect(),top=p.querySelector('.top'),foot=p.querySelector('.foot');
    const end=foot?.getBoundingClientRect().top??r.bottom;
    const flag=msg=>issues.push((i+1)+' '+p.id+' / '+msg);
    if(!p.dataset.title||!/^[a-z][a-z0-9_-]*$/i.test(p.id))flag('Use a title and a simple unique page ID');
    const boxes=[...p.querySelectorAll('.c')].map(e=>e.getBoundingClientRect()).sort((a,b)=>a.top-b.top);
    if(boxes.some((v,j)=>j>0&&v.top<boxes[j-1].bottom-1))flag('Overlapping text blocks');
    if(top&&boxes.length&&boxes[0].top<top.getBoundingClientRect().bottom)flag('Running head overlaps copy');
    for(const e of p.querySelectorAll('h1,h2,h3,h4,p,div,span,a,figcaption,nav,figure,img,blockquote,li,table')){
      if(e.closest('.coverart,.photo img'))continue;
      const b=e.getBoundingClientRect(),chrome=e.closest('.foot,.top');
      if(b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2||
        (!chrome&&foot&&b.bottom>end-5)){
        flag('Overflow or footer collision: '+(e.textContent.trim().slice(0,32)||e.tagName));
      }
      if(e.matches('p,h1,h2,h3,h4,li,th,td')&&!e.dataset.fit&&e.scrollWidth>e.clientWidth+3)
        flag('Text wider than column: '+e.textContent.slice(0,30));
      if(e.dataset.scale&&(e.dataset.scale<.68||e.dataset.scale>1.4))flag('Resize type before fitting: '+e.textContent);
    }
    for(const image of p.querySelectorAll('img')){
      if(!image.complete||!image.naturalWidth||!image.alt||!image.src.startsWith('data:image/'))flag('Missing local image or alt text');
    }
    const links=[...p.querySelectorAll('a')].map(a=>a.getAttribute('href'));
    for(const href of links){
      if(!href||!(href.startsWith('#')?pages.some(s=>s.id===href.slice(1)):/^(https?:\/\/|mailto:)/i.test(href)))flag('Check destination '+href);
    }
    return {id:p.id,title:p.dataset.title,preview:p.hasAttribute('data-preview'),links};
  });
  if(document.documentElement.scrollWidth>innerWidth+2)issues.push('Horizontal overflow');
  if(!document.body.dataset.brand||!document.fonts.check('22px I'))issues.push('Missing brand or type');
  return {title:document.title,chapters,issues:[...new Set(issues)]};
}
async function run(){
  await compile();
  const browser=await chromium.launch({headless:true,channel:'chrome'}).catch(()=>chromium.launch({headless:true}));
  const failures=[];
  try{
    for(const [width,height,print] of [[1020,1360,true],[1430,928,false],[850,1220,false],[393,852,false]]){
      const p=await browser.newPage({viewport:{width,height}});
      p.setDefaultTimeout(5000);
      p.on('pageerror',err=>failures.push(err.message));
      await p.route('**/*',route=>{
        const url=route.request().url();
        if(url===pathToFileURL(target).href||url.startsWith('data:'))return route.continue();
        failures.push('External dependency '+url.slice(0,80));return route.abort();
      });
      if(print)await p.emulateMedia({media:'print'});
      await p.goto(pathToFileURL(target).href);
      await p.evaluate(()=>window.ready);
      const result=await p.evaluate(inspect);
      if(result.issues.length)failures.push(width+' px: '+result.issues.join(', '));
      if(print){
        fs.writeFileSync(path.join(out,'issue.json'),JSON.stringify(result));
        await p.pdf({path:path.join(out,'proof.pdf'),printBackground:true,preferCSSPageSize:true,tagged:true,outline:false});
      }else{
        if(result.chapters.length>1){
          await p.keyboard.press('ArrowRight');
          await p.waitForFunction(()=>document.querySelector('#counter').textContent.startsWith('02'));
          await p.keyboard.press('ArrowLeft');
        }
        const menu=p.locator('.menu a');
        if(await menu.count()){
          const link=menu.last(),hash=await link.getAttribute('href');
          if(hash&&result.chapters.some(c=>'#'+c.id===hash)){
            await link.click();
            await p.waitForFunction(h=>location.hash===h,hash);
            await p.locator('.reader a').click();
          }
        }
        if(width>640){
          for(const op of ['spread','fit']){
            const control=p.locator('[data-go="'+op+'"]');
            await control.click();
            const {issues}=await p.evaluate(inspect);
            if(issues.length)failures.push(width+' '+op+': '+issues.join(', '));
            await control.click();
          }
        }
        for(const el of await p.locator('img.screen').all()){
          await el.focus();await p.keyboard.press('Enter');
          await p.locator('dialog[open]').waitFor();
          await p.locator('#magnify').click();
          await p.locator('dialog .frame.zoom').waitFor();
          await p.keyboard.press('Escape');
          await p.locator('dialog').waitFor({state:'hidden'});
        }
      }
      console.log(print?'Print':width+'px',result.chapters.length,'pages checked');
      await p.close();
    }
  }finally{await browser.close()}
  if(failures.length)throw Error([...new Set(failures)].join('\n'));
}
run().catch(e=>{console.error(e);process.exit(1)});
