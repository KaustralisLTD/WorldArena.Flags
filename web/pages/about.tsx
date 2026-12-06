import InteriorShell,{useInteriorPreferences} from '../src/components/InteriorShell';
import AboutProject from '../src/components/landing/AboutProject';
import SocialLinks from '../src/components/SocialLinks';
import {getInteriorCopy} from '../src/lib/interiorCopy';
import {getSiteCopy} from '../src/lib/siteLocales';
import s from '../styles/interior.module.css';
export default function About(){
 const {language}=useInteriorPreferences();const c=getInteriorCopy(language);const story=getSiteCopy(language).about;
 return <InteriorShell title={story.title} language={language} current="about">
 <section className={s.about}><h1 id="project-title" className={s.aboutTitle}>{c.story[0]}<span>{c.story[1]}</span></h1>
 <AboutProject lang={language} detail/></section>
 <section className={s.playStrip}><h2>{c.keep}</h2><div><a href="/#new-play">{c.flags}<span aria-hidden="true">↗</span></a><a href="https://capital.worldarena.games/">{c.capitals}<span aria-hidden="true">↗</span></a></div></section>
 <section className={s.community}><h2>{c.community}</h2><p>{c.social}</p><SocialLinks/></section>
 </InteriorShell>;
}
