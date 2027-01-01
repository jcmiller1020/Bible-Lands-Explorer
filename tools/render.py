# Records narration and people's lines with Kokoro. Usage: python3 tools/render.py tools/stops.json
import json, re, sys, os, subprocess, tempfile, soundfile as sf, numpy as np
from kokoro_onnx import Kokoro
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'audio'); os.makedirs(OUT, exist_ok=True)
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
k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
items = json.load(open(sys.argv[1]))
done = 0
for it in items:
    key = fnv(it['v'] + '|' + it['t']); path = f'{OUT}/{key}.mp3'
    if os.path.exists(path): continue
    txt = spoken(it['t'])
    s, sr = k.create(txt, voice=it['v'], speed=it.get('s', 0.96), lang='en-us')
    s = np.concatenate([np.zeros(int(sr*0.15)), s, np.zeros(int(sr*0.25))]).astype(np.float32)
    sf.write(os.path.join(tempfile.gettempdir(), f'r_{os.getpid()}.wav'), s, sr)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',os.path.join(tempfile.gettempdir(), f'r_{os.getpid()}.wav'),'-ac','1','-c:a','libmp3lame','-b:a','48k',path], check=True)
    done += 1
    if done % 10 == 0: print(done, flush=True)
print('done', done)
