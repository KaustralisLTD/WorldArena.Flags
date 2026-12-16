from pathlib import Path
import urllib.request, concurrent.futures
ROOT=Path(__file__).resolve().parent
MODELS={'en':'en/en_GB/alba/medium/en_GB-alba-medium','ru':'ru/ru_RU/denis/medium/ru_RU-denis-medium','uk':'uk/uk_UA/ukrainian_tts/medium/uk_UA-ukrainian_tts-medium','es':'es/es_ES/sharvard/medium/es_ES-sharvard-medium'}
def fetch(lang, stem):
    dest=ROOT/'voices'/'models';dest.mkdir(exist_ok=True)
    for ext in ['.onnx','.onnx.json']:
        target=dest/(lang+ext)
        if not target.exists():
            urllib.request.urlretrieve('https://huggingface.co/rhasspy/piper-voices/resolve/main/'+stem+ext,str(target)+'.part')
            Path(str(target)+'.part').rename(target)
    urllib.request.urlretrieve('https://huggingface.co/rhasspy/piper-voices/raw/main/'+stem.rsplit('/',1)[0]+'/MODEL_CARD',ROOT/'licenses'/(lang+'-MODEL_CARD.md'))
    print('VOICE READY',lang,flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(lambda kv:fetch(*kv),MODELS.items()))
