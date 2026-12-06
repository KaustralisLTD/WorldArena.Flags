const {chromium}=require('/Users/spilberg/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('fs'),path=require('path');
const repo=path.resolve(__dirname,'../..'),root=path.join(repo,'artifacts/flags-store-dec03'),headlines=require('./headlines.json');
const scenes=['quiz','duel','map','country','regions','quests','achievements','league','statistics','avatars'];
const langs=process.argv.slice(2).length?process.argv.slice(2):Object.keys(headlines);
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
(async()=>{let browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});let report=[];
try { for(let lang of langs)for(let [format,width,height,source] of [['iphone',1320,2868,'iphone'],['iphone-medium',1206,2622,'iphone'],['ipad',2064,2752,'ipad']]) {
 let out=path.join(root,lang,format);fs.mkdirSync(out,{recursive:true});let page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 for(let [index,scene] of scenes.entries()){
  const raw=path.join(root,'raw',source,lang,scene+'.png');if(!fs.existsSync(raw)){if(process.env.ALLOW_PENDING)continue;throw Error('Missing capture '+raw)}
  const target=path.join(out,String(index+1).padStart(2,'0')+'.png');if(fs.existsSync(target)&&fs.statSync(target).size>10000&&!process.env.FORCE)continue;
  const tablet=source==='ipad',light=[3,4,8].includes(index),rtl=lang==='ar';let W=tablet?2064:1320,H=tablet?2752:2868,scale=width/W;
  let img=fs.readFileSync(raw).toString('base64');
  let html=`<!DOCTYPE html><html lang="${lang}" dir="${rtl?'rtl':'ltr'}"><meta charset="utf-8"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden}body{font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;background:${light?'#f4f6f2':'#071b2b'}}
.canvas{position:relative;width:${W}px;height:${H}px;transform:scale(${scale});transform-origin:top left;overflow:hidden;color:${light?'#092b3c':'#f6f6f0'};background:radial-gradient(ellipse at 75% 75%,${light?'#d4e9e4':'#174e59'} 0%,transparent 65%),${light?'#f4f6f2':'#071b2b'}}
.brand{position:absolute;top:${tablet?92:86}px;left:${tablet?120:90}px;font-size:${tablet?35:28}px;font-weight:650;letter-spacing:5px;direction:ltr;color:${light?'#496b75':'#abc7cf'}}
.number{position:absolute;top:${tablet?92:86}px;right:${tablet?120:90}px;font-size:${tablet?32:25}px;direction:ltr;color:${light?'#496b75':'#abc7cf'}}
h1{position:absolute;top:${tablet?220:220}px;left:${tablet?120:90}px;width:${tablet?1824:1140}px;margin:0;font-size:${tablet?142:126}px;line-height:1.12;font-weight:750;letter-spacing:${['ar','hi','bn','ta','te','th','zh','zh-Hant','ja','ko'].includes(lang)?0:-3}px;text-align:${rtl?'right':'left'};overflow-wrap:normal;text-wrap:${['zh','zh-Hant','ja','ko'].includes(lang)?'balance':'wrap'}}
.accent{position:absolute;top:${tablet?535:700}px;${rtl?'right':'left'}:${tablet?120:90}px;width:140px;height:10px;border-radius:5px;background:#55d9bd}
.frame{position:absolute;top:${tablet?640:820}px;left:${tablet?300:235}px;width:${tablet?1464:850}px;padding:12px;border:2px solid ${light?'#c5d6d5':'#547078'};border-radius:${tablet?48:64}px;background:#0a0d10;box-shadow:0 40px 90px #0005;overflow:hidden}
.frame img{width:100%;height:auto;display:block;border-radius:${tablet?36:50}px}
.footer{position:absolute;bottom:55px;left:90px;right:90px;display:flex;justify-content:space-between;font-size:23px;letter-spacing:3px;color:${light?'#496b75':'#abc7cf'};direction:ltr}
</style><main class="canvas"><div class="brand">WORLD ARENA / FLAGS</div><div class="number">${String(index+1).padStart(2,'0')} / 10</div><h1>${esc(headlines[lang][index])}</h1><div class="accent"></div><div class="frame"><img src="data:image/png;base64,${img}"></div><div class="footer"><span>WORLD ARENA</span><span>${tablet?'iPad':'iPhone'}</span></div></main></html>`;
  await page.setContent(html);await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
  let result=await page.evaluate(({scale,maxHeight})=>{let h=document.querySelector('h1'),font=parseFloat(getComputedStyle(h).fontSize);while(h.getBoundingClientRect().height/scale>maxHeight&&font>48){font-=2;h.style.fontSize=font+'px'};let frame=document.querySelector('.frame').getBoundingClientRect();return {font,titleHeight:h.getBoundingClientRect().height/scale,frameBottom:frame.bottom/scale,imagesValid:[...document.images].every(x=>x.naturalWidth>0)}},{scale,maxHeight:tablet?290:420});
  if(!result.imagesValid||result.titleHeight>(tablet?290:420)+1||result.frameBottom>H-90)throw Error('Layout overflow '+lang+' '+format+' '+scene+' '+JSON.stringify(result));
  await page.screenshot({path:target});report.push({lang,format,scene,...result});
 }
 await page.close();console.log(lang,format,'rendered',JSON.stringify(report.slice(-1)),true);
 }
 fs.writeFileSync(path.join(root,'render-audit-'+Date.now()+'.json'),JSON.stringify(report,null,2));
} finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
