"""Generate two bounded voice auditions; never publishes or overwrites source media."""
import hashlib
import json
import os
import re
import subprocess
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOCIAL = ROOT.parents[2]
SETTINGS = SOCIAL / 'speech.local.json'
local = json.loads(SETTINGS.read_text()) if SETTINGS.is_file() else {}
ENV = Path(os.environ.get('WORLD_ARENA_ENV_FILE') or local.get('env_file') or SOCIAL / '.env.local')
PROJECT = os.environ.get('OPENAI_PROJECT_ID') or local.get('project', '')
TEXT = 'Франція — сусід Бразилії?! Між ними океан. Де ж проходить спільний кордон? У Французькій Гвіані, в Південній Америці. Це частина Франції. Тому Бразилія — її сухопутний сусід. Ба більше: це найдовший сухопутний кордон Франції. Карта самої Європи приховує розгадку. Хто б із цим посперечався? Покажи йому цю карту.'
INSTRUCTIONS = '''Speak only the supplied Ukrainian text, in natural native Ukrainian, with authentic Ukrainian vowels, consonants and word stress. Be a warm, engaging geography presenter talking to one friend. The opening is a genuinely surprised question, then a brief curious pause; reveal the answer with confidence and explain conversationally. Brisk but unhurried, around 25-29 seconds for the complete script. Use expressive but restrained intonation and connected phrasing. No announcer booming, exaggerated theatre, sing-song cadence or robotic word-by-word delivery. Preserve every word, no added introduction or spoken directions. No background sounds or music. Do not imitate any real individual.'''

def save(path, data):
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    os.replace(tmp, path)

def main():
    match = re.search(r'^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.+?)\s*$', ENV.read_text(), re.M)
    if not match:
        raise SystemExit('No configured credential')
    key = match.group(1).strip().strip('\"\'')
    results = []
    for voice in ('cedar', 'marin'):
        output = ROOT / ('uk-border-' + voice + '.wav')
        evidence = output.with_suffix('.json')
        pending = output.with_suffix('.pending.json')
        if output.exists() and evidence.exists():
            results.append(json.loads(evidence.read_text()))
            continue
        if pending.exists():
            raise SystemExit('Previous request unconfirmed; inspect before retrying')
        request = {'model': 'gpt-4o-mini-tts', 'voice': voice, 'input': TEXT,
                   'instructions': INSTRUCTIONS, 'response_format': 'wav'}
        save(pending, {'status': 'request_started', 'request': request, 'started_at': datetime.now(timezone.utc).isoformat()})
        req = urllib.request.Request('https://api.openai.com/v1/audio/speech',
            data=json.dumps(request).encode(), headers={'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + key, 'OpenAI-Project': PROJECT})
        try:
            with urllib.request.urlopen(req, timeout=120) as response:
                raw = response.read()
                request_id = response.headers.get('x-request-id')
        except urllib.error.HTTPError as e:
            save(evidence, {'status': 'failed', 'http_status': e.code, 'voice': voice})
            raise SystemExit('Speech request failed: HTTP ' + str(e.code)) from None
        except Exception:
            raise SystemExit('Speech request interrupted; inspect pending record before retrying') from None
        output.write_bytes(raw)
        probe = json.loads(subprocess.check_output(['/opt/homebrew/bin/ffprobe','-v','error','-show_format','-show_streams','-of','json',str(output)]))
        result = {'status': 'generated_pending_listening', 'voice': voice, 'model': request['model'],
                  'project_id': PROJECT, 'request_id': request_id, 'request': request,
                  'file': str(output), 'sha256': hashlib.sha256(raw).hexdigest(),
                  'seconds': float(probe['format']['duration']), 'streams': probe['streams'],
                  'generated_at': datetime.now(timezone.utc).isoformat(), 'actual_cost_not_returned': True}
        save(evidence, result)
        save(pending, {'status': 'completed', 'evidence': str(evidence)})
        results.append(result)
        print(json.dumps({'voice': voice, 'seconds': result['seconds'], 'file': str(output)},ensure_ascii=False), flush=True)
    save(ROOT/'sample-manifest.json', {'purpose': 'User voice-quality comparison before bulk regeneration',
         'synthetic_voice': True, 'published': False, 'requests_maximum': 2, 'samples': results})

if __name__ == '__main__':
    main()
