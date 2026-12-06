import {getSiteCopy} from '../../lib/siteLocales';
import { useState } from 'react';
import Link from 'next/link';
import s from './AboutProject.module.css';

const copy = {
 en: {title:'About our project.',intro:'A little curiosity can open a whole world.',people:'Sergii & Mark',roles:'Developer & inspiration',link:'Read our story',chapters:[
  {title:'Built for a curious mind.',body:'Mark’s questions about countries and flags inspired Sergii to create World Arena. A family idea became a place for everyone to discover the world.'},
  {title:'Our mission.',body:'Make geography accessible, engaging and fun. Every flag is a starting point for understanding a country, its culture and the people who call it home. We want that discovery to feel welcoming, whatever language you speak.'},
  {title:'What comes next.',body:'We keep improving World Arena with new features and broader language support. Our goal stays the same: turn curiosity into a habit of discovering something new.'}]},
 ru: {title:'О нашем проекте.',intro:'Маленькое любопытство открывает большой мир.',people:'Sergii & Mark',roles:'Разработчик и вдохновитель',link:'Читать нашу историю',chapters:[
  {title:'Всё началось с любопытства.',body:'Вопросы Марка о странах и флагах вдохновили Сергея создать World Arena. Семейная идея стала местом, где каждый может открывать для себя мир.'},
  {title:'Наша миссия.',body:'Сделать географию доступной, увлекательной и живой. Каждый флаг помогает познакомиться со страной, её культурой и людьми. Мы хотим, чтобы язык не становился преградой для новых открытий.'},
  {title:'Что дальше.',body:'Мы продолжаем улучшать World Arena, добавлять новые возможности и расширять поддержку языков. Наша цель остаётся прежней: превращать любопытство в привычку узнавать новое.'}]},
 uk: {title:'Про наш проєкт.',intro:'Маленька цікавість відкриває великий світ.',people:'Sergii & Mark',roles:'Розробник і натхненник',link:'Читати нашу історію',chapters:[
  {title:'Усе почалося з цікавості.',body:'Запитання Марка про країни та прапори надихнули Сергія створити World Arena. Сімейна ідея стала місцем, де кожен може відкривати для себе світ.'},
  {title:'Наша місія.',body:'Зробити географію доступною, захопливою та живою. Кожен прапор допомагає познайомитися з країною, її культурою та людьми. Ми прагнемо, щоб мова не ставала перешкодою для нових відкриттів.'},
  {title:'Що далі.',body:'Ми продовжуємо вдосконалювати World Arena, додавати нові можливості та розширювати підтримку мов. Наша мета незмінна: перетворювати цікавість на звичку дізнаватися нове.'}]}
};

// One duotone illustration family, sharp at every display size.
function StoryIcon({kind}:{kind:number}){
 return <svg className={s.icon} viewBox="0 0 100 100" fill="none" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
 {kind===0?<>
 <path d="m13 30 25-11 28 12 22-9v58L66 90 38 78 13 89Z" fill="#1554ee" stroke="#092962" strokeWidth="2.5"/>
 <path d="M38 19v59l28 12V31Z" fill="#b8d0ff"/><path d="M38 19v59m28-47v59" stroke="#092962" strokeWidth="2"/>
 <path className={s.route} d="M21 72c2-32 18-25 29-5s21 10 29-13" stroke="white" strokeWidth="3" strokeDasharray="5 6"/>
 <path d="M81 42c0 5-7 12-7 12s-7-7-7-12a7 7 0 1 1 14 0" fill="white"/>
 <path className={s.spark} d="m57 13-3-7m13 6 2-9m7 12 6-6" stroke="#1554ee" strokeWidth="3"/>
 </>:kind===1?<>
 <circle cx="48" cy="51" r="35" fill="#d7e5ff" stroke="#092962" strokeWidth="2.5"/>
 <path d="m25 28 9-5 10 5-2 8-10 1-3 9-10-3m35-25 5 10 14 4 5 13-9 8-1 18-9 9-4-17-10-5 1-12 10-7-5-10M24 57l13 2 6 10-6 11-7-7Z" fill="#1554ee"/>
 <g className={s.needle}><path d="m67 29-12 31-29 17 13-31Z" fill="#092962" stroke="white" strokeWidth="2"/><path d="m67 29-19 23-9-6Z" fill="white"/><circle cx="48" cy="52" r="5" fill="white"/></g>
 <path d="m81 23 5-7m0 16 9-2" stroke="#1554ee" strokeWidth="3"/>
 </>:<>
 <path className={s.route} d="M42 82C13 90 9 60 23 63s31 32 41 11" stroke="#1554ee" strokeWidth="2.8" strokeDasharray="5 6"/>
 <g className={s.plane}><path d="m34 36 54-18-24 45-14-9-10 11-2-20Z" fill="#1554ee" stroke="#092962" strokeWidth="2.5"/><path d="m38 45 50-27-38 36-10 11 4-17Z" fill="#b8d0ff" stroke="#092962" strokeWidth="2"/><path d="m44 48 44-30" stroke="white" strokeWidth="2"/></g>
 <path d="m75 76 5 5m-15 1 1 9" stroke="#1554ee" strokeWidth="3"/>
 </>}
 </svg>
}

export default function AboutProject({lang,detail=false}:{lang:string;detail?:boolean}){
 const Heading=detail?'h2':'h3';
 const c=getSiteCopy(lang).about;const [active,setActive]=useState<number|null>(0);const [animate,setAnimate]=useState(false);
 return <section className={`${s.section} ${detail?s.detail:''}`} id="our-project" aria-labelledby="project-title">
 {!detail&&<div className={s.heading}><h2 id="project-title">{c.title}</h2><p>{c.intro}</p></div>}
 <div className={s.layout}>
 <figure className={s.portrait}><div className={s.photoStack}><div className={s.backing}/><img src="/sergii-and-mark-portrait.jpg" width="800" height="1200" alt={c.people} loading="lazy"/></div><figcaption><strong>{c.people}</strong><span>{c.roles}</span></figcaption></figure>
 <div className={s.chapters} data-animate={animate}>
 {c.chapters.map((chapter,i)=><article className={s.chapter} data-open={active===i} key={i}>
 <Heading><button id={`project-trigger-${i}`} aria-expanded={active===i} aria-controls={`project-panel-${i}`} onClick={e=>{setAnimate(e.detail!==0);setActive(active===i?null:i)}}><StoryIcon kind={i}/><span>{chapter.title}</span><svg className={s.toggle} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 12h16"/>{active!==i&&<path d="M12 4v16"/>}</svg></button></Heading>
 <div id={`project-panel-${i}`} role="region" aria-labelledby={`project-trigger-${i}`} hidden={active!==i} className={s.panel}><p>{chapter.body}</p></div>
 </article>)}
 {!detail&&<Link href="/about/" className={s.readMore}>{c.link}<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></Link>}
 </div></div></section>
}
