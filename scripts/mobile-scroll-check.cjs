// Mobile scroll check (WebKit iPhone 13/SE + PWA): node scripts/mobile-scroll-check.cjs <base> <tag> [noshot]. Fails if page content covers the header or the token bar, or the token bar does not sit flush under the header.
// mobile scroll check: at each scroll position, points inside the header / token bar must hit those elements, not page content
const pw=require(process.env.PW||'playwright');
const base=process.argv[2],tag=process.argv[3],shot=process.argv[4]!=='noshot',local=base.includes('127.');
(async()=>{const wk=await pw.webkit.launch();let bad=0;
for(const [dev,pwa] of [['iPhone 13',0],['iPhone SE',0],['iPhone 13',1]])for(const th of ['light','dark'])for(const pg of ['/t/TAIKO','/t/TMX','/']){
 const ctx=await wk.newContext({...pw.devices[dev],serviceWorkers:'block',colorScheme:th});const p=await ctx.newPage();
 await p.addInitScript(([t,pwa])=>{localStorage.setItem('zb.a2','1');localStorage.setItem('zb.alpha.theme',t);if(pwa){const m=window.matchMedia;window.matchMedia=q=>q.includes('standalone')?{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:m.call(window,q)}},[th,pwa]);
 if(local){await p.route(/127\.0\.0\.1:5178\/api\//,async r=>{try{r.fulfill({response:await p.request.fetch(r.request().url().replace('http://127.0.0.1:5178','https://alpha.zerobots.network'))})}catch(e){r.abort()}});
  await p.route(/127\.0\.0\.1:5178\/t\//,async r=>r.fulfill({response:await p.request.fetch('http://127.0.0.1:5178/index.html')}));}
 await p.goto(base+pg);await p.waitForTimeout(7000);
 const H=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight);
 for(const y of [0,400,1200,H]){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(900);
  const r=await p.evaluate(()=>{const out=[];for(const sel of ['#hd','#dstk.on']){const e=document.querySelector(sel);if(!e)continue;const b=e.getBoundingClientRect();if(b.height<2)continue;
    for(let i=1;i<10;i++)for(let j=1;j<4;j++){const x=b.left+b.width*i/10,yy=b.top+b.height*j/4;if(yy<0||yy>innerHeight)continue;const h=document.elementFromPoint(x,yy);if(h&&!e.contains(h)&&!(h.closest&&h.closest('#hd,#dstk,#tabs,.tg,#tgb')))out.push(sel+'>'+(h.id||h.className||h.tagName).toString().slice(0,30))}}
   const hd=document.querySelector('#hd').getBoundingClientRect(),st=document.querySelector('#dstk.on');return {hdTop:Math.round(hd.top),hdBot:Math.round(hd.bottom),stTop:st?Math.round(st.getBoundingClientRect().top):null,over:[...new Set(out)],hs:document.documentElement.scrollWidth>innerWidth}});
  const name=`${tag}-${pg==='/'?'home':pg.slice(3)}-${dev.replace(/ /g,'')}${pwa?'-pwa':''}-${th}-${y===H?'bottom':y}`;
  if(r.over.length||r.hs||(r.stTop!=null&&Math.abs(r.stTop-r.hdBot)>1))bad++;
  console.log(name,JSON.stringify(r));
  if(shot&&(dev==='iPhone 13'))await p.screenshot({path:`shots/1214-mobile/${name}.png`})}
 await ctx.close()}
await wk.close();console.log(bad?'FAIL '+bad:'mobile ok');process.exit(bad?1:0)})();
