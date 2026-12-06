"""Editorial corrections checked against primary sources, with short lyric excerpts."""
import json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
p=root/'artifacts/content-refresh/learning-details.json';data=json.loads(p.read_text())
for lang,text in {
'en':'The temples at Abu Simbel were dismantled and rebuilt on higher ground to save them from the waters of Lake Nasser. UNESCO coordinated this extraordinary international rescue.',
'ru':'Храмы Абу-Симбела разобрали на блоки и собрали выше, чтобы спасти их от вод озера Насер. Эту международную операцию координировала ЮНЕСКО.',
'uk':'Храми Абу-Сімбела розібрали на блоки й зібрали вище, щоб урятувати їх від вод озера Насер. Цю міжнародну операцію координувала ЮНЕСКО.'}.items():
 data['EG']['facts'][lang]['items'].insert(0,text)
 data['EG']['facts'][lang]['items']=list(dict.fromkeys(data['EG']['facts'][lang]['items']))[:3]
 data['EG']['facts'][lang]['extraSource']='https://whc.unesco.org/en/list/88/'
for lang,text in {
'en':'“Pátria” was composed in 1975 by Afonso de Araújo, with words by Francisco Borja da Costa. Timor-Leste adopted it as its national anthem when independence was restored in 2002.',
'ru':'Музыку «Pátria» в 1975 году написал Афонсу ди Араужу, слова — Франсишку Боржа да Кошта. Гимн принят при восстановлении независимости Восточного Тимора в 2002 году.',
'uk':'Музику «Pátria» 1975 року написав Афонсу ді Араужу, слова — Франсішку Боржа да Кошта. Гімн ухвалено під час відновлення незалежності Східного Тимору 2002 року.'}.items():
 data['TL']['anthems'][lang]={'title':'Pátria','text':text,'url':'https://timor-leste.gov.tl/?p=34&lang=en','attribution':'Government of Timor-Leste','excerpt':'Pátria, Pátria, Timor-Leste, nossa Nação.'}
for lang,text in {
'en':'“Biladi, Biladi, Biladi” has been Egypt’s national anthem since 1979. Sayed Darwish composed the music and Muhammad Yunis al-Qady wrote the words. The refrain is an expression of love and devotion to the homeland.',
'ru':'«Биляди, Биляди, Биляди» — гимн Египта с 1979 года. Музыку написал Сайед Дарвиш, слова — Мухаммад Юнис аль-Кади. Припев выражает любовь и преданность родине.',
'uk':'«Біляді, Біляді, Біляді» — гімн Єгипту з 1979 року. Музику написав Саєд Дарвіш, слова — Мухаммад Юніс аль-Каді. Приспів виражає любов і відданість батьківщині.'}.items():
 data['EG']['anthems'][lang]['text']=text
 data['EG']['anthems'][lang]['excerpt']='بلادي بلادي بلادي\nلك حبي وفؤادي'
data['DE']['anthems']['en']={'title':'Deutschlandlied · third verse','text':'Germany’s national anthem is the third verse of the Deutschlandlied. Hoffmann von Fallersleben wrote the words in 1841 to a melody by Joseph Haydn. Its central themes are unity, justice and freedom. The third verse was confirmed as the anthem of reunited Germany in 1991.','url':'https://www.bundesregierung.de/breg-de/schwerpunkte/nationalhymne-deutschland-461412','attribution':'Federal Government of Germany'}
for dest in [p,root/'World Arena. Flags/Resources/learning-details.json',root/'web/public/data/learning-details.json']:dest.write_text(json.dumps(data,ensure_ascii=False,indent=2))
