from pathlib import Path
from html.parser import HTMLParser
import json
import re

ROOT = Path(__file__).resolve().parents[1]
VERSION = '0.3.0'

class Parser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.resources = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.append(attrs['id'])
        for key in ('src', 'href'):
            value = attrs.get(key, '')
            if value.startswith('assets/') or value in (
                'styles.css', 'app.js', 'agora-voice.js', 'firebase-config.js', 'manifest.webmanifest', 'service-worker.js'
            ):
                self.resources.append(value)

html = (ROOT / 'index.html').read_text(encoding='utf-8')
parser = Parser()
parser.feed(html)
if len(parser.ids) != len(set(parser.ids)):
    raise SystemExit('FAIL: duplicate HTML id')
missing = [name for name in parser.resources if not (ROOT / name).exists()]
if missing:
    raise SystemExit('FAIL: missing HTML resources: ' + ', '.join(missing))

sw = (ROOT / 'service-worker.js').read_text(encoding='utf-8')
asset_block = sw.split('const ASSETS=')[1].split(';', 1)[0]
precache = re.findall(r"'\./([^']+)'", asset_block)
precache += [f'assets/avatars/{kind}-{i:02d}.webp' for kind in ('male', 'female') for i in range(1, 11)]
missing = [name for name in precache if not (ROOT / name).exists()]
if missing:
    raise SystemExit('FAIL: missing Service Worker assets: ' + ', '.join(missing))

manifest = json.loads((ROOT / 'manifest.webmanifest').read_text(encoding='utf-8'))
for icon in manifest['icons']:
    if not (ROOT / icon['src']).exists():
        raise SystemExit('FAIL: missing manifest icon ' + icon['src'])

config = (ROOT / 'firebase-config.js').read_text(encoding='utf-8')
if 'apiKey: "AIzaSyDgBQExTCTT1N0ncVz9XdkSsXw9IjV8UvU"' not in config:
    raise SystemExit('FAIL: new Buhariki Web New API key is not configured')
if 'projectId: "buhariki-yuch"' not in config:
    raise SystemExit('FAIL: Firebase project ID is not buhariki-yuch')
if 'https://buhariki-yuch-default-rtdb.europe-west1.firebasedatabase.app' not in config:
    raise SystemExit('FAIL: Firebase databaseURL does not match the supplied project')
if 'yuch-games' in config:
    raise SystemExit('FAIL: old YUCH Games Firebase project still appears in config')

rules = json.loads((ROOT / 'firebase-rtdb-rules.json').read_text(encoding='utf-8'))['rules']
if rules.get('.read') is not False or rules.get('.write') is not False:
    raise SystemExit('FAIL: root database read/write must remain closed')
if set(k for k in rules if not k.startswith('.')) != {'buhariki'}:
    raise SystemExit('FAIL: standalone rules must contain only the Buhariki namespace')
if 'yuchNetwork' in rules:
    raise SystemExit('FAIL: YUCH Network rules must not be copied into the Buhariki project')
if 'numChildren' in json.dumps(rules):
    raise SystemExit('FAIL: unsupported numChildren() in Realtime Database rules')
toast_rules = rules['buhariki']['v1']['rooms']['$code']['toast']
if 'acks' not in toast_rules:
    raise SystemExit('FAIL: toast acknowledgement rules are missing')
if 'audience' not in toast_rules['latest'] or 'audience' not in toast_rules['acks']['$uid']['.write']:
    raise SystemExit('FAIL: toast audience snapshot is not protected by rules')
if not all(f'seat{i}' in json.dumps(rules) for i in range(6)):
    raise SystemExit('FAIL: six fixed seat keys are missing from rules')

app = (ROOT / 'app.js').read_text(encoding='utf-8')
for forbidden in ('firebase-storage.js', 'getStorage(', 'uploadBytes(', 'getDownloadURL('):
    if forbidden in app:
        raise SystemExit('FAIL: Spark build still depends on Firebase Storage: ' + forbidden)
if "projectId!=='buhariki-yuch'" not in app:
    raise SystemExit('FAIL: client does not guard against the wrong Firebase project')
if "window.BUHARIKI_FIREBASE_CONFIG" not in app or "window.BUHARIKI_FIREBASE_CONFIG" not in config:
    raise SystemExit('FAIL: Firebase config global mismatch')
if './agora-voice.js' not in sw:
    raise SystemExit('FAIL: Agora voice controller is not precached')
if './assets/beer-mug-logo.svg' not in sw:
    raise SystemExit('FAIL: beer mug logo is not precached')
for asset in ('./assets/art/club-wall.webp', './assets/art/club-food.webp'):
    if asset not in sw:
        raise SystemExit('FAIL: club table artwork is not precached: ' + asset)
if 'toast-connector' in html or 'toast-connector' in app:
    raise SystemExit('FAIL: obsolete dotted toast connector remains')
