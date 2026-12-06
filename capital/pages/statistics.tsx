import {useState} from 'react';
import {useGameStore} from '../src/lib/gameStore';
import {useTranslation} from '../src/lib/translations';
import {getStatisticsCopy} from '../src/lib/statisticsCopy';
import InteriorShell,{useInteriorPreferences} from '../src/components/InteriorShell';
import s from '../styles/statistics.module.css';

const safe=(n:number)=>Number.isFinite(n)?Math.max(0,n):0;
const percent=(n:number)=>Math.min(100,Math.round(safe(n)));
const time=(seconds:number)=>{const n=Math.round(safe(seconds));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`};
function Arrow(){return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>}
function DiscoveryGlobe(){return <svg className={s.globe} viewBox="0 0 180 150" fill="none" aria-hidden="true"><circle cx="90" cy="75" r="48" stroke="currentColor" strokeWidth="2.5"/><ellipse cx="90" cy="75" rx="20" ry="48" stroke="currentColor" strokeWidth="2.5"/><path d="M43 75h94M49 50h82M49 100h82" stroke="currentColor" strokeWidth="2"/><path d="M46 61C-3 99 14 132 101 104s73-68 34-54" stroke="#1554ee" strokeWidth="4"/><circle cx="145" cy="47" r="6" fill="#1554ee"/></svg>}
export default function Statistics(){
 const {language,ready}=useInteriorPreferences();const {t}=useTranslation(language);const c=getStatisticsCopy(language);
 const statistics=useGameStore(x=>x.statistics);const [view,setView]=useState<'region'|'difficulty'>('region');
 const number=(n:number)=>new Intl.NumberFormat(language).format(Math.round(safe(n)));
 const accuracy=statistics.totalQuestions>0?percent(statistics.correctAnswers/statistics.totalQuestions*100):0;
 const regions:Record<string,string>={all:t.allRegions,europe:t.europe,asia:t.asia,africa:t.africa,americas:t.americas,america:t.americas,oceania:t.oceania};
 const levels:Record<string,string>={easy:t.easy,medium:t.medium,hard:t.hard,expert:t.expert,erudite:t.erudite};
 const entries=Object.entries((view==='region'?statistics.regionStats:statistics.difficultyStats)||{});
 return <InteriorShell title={t.statistics} language={language} current="statistics"><div className={s.page}>
 {!ready?<div className={s.loading} role="status">{t.loading}</div>:statistics.totalGames===0?<section className={s.empty}><h1>{c.empty}</h1><DiscoveryGlobe/><p>{c.emptyText}</p><a href="/#new-play" className={s.play}>{c.start}<Arrow/></a><small>{c.local}</small></section>:<>
 <header className={s.heading}><div><h1>{c.title}</h1><p>{c.intro}</p></div><a href="/#new-play" className={s.play}>{c.play}<Arrow/></a></header>
 <dl className={s.metrics}>{[{label:t.totalGames,value:number(statistics.totalGames)},{label:t.totalQuestions,value:number(statistics.totalQuestions)},{label:t.correctAnswers,value:number(statistics.correctAnswers)},{label:t.accuracy,value:accuracy+'%'}].map(item=><div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
 <div className={s.performance}><section className={s.score}><div><h2>{t.bestScore}</h2><strong>{percent(statistics.bestScore)}<span>%</span></strong></div><dl><div><dt>{t.averageScore}</dt><dd>{percent(statistics.averageScore)}%</dd></div><div><dt>{c.answerTime}</dt><dd>{time(statistics.averageTime / 1000)}</dd></div></dl></section><section className={s.streaks} aria-label={t.currentStreak}><dl><div><dt>{t.currentStreak}</dt><dd>{number(statistics.streakCurrent)}</dd></div><div><dt>{t.bestStreak}</dt><dd>{number(statistics.streakBest)}</dd></div></dl><p>{c.streak}</p></section></div>
 <section className={s.breakdown} aria-labelledby="breakdown-title"><div className={s.breakdownHeading}><h2 id="breakdown-title">{c.closer}</h2><div role="group" aria-label={c.closer}><button aria-pressed={view==='region'} aria-controls="statistics-breakdown" onClick={()=>setView('region')}>{t.regionStats}</button><button aria-pressed={view==='difficulty'} aria-controls="statistics-breakdown" onClick={()=>setView('difficulty')}>{t.difficultyStats}</button></div></div>
 <div id="statistics-breakdown" aria-live="polite">{entries.length?<ul className={s.rows}>{entries.map(([key,row])=>{const value=row.total>0?percent(row.correct/row.total*100):0;const label=(view==='region'?regions:levels)[key.toLowerCase()]||key;return <li key={key}><h3>{label}</h3><span className={s.games}>{t.games}: {number(row.games)}</span><div className={s.trackGroup}><span>{t.correctAnswers}: {number(row.correct)} / {number(row.total)}</span><div className={s.track} aria-hidden="true"><span style={{width:value+'%'}}/></div></div><strong className={s.accuracy} aria-label={`${t.accuracy}: ${value}%`}>{value}%</strong></li>})}</ul>:<p className={s.noRows}>{c.none}</p>}</div></section><p className={s.local}>{c.local}</p>
 </>}
 </div></InteriorShell>;
}
