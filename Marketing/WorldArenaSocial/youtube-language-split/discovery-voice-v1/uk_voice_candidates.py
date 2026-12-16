from pathlib import Path
import wave
from piper import PiperVoice,SynthesisConfig
R=Path(__file__).resolve().parent
voice=PiperVoice.load(R/'voices/models/uk.onnx')
text="фра́нція — сусі́д брази́лії? між ни́ми океа́н. де ж прохо́дить спі́льний кордо́н? у францу́зькій гвіа́ні, в півде́нній аме́риці. це части́на фра́нції. хто б із цим поспере́чався? покажи́ йому́ цю ка́рту."
for speaker in [0,1,2]:
 with wave.open(str(R/'qa'/f'uk-stressed-{speaker}.wav'),'wb') as w:voice.synthesize_wav(text,w,SynthesisConfig(speaker_id=speaker,length_scale=1.05,noise_scale=.5,noise_w_scale=.333))
 print('candidate',speaker,flush=True)
