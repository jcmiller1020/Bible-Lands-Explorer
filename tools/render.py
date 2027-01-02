# Records narration and people's lines with Kokoro. Usage: python3 tools/render.py tools/stops.json
# People speak with a light Middle Eastern accent: tapped r, plain o and e, and a little of a Mediterranean voice mixed in.
# ACCENT=2 makes it stronger, ACCENT=0 turns it off. Muffled voices are brightened so that all of them sound equally close.
import json, re, sys, os, subprocess, tempfile, soundfile as sf, numpy as np
from kokoro_onnx import Kokoro
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.environ.get('OUT', os.path.join(ROOT, 'public', 'audio')); os.makedirs(OUT, exist_ok=True)
MODELS = os.environ.get('KOKORO_DIR', os.path.join(ROOT, 'models'))
def fnv(s):
    h = 0x811c9dc5
    for ch in [ord(c) for c in s]:
        h ^= ch & 0xffffffff; h = (h * 0x01000193) & 0xffffffff
    return format(h, '08x')
BOOKS = {'Gen':'Genesis','Exod':'Exodus','Ex':'Exodus','Lev':'Leviticus','Num':'Numbers','Deut':'Deuteronomy','Josh':'Joshua','Judg':'Judges','Sam':'Samuel','Kgs':'Kings','Chr':'Chronicles','Neh':'Nehemiah','Ps':'Psalm','Prov':'Proverbs','Isa':'Isaiah','Jer':'Jeremiah','Ezek':'Ezekiel','Dan':'Daniel','Matt':'Matthew','Mk':'Mark','Rom':'Romans','Cor':'Corinthians','Gal':'Galatians','Eph':'Ephesians','Rev':'Revelation','Heb':'Hebrews','Mic':'Micah','Zech':'Zechariah'}
def spoken(t):
    t = re.sub(r'\s*\((?:[^()]*\d+:\d+[^()]*|[^()]*\bch\.?\s*\d+[^()]*)\)', '', t)   # drop citation parentheses
    t = re.sub(r'\bc\.\s*(?=\d)', 'about ', t)
    t = re.sub(r'(\d+)\s*BC\b', r'\1 B.C.', t); t = re.sub(r'\bAD\s*(\d+)', r'A.D. \1', t)
    t = t.replace('B.C..', 'B.C.').replace('A.D..', 'A.D.')
    t = t.replace('–', ' to ').replace('—', ', ').replace(' ,', ',')
    t = re.sub(r'\s{2,}', ' ', t).strip()
    return t
ACCENT = int(os.environ.get('ACCENT', '1'))
NARRATOR = 'af_heart'
# the name in the site's code -> the voices mixed to make it (the breathy or muffled ones are replaced)
MIX = {'af_bella': {'af_bella': .7, 'ef_dora': .3}, 'af_nicole': {'af_nova': .65, 'ef_dora': .35}, 'af_sarah': {'af_sarah': .7, 'if_sara': .3}, 'af_aoede': {'af_alloy': .7, 'if_sara': .3}, 'af_kore': {'af_jessica': .65, 'ef_dora': .35}, 'af_sky': {'af_sky': .75, 'ef_dora': .25},
       'am_michael': {'am_michael': .7, 'em_alex': .3}, 'am_adam': {'am_adam': .65, 'im_nicola': .35}, 'am_eric': {'am_puck': .6, 'em_alex': .4}, 'af_nova': {'af_nova': .75, 'ef_dora': .25}, 'am_puck': {'am_puck': .7, 'im_nicola': .3}, 'am_liam': {'am_liam': .65, 'em_alex': .35}, 'am_onyx': {'am_echo': .6, 'im_nicola': .4}, 'bm_george': {'bm_george': .65, 'em_alex': .35}, 'bm_lewis': {'bm_lewis': .7, 'im_nicola': .3}, 'am_fenrir': {'am_fenrir': .65, 'im_nicola': .35}}
def accented(p):
    p = p.replace('ɾ', 't')
    for a, b in [('ɚ', 'əɾ'), ('ɜːɹ', 'eɾ'), ('ɜː', 'eɾ'), ('ɹ', 'ɾ'), ('oʊ', 'oː'), ('eɪ', 'eː')]: p = p.replace(a, b)
    if ACCENT > 1:
        for a, b in [('æ', 'a'), ('ʌ', 'a'), ('ɪ', 'i'), ('ʊ', 'u'), ('ɐ', 'a'), ('ɫ', 'l'), ('ᵻ', 'i')]: p = p.replace(a, b)
        p = p.replace('ai', 'aɪ').replace('au', 'aʊ').replace('ɔi', 'ɔɪ')
    return re.sub('ɾɾ+', 'ɾ', p)
def chunks(p, n=480): # the model takes about 500 sounds at a time: cut after a sentence, else a comma
    while len(p) > n:
        i = max(p.rfind(c, 0, n) for c in '.?!')
        if i < 80: i = p.rfind(',', 0, n)
        if i < 80: i = p.rfind(' ', 0, n)
        yield p[:i + 1]; p = p[i + 1:].strip()
    if p: yield p
def say(t, v, sp):
    if v == NARRATOR or not ACCENT: return k.create(t, voice=v, speed=sp, lang='en-us')
    st = sum(k.get_voice_style(n) * w for n, w in MIX[v].items()).astype(np.float32); out = []
    for c in chunks(accented(k.tokenizer.phonemize(t, 'en-us'))):
        s, sr = k.create(''.join(x for x in c if x in k.tokenizer.vocab), voice=st, speed=sp, is_phonemes=True); out += [s, np.zeros(int(sr * .18), np.float32)]
    return np.concatenate(out[:-1]), sr
def treble(s, sr): # how much brightness this clip needs, in dB, to sound close and clear
    f = np.fft.rfftfreq(len(s), 1 / sr); P = abs(np.fft.rfft(s)) ** 2; have = 10 * np.log10(P[(f > 3000) & (f < 10000)].sum() / P.sum() + 1e-9)
    return float(np.clip(-12.5 - have, 0, 9))
k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
items = json.load(open(sys.argv[1]))
done = 0
for it in items:
    key = fnv(it['v'] + '|' + it['t']); path = f'{OUT}/{key}.mp3'
    if os.path.exists(path): continue
    txt = spoken(it['t'])
    s, sr = say(txt, it['v'], it.get('s', 0.96)); hi = treble(s, sr)
    s = np.concatenate([np.zeros(int(sr*0.15)), s, np.zeros(int(sr*0.25))]).astype(np.float32)
    sf.write(os.path.join(tempfile.gettempdir(), f'r_{os.getpid()}.wav'), s, sr)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',os.path.join(tempfile.gettempdir(), f'r_{os.getpid()}.wav'),'-af',f'highpass=f=70,equalizer=f=260:t=q:w=1:g=-{min(3,hi/2):.1f},treble=g={hi:.1f}:f=3600,loudnorm=I=-18:TP=-1.5','-ar','24000','-ac','1','-c:a','libmp3lame','-b:a','64k',path], check=True)
    done += 1
    if done % 10 == 0: print(done, flush=True)
print('done', done)