if 'state.toast.audience' not in app or 'joinedAt' not in app:
    raise SystemExit('FAIL: toast audience snapshot / legacy join-time handling missing')
voice = (ROOT / 'agora-voice.js').read_text(encoding='utf-8')
if "https://buhariki-token.yurmail.workers.dev/rtc/token" not in voice:
    raise SystemExit('FAIL: Agora token Worker endpoint is not configured')
if 'AgoraRTC_N-4.24.10.js' not in voice:
    raise SystemExit('FAIL: pinned Agora Web SDK version is missing')
if 'getIdToken()' not in voice or 'Authorization:' not in voice:
    raise SystemExit('FAIL: Firebase ID token is not sent to the token Worker')
if 'AGORA_APP_CERTIFICATE' in app or 'AGORA_APP_CERTIFICATE' in voice:
    raise SystemExit('FAIL: Agora App Certificate must never be shipped to the browser')
if 'createMicrophoneAudioTrack' not in voice or 'setMuted' not in voice or 'newClient.publish' not in voice:
    raise SystemExit('FAIL: voice publish/mute controls are incomplete')
if 'voice-join' not in html or 'voice-mute' not in html or 'voice-leave' not in html:
    raise SystemExit('FAIL: voice controls are missing from the room UI')
if 'download.agora.io' in sw:
    raise SystemExit('FAIL: Agora CDN must not be included in offline precache')
if "const VERSION='" + VERSION + "'" not in sw:
    raise SystemExit('FAIL: Service Worker version mismatch')
if f'name="yuch-version" content="{VERSION}"' not in html:
    raise SystemExit('FAIL: HTML version metadata mismatch')

if len(list((ROOT / 'assets/avatars').glob('male-*.webp'))) != 10:
    raise SystemExit('FAIL: expected 10 male avatars')
if len(list((ROOT / 'assets/avatars').glob('female-*.webp'))) != 10:
    raise SystemExit('FAIL: expected 10 female avatars')
if (ROOT / 'firebase-storage-rules.txt').exists():
    raise SystemExit('FAIL: Storage rules should not be included in Spark-only build')

# Basic delimiter balance check for each Firebase rule expression (ignoring quoted text).
def balanced(expr):
    depth = 0
    quote = None
    escaped = False
    for ch in expr:
        if quote:
            if escaped:
                escaped = False
            elif ch == '\\':
                escaped = True
            elif ch == quote:
                quote = None
            continue
        if ch in ("'", '"'):
            quote = ch
        elif ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
            if depth < 0:
                return False
    return quote is None and depth == 0

def walk(node, path='rules'):
    if isinstance(node, dict):
        for key, value in node.items():
            if key in ('.read', '.write', '.validate') and isinstance(value, str):
                if not balanced(value):
                    raise SystemExit(f'FAIL: unbalanced expression at {path}/{key}')
            walk(value, path + '/' + key)
    elif isinstance(node, list):
        for i, value in enumerate(node):
            walk(value, path + f'/{i}')
walk(rules)

print('PASS: unique HTML IDs:', len(parser.ids))
print('PASS: local HTML resources:', len(parser.resources))
print('PASS: Service Worker precache resources:', len(precache))
print('PASS: manifest icons:', len(manifest['icons']))
print('PASS: Firebase config points to buhariki-yuch / europe-west1')
print('PASS: standalone Firebase rules contain only Buhariki; root remains closed')
print('PASS: Firebase Storage dependency removed for Spark')
print('PASS: 10 male + 10 female avatars')
print('PASS: Firebase rule expression delimiters balanced')
print('PASS: per-participant toast acknowledgements and frozen audience are protected by rules')
print('PASS: photographic club wall and food spread are precached; no toast connector')
if 'IDLE_TIMEOUT_MS=15*60*1000' not in app or 'lastActiveAt' not in app or 'presenceEnabled' not in app:
    raise SystemExit('FAIL: 15-minute idle cleanup/presence fields missing')
if 'restoreRoom()' in app or "roomCode:load(STORE.room" in app:
    raise SystemExit('FAIL: automatic previous-room restoration remains')
if 'presence' not in rules['buhariki']['v1']['rooms']['$code'] or 'lastActiveAt' not in json.dumps(rules):
    raise SystemExit('FAIL: Firebase presence / lastActiveAt rules missing')
if 'hostUid' not in rules['buhariki']['v1']['rooms']['$code']['meta'] or '.write' not in rules['buhariki']['v1']['rooms']['$code']['meta']['hostUid']:
    raise SystemExit('FAIL: secure host transfer rule missing')
if 'id=\"idle-note\"' not in html:
    raise SystemExit('FAIL: idle timeout notice missing from UI')
print('PASS: 15-minute idle timeout, Firebase presence, host succession, and no automatic room restore')
print('PASS: PWA version handshake:', VERSION)
print('PASS: Agora voice client uses Firebase ID tokens and the protected Cloudflare Worker')
print('PASS: Agora SDK is lazy-loaded and excluded from offline precache')
