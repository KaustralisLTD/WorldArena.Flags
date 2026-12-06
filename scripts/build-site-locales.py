import json,re
from pathlib import Path
base=json.load(open('shared/source-locales.json')); langs=json.load(open('shared/languages.json')); editorial=json.load(open('shared/editorial-locales.json')); facts=json.load(open('shared/fact-locales.json')); overrides=json.load(open('shared/ui-overrides.json'))
def read_strings(code):
 p=Path('World Arena. Flags/Resources')/(code+'.lproj')/'Localizable.strings'
 return {k:v.replace('\\n','\n').replace('\\"','"') for k,v in re.findall(r'"((?:[^"\\]|\\.)*)"\s*=\s*"((?:[^"\\]|\\.)*)";',p.read_text())}
eng=read_strings('en');norm=lambda x:re.sub(r'[^\w ]','',x.lower()).strip(); reverse={norm(v):k for k,v in eng.items()}
alias={'leaderboard':'Leaderboard','returnHome':'Home','question':'Questions','correct':'Correct','gameCompleted':'Game over!','yourResult':'Results','expertDesc':'25 questions, 10 sec per answer','eruditeDesc':'30 questions, 5 sec per answer','selectGameMode':'Game mode','timeAttack':'Time Challenge','mistakes':'My Mistakes','mistakesDesc':'premium.benefit.mistakes.body','totalQuestions':'Questions','games':'Total Games','clearData':'Удалить все данные','clearAllStats':'Безвозвратно удалить все ваши данные','failedToLoadCountries':'Error loading countries','failedToStartGame':'Start Game','installApp':'Download','appFeatures':'Features:','multilingual':'Select Language','differentLevels':'Select Level','resultGreat':'Great job!','resultGood':'Good','resultKeepPracticing':'💪 Keep practicing!','resultGameCompleted':'Game over!','resultAllWorld':'All Regions','resultToHome':'Home'}
out={};unresolved={}
for item in langs:
 l=item['code'];native=read_strings(l); old=base['ui'].get(l,{});ui={}
 def tr(text,default=''):
  key=text if text in eng else reverse.get(norm(text));v=native.get(key,'') if key else ''
  return v or default
 for key,en in base['ui']['en'].items(): ui[key]=old.get(key) or tr(alias.get(key,en),en)
 ui['language']=tr('onboarding_language_sheet_title',ui['language'])
 ui.update({k:v for k,v in overrides.get(l,{}).items() if k not in ['level','streak']})
 p=editorial.get(l)
 if p:
  direct={'about':'about','aboutTitle':'aboutTitle','aboutDescription':'originBody','aboutMission':'missionBody','aboutInspiration':'originBody','aboutFeatures':'intro','aboutFuture':'futureBody','developer':'roles','inspiration':'origin','ourMission':'mission','projectFuture':'future','averageScore':'average','averageTime':'average','resultAverageTime':'average','rank':'rank','player':'player','date':'date','platform':'platform','lastUpdate':'updated','confirmAction':'confirm','incorrect':'incorrect','selectCountryFlag':'selectFlag','clearDataConfirm':'clearConfirm','noMistakesToReview':'noMistakes','appDescription':'intro','gameNotFound':'missing','differentLevelsDesc':'intro','modernUIDesc':'intro','modernUI':'aboutTitle','resultNotBad':'intro','resultKeepPracticing':'stay'}
  for k,v in direct.items():
   if l not in base['ui']:ui[k]=p[v]
  if l not in base['ui']:
   ui['regionStats']=ui['statistics']+' · '+ui['region'];ui['difficultyStats']=ui['statistics']+' · '+ui['difficulty'];ui['aboutApp']=p['aboutTitle'];ui['averageScore']=p['average']+' · '+ui['score'];ui['averageTime']=p['average']+' · '+ui['time'];ui['resultAverageTime']=ui['averageTime'];ui['leaderboard']=p['rank'];ui['gameCompleted']=ui['resultGameCompleted'];ui['yourResult']=ui['score'];ui['failedToStartGame']=tr('Error',p['incorrect']);ui['appFeatures']=p['intro'];ui['multilingual']=ui['language'];ui['differentLevels']=ui['difficulty'];ui['resultAllWorld']=ui['allRegions']
  landing={**base['landing']['en'],'hero':[p['small'],p['world']],'intro':p['intro'],'play':ui['startGame'],'explore':ui['allRegions'],'discover':ui['allRegions'],'bridge':p['beyond'],'beyond':p['beyond'],'one':p['one'],'question':ui['whichCountryFlag'],'correct':ui['correct'],'wrong':p['incorrect'],'next':p['next'],'previous':p['previous'],'pause':p['pause'],'resume':p['resume'],'source':p['source'],'close':p['intro'],'app':' · '.join([tr('Duel',ui['classic']),ui['currentStreak'],ui['mistakes']]),'region':ui['region'],'level':ui['difficulty'],'mode':ui['selectGameMode'],'loading':ui['loading'],'retry':ui['failedToLoadCountries'],'motion':p['motion'],'skip':ui['selectGameMode']}
  about={'title':p['aboutTitle'],'intro':p['missionBody'],'people':'Sergii & Mark','roles':p['roles'],'link':p['read'],'chapters':[{'title':p['origin'],'body':p['originBody']},{'title':p['mission'],'body':p['missionBody']},{'title':p['future'],'body':p['futureBody']}]}
  profile={'play':ui['startGame'],'tag':p['intro'],'level':overrides[l]['level'],'streak':overrides[l]['streak'],'open':p['openProfile'],'code':p['code'],'copy':p['copy'],'copied':p['copied'],'hint':p['friendHint'],'home':ui['home'],'missing':p['missing'],'missingBody':p['missingBody'],'fallback':p['code'],'title':tr('User Profile',p['aboutTitle'])}
  exit={'size':p['size'],'title':p['exit'],'prompt':p['exitBody'],'stay':p['stay'],'leave':p['leave']}
 else:
  landing=base['landing'][l];about=base['about'][l];profile=base['profile'][l]
  exit={'en':['Text size','Leave this game?','Your current result will be lost. Stay to continue from this question.','Keep playing','End game and leave'],'ru':['Размер текста','Завершить игру?','Текущий результат будет потерян. Можно остаться и продолжить с этого вопроса.','Продолжить игру','Завершить и выйти'],'uk':['Розмір тексту','Завершити гру?','Поточний результат буде втрачено. Ви можете залишитися й продовжити з цього питання.','Продовжити гру','Завершити та вийти']}[l];exit=dict(zip(['size','title','prompt','stay','leave'],exit))
 if p:
  ui['back']=ui['home'];ui['mode']=ui['selectGameMode'];ui['installApp']='App Store';ui['mistakesDesc']=tr('premium.benefit.mistakes.body',ui['mistakes']);ui['mistakes']=tr('Мои ошибки',ui['mistakes'])
 ui['multilingualDesc']='30 · '+ui['language']
 explore=base['explore']['landingCopy'].get(l)
 if not explore:
  e=base['explore']['landingCopy']['en'];explore={k:([] if isinstance(v,list) else '') for k,v in e.items()}
  explore.update(hero=p['intro'],intro=p['missionBody'],play=ui['startGame'],explore=ui['allRegions'],about=p['about'],setup=ui['selectGameMode'],setupBody=p['intro'],featured=ui['region'],region=ui['region'],level=ui['difficulty'],mode=ui['selectGameMode'],start=ui['startGame'],learn=ui['whichCountryFlag'],learnBody=p['intro'],challenge=p['friendHint'],challengeBody=p['friendHint'],saved=ui['statistics'],savedBody=p['intro'],story=p['beyond'],storyBody=p['missionBody'],search=tr('learning.search.placeholder',ui['allRegions']),all=ui['allRegions'],open=ui['region'],credit=p['source'],app=p['intro'],appBody=p['intro'],download='App Store',benefits=[tr('Duel',ui['classic']),ui['currentStreak'],p['beyond']],benefitBodies=[p['friendHint'],p['intro'],p['missionBody']],footer=p['one'],local=p['intro'],close=ui['cancel'],source=p['source'],none=ui['gameNotFound'],loading=ui['loading'],retry=ui['failedToLoadCountries'],more=ui['allRegions'],practice=ui['startGame'],photoSource=p['source'],details=ui['region'],loadingPhotos=ui['loading'])
 if p:
  ui.update({k:v for k,v in overrides[l].items() if k not in ['level','streak']});ui['totalQuestions']=ui['question'];ui['mistakesDesc']=ui['mistakes'];ui['returnHome']=ui['home'];ui['resultToHome']=ui['home']
  ui['resultNotBad']=ui['correct'];ui['resultKeepPracticing']=p['resume'];ui['modernUI']=p['motion'];ui['gameNotFound']=ui['failedToStartGame']
  explore.update(none=tr('learning.no_results',ui['failedToLoadCountries']),every=ui['allRegions'],everyBody=p['missionBody'],ways=ui['selectGameMode'],waysBody=' · '.join(ui[k] for k in ['classic','timeAttack','survival','mistakes']),japan=tr('Japan','日本'),japanBody=facts[l][0])
 out[l]={'explore':explore,'ui':ui,'landing':landing,'about':about,'profile':profile,'exit':exit,'facts':facts.get(l,[x['fact'].get(l,'') for x in base['facts']])}
 unresolved[l]=[k for k,v in ui.items() if v==base['ui']['en'][k] and l not in base['ui']]
Path('shared/site-locales.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(json.dumps(unresolved,ensure_ascii=False,indent=2))
