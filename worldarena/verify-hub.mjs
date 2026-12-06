import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const require=createRequire('/tmp/worldarena-hub-qa/package.json');const {chromium}=require('playwright-core');
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
await context.addInitScript(()=>{Element.prototype.requestPointerLock=()=>Promise.reject(Error('disabled for QA'));Element.prototype.setPointerCapture=()=>{};Element.prototype.releasePointerCapture=()=>{}});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:3110/?lang=en');await page.waitForSelector('html.sc-ready');await page.waitForFunction(()=>document.querySelector('#language').options.length===30);
const translations=JSON.parse(await fs.readFile(new URL('./public/locales.json',import.meta.url)));
const results=[];
for(const {code} of translations.languages){await page.locator('#language').selectOption(code);const state=await page.evaluate(()=>({language:document.documentElement.lang,overflow:document.documentElement.scrollWidth>innerWidth,heading:document.querySelector('h1').innerText,capitals:document.querySelector('.capitals-game h3').innerText,links:Array.from(document.querySelectorAll('.game-link')).map(a=>a.href)}));if(state.language!==code||state.overflow||!state.capitals||state.links.some(x=>!x.endsWith('?lang='+code)))throw Error(JSON.stringify(state));results.push(state)}
await page.locator('#language').selectOption('ru');await page.locator('[data-country="JPN"]').click();await page.waitForFunction(()=>Array.from(document.images).every(i=>i.complete&&i.naturalWidth>0));if(await page.locator('.capitals-game .capital-name').innerText()!=='Токио')throw Error('Country switch failed');await page.locator('[data-select-game="capitals"]').click();if(await page.locator('#selected-game-link').getAttribute('href')!=='https://capital.worldarena.games/?lang=ru')throw Error('Wrong Capitals destination');
await page.locator('.game-link[href^="https://capital.worldarena.games"]').click();await page.waitForURL('https://capital.worldarena.games/**');if(!await page.title())throw Error('Capital destination did not load');
await fs.writeFile(new URL('../scrollcraft/builds/worldarena-hub/qa/functional-results.json',import.meta.url),JSON.stringify({languages:results.length,countrySwitch:'passed',selectedGame:'passed',capitalNavigation:page.url(),consoleErrors:errors,results},null,2));if(errors.length)throw Error(errors.join('\n'));await browser.close();console.log('30 languages, no mobile overflow, country switch and real Capitals navigation passed.');
