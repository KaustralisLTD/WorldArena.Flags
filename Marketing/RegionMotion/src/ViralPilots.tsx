import React from 'react';
import {AbsoluteFill,CanvasImage,Composition,Folder,interpolate,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import data from './approved-capital-data.json';
type Lang='ru'|'en'|'es'|'uk';
type Props={lang:Lang;kind:'trap'|'flag'|'duel';placement?:'reel'|'story'};
const copy={
ru:{trap:'Не выбирай\nна автомате.',trapQ:'Столица Нидерландов?',flag:'Один фрагмент.\nКакая страна?',flagQ:'Узнаешь этот флаг?',duel:'Две страны.\nПять секунд.',duelQ:'Назови обе столицы',timer:'Сначала ответь. Потом проверь.',answer:'ПРОВЕРЯЕМ',correct:'Амстердам',norway:'Норвегия',flagOptions:['Дания','Норвегия','Исландия'],countries:['ИСПАНИЯ','ИТАЛИЯ'],cities:['Мадрид','Рим'],cta:'Сколько угадал? 0, 1 или 2?',solo:'Угадал? Дай другу 5 секунд.',play:'Следующая загадка — в игре'},
en:{trap:'Don’t answer\non autopilot.',trapQ:'The Netherlands’ capital?',flag:'One tiny detail.\nWhich country?',flagQ:'Can you recognise this flag?',duel:'Two countries.\nFive seconds.',duelQ:'Name both capitals',timer:'Lock in your answer. Then check.',answer:'THE REVEAL',correct:'Amsterdam',norway:'Norway',flagOptions:['Denmark','Norway','Iceland'],countries:['SPAIN','ITALY'],cities:['Madrid','Rome'],cta:'How many did you get? 0, 1 or 2?',solo:'Got it? Give a friend 5 seconds.',play:'Your next challenge is in the game'},
es:{trap:'No respondas\nen automático.',trapQ:'¿La capital de Países Bajos?',flag:'Un solo detalle.\n¿Qué país es?',flagQ:'¿Reconoces esta bandera?',duel:'Dos países.\nCinco segundos.',duelQ:'Nombra las dos capitales',timer:'Elige tu respuesta. Luego comprueba.',answer:'LA RESPUESTA',correct:'Ámsterdam',norway:'Noruega',flagOptions:['Dinamarca','Noruega','Islandia'],countries:['ESPAÑA','ITALIA'],cities:['Madrid','Roma'],cta:'¿Cuántas acertaste? ¿0, 1 o 2?',solo:'¿Acertaste? Dale 5 segundos a un amigo.',play:'El siguiente reto está en el juego'},
uk:{trap:'Не відповідай\nна автоматі.',trapQ:'Столиця Нідерландів?',flag:'Один фрагмент.\nЯка країна?',flagQ:'Упізнаєш цей прапор?',duel:'Дві країни.\nП’ять секунд.',duelQ:'Назви обидві столиці',timer:'Спочатку відповідь. Потім перевір.',answer:'ПЕРЕВІРЯЄМО',correct:'Амстердам',norway:'Норвегія',flagOptions:['Данія','Норвегія','Ісландія'],countries:['ІСПАНІЯ','ІТАЛІЯ'],cities:['Мадрид','Рим'],cta:'Скільки вгадав? 0, 1 чи 2?',solo:'Вгадав? Дай другу 5 секунд.',play:'Наступна загадка — у грі'}
};
export const ViralPilot:React.FC<Props>=({lang,kind,placement='reel'})=>{
const frame=useCurrentFrame();const {fps}=useVideoConfig();const t=frame/fps;const c=copy[lang];const reveal=t>=6;const end=t>=9;const q=data.find(x=>x.country_code==='nl'&&x.lang===lang)!;const oslo=data.find(x=>x.country_code==='no'&&x.lang===lang)!;
const story=placement==='story';
const storyPrompt={ru:'Нажми на ссылку ниже',en:'Tap the link below',es:'Toca el enlace de abajo',uk:'Натисни на посилання нижче'}[lang];
const reelPrompt={ru:'Играть — по адресу ниже',en:'Play at the address below',es:'Juega en la web de abajo',uk:'Грати — за адресою нижче'}[lang];
const url=kind==='flag'?'flags.worldarena.games':'capital.worldarena.games';
const photo=kind==='trap'?q.photo:oslo.photo;
return <AbsoluteFill style={{background:'#526778',fontFamily:'Arial, sans-serif',color:'#fff',overflow:'hidden'}}>
<Audio src={staticFile('viral-pilots/original-challenge-beat.wav')} premountFor={fps} volume={.75}/>
<div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse at 10% 0%, #a6b1aa55, transparent 60%),linear-gradient(155deg,transparent,#263f4c77)'}}/>
<div style={{position:'absolute',inset:0,scale:story?.84:1,transformOrigin:'50% 0%'}}>
<div style={{position:'absolute',left:86,top:128,fontSize:28,letterSpacing:5,color:'#e2e8df'}}>WORLD ARENA <span style={{color:'#ddd9b7'}}> / {kind==='trap'?'01':kind==='flag'?'02':'03'}</span></div>
<div style={{position:'absolute',left:86,top:210,width:850,fontSize:92,fontWeight:800,lineHeight:1.05,letterSpacing:-3,whiteSpace:'pre-line',translate:`0 ${interpolate(frame,[0,.25*fps],[12,0],{extrapolateRight:'clamp'})}px`}}>{end?({ru:'Твой ход.',en:'Your turn.',es:'Tu turno.',uk:'Твій хід.'}[lang]):c[kind]}</div>
<div style={{position:'absolute',left:86,top:430,fontSize:41,color:'#e7e7d1',width:850}}>{reveal?c.answer:kind==='trap'?c.trapQ:kind==='flag'?c.flagQ:c.duelQ}</div>
{kind==='duel'?<div style={{position:'absolute',left:86,top:525,width:850,display:'flex',gap:22}}>
{['es','it'].map((code,i)=><div key={code} style={{width:414,height:715,borderRadius:32,overflow:'hidden',position:'relative',background:'#1e3946',boxShadow:'0 18px 50px #21354144'}}>
<CanvasImage src={staticFile(i===0?'capital-fixes/madrid.jpg':'capital-fixes/rome.jpg')} style={{width:'100%',height:'100%',objectFit:'cover',scale:interpolate(frame,[0,12*fps],[1.1,1.025])}}/>
<div style={{position:'absolute',inset:0,background:'linear-gradient(transparent 40%,#102c3aee)'}}/>
<CanvasImage src={staticFile(`capital-fixes/${code}.png`)} style={{position:'absolute',left:24,top:24,width:116,height:78,objectFit:'contain',borderRadius:9}}/>
<div style={{position:'absolute',left:26,bottom:120,fontSize:30,letterSpacing:2}}>{c.countries[i]}</div>
<div style={{position:'absolute',left:26,bottom:42,fontSize:68,fontWeight:800,color:'#e5e5c9',opacity:reveal?1:0}}>{c.cities[i]}</div>
</div>)}
</div>:<div style={{position:'absolute',left:86,top:525,width:850,height:535,borderRadius:32,overflow:'hidden',boxShadow:'0 18px 50px #21354144',background:'#354f5d'}}>
{kind==='flag'&&!reveal?<CanvasImage src={staticFile('capital-fixes/no.png')} style={{width:'100%',height:'100%',objectFit:'cover',scale:interpolate(frame,[0,6*fps],[4.8,3.2]),translate:'60px 0'}}/>:<CanvasImage src={staticFile(photo)} style={{width:'100%',height:'100%',objectFit:'cover',scale:interpolate(frame,[0,12*fps],[1.1,1.025])}}/>}
<div style={{position:'absolute',inset:0,background:'linear-gradient(transparent 65%,#18303c99)'}}/>
{(kind==='trap'||reveal)&&<CanvasImage src={staticFile(`capital-fixes/${kind==='flag'?'no':'nl'}.png`)} style={{position:'absolute',left:28,top:28,width:150,height:100,objectFit:'contain',background:'#f1f0e9',padding:6,borderRadius:12}}/>}
{kind==='flag'&&reveal&&<div style={{position:'absolute',left:28,bottom:32,fontSize:76,fontWeight:800}}>{c.norway}</div>}
</div>}
{kind!=='duel'&&<div style={{position:'absolute',left:86,top:1100,width:850,display:'flex',flexDirection:'column',gap:16}}>
{(kind==='flag'?c.flagOptions:({ru:['Гаага','Роттердам','Амстердам'],en:['The Hague','Rotterdam','Amsterdam'],es:['La Haya','Róterdam','Ámsterdam'],uk:['Гаага','Роттердам','Амстердам']}[lang])).map((label,i)=>{const right=kind==='flag'?i===1:i===q.answer;return <div key={label} style={{height:91,display:'flex',alignItems:'center',padding:'0 28px',gap:26,borderRadius:18,background:reveal&&right?'#e5e5c9':'#e9eeed',color:'#243e4c',opacity:reveal&&!right?.35:1,scale:reveal&&right?1.025:1,fontSize:46,fontWeight:700}}><span style={{fontSize:29,color:'#6b7d84'}}>{reveal&&right?'✓':String.fromCharCode(65+i)}</span>{label}</div>;})}
</div>}
{kind==='duel'&&<div style={{position:'absolute',left:86,top:1290,width:850,fontSize:48,lineHeight:1.22,color:'#e7e7d1'}}>{reveal?c.cta:c.timer}</div>}
<div style={{position:'absolute',right:154,top:510,width:108,height:108,display:'flex',alignItems:'center',justifyContent:'center',borderRadius:54,background:'#e5e5c9',color:'#243e4c',fontSize:63,fontWeight:800,boxShadow:'0 8px 30px #152f3e55'}}>{reveal?'✓':Math.max(1,Math.min(5,Math.ceil(6-t)))}</div>
<div style={{position:'absolute',left:86,top:1465,width:850,height:7,background:'#ffffff25',borderRadius:9}}><div style={{width:`${Math.min(100,t/6*100)}%`,height:7,background:'#dfdfbb',borderRadius:9}}/></div>
<div style={{position:'absolute',left:86,top:1500,width:850,fontSize:35,color:'#e7e7d1',lineHeight:1.25}}>{end?(story?c.play:reelPrompt):reveal?(kind==='duel'?c.play:c.solo):c.timer}</div>
<div style={{position:'absolute',left:86,top:1590,width:850,fontSize:41,fontWeight:700,letterSpacing:-.5}}>{url} <span style={{color:'#ddd9b7'}}>↗</span></div>
</div>
{story&&<div style={{position:'absolute',top:1435,left:86,width:908,textAlign:'center',fontSize:40,color:'#e7e7d1'}}>{storyPrompt} ↓</div>}
{/* The real link sticker must be attached natively at x540/y1570; never bake a fake clickable button into MP4. */}
</AbsoluteFill>;
};
export const ViralPilotCompositions=()=> <Folder name="New-Viral-Pilots">
<Composition id="ViralTrapRU" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"ru"}}/>
<Composition id="ViralTrapEN" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"en"}}/>
<Composition id="ViralTrapES" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"es"}}/>
<Composition id="ViralTrapUK" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"uk"}}/>
<Composition id="ViralFlagRU" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"ru"}}/>
<Composition id="ViralFlagEN" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"en"}}/>
<Composition id="ViralFlagES" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"es"}}/>
<Composition id="ViralFlagUK" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"uk"}}/>
<Composition id="ViralDuelRU" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"ru"}}/>
<Composition id="ViralDuelEN" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"en"}}/>
<Composition id="ViralDuelES" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"es"}}/>
<Composition id="ViralDuelUK" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"uk"}}/>

<Folder name="Story-Companions">
<Composition id="ViralTrapRUStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"ru",placement:"story"}}/>
<Composition id="ViralTrapENStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"en",placement:"story"}}/>
<Composition id="ViralTrapESStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"es",placement:"story"}}/>
<Composition id="ViralTrapUKStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"trap",lang:"uk",placement:"story"}}/>
<Composition id="ViralFlagRUStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"ru",placement:"story"}}/>
<Composition id="ViralFlagENStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"en",placement:"story"}}/>
<Composition id="ViralFlagESStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"es",placement:"story"}}/>
<Composition id="ViralFlagUKStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"flag",lang:"uk",placement:"story"}}/>
<Composition id="ViralDuelRUStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"ru",placement:"story"}}/>
<Composition id="ViralDuelENStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"en",placement:"story"}}/>
<Composition id="ViralDuelESStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"es",placement:"story"}}/>
<Composition id="ViralDuelUKStory" component={ViralPilot} width={1080} height={1920} fps={30} durationInFrames={360} defaultProps={{kind:"duel",lang:"uk",placement:"story"}}/>
</Folder>
</Folder>;
