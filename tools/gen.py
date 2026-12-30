import asyncio, os, re, ssl, json, subprocess
import edge_tts, edge_tts.communicate as c
CA=os.environ.get('SSL_CERT_FILE') or ('/root/.ccr/ca-bundle.crt' if os.path.exists('/root/.ccr/ca-bundle.crt') else None)
if CA: c._SSL_CTX = ssl.create_default_context(cafile=CA)
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PB=os.path.join(ROOT,'playbook')
SRC=os.environ.get('SRC',PB+'/index.html');ADIR=os.environ.get('ADIR',PB+'/a');DURF=os.environ.get('DURF',PB+'/dur.json')
html=open(SRC).read()
block=html[html.index('const NARR=['):html.index('];',html.index('const NARR=['))]
narr=re.findall(r'^"(.*)",?$',block,re.M)
assert len(narr)==26,len(narr)
def sents(t): return [x.strip() for x in re.findall(r'[^.!?]+[.!?]+',t)] or [t]
def spoken(t):
    r=[(r'\bEasyRide\b','Easy Ride'),(r'\bRFID\b','R F I D'),(r'\bIDs?\b','ay-di'),(r'\bGC\b','ji-si'),(r"\bG\b",'Ji'),(r"\bAutosweep\b","Auto Sweep"),(r"\bEasytrip\b","Easy Trip"),(r"n'yo",'nyo'),(r"'yan",'yan'),(r'N/A','en-ey')]
    for a,b in r: t=re.sub(a,b,t)
    return t
os.makedirs(ADIR,exist_ok=True)
VOICE=os.environ.get('VOICE','fil-PH-AngeloNeural')
dur=[]
async def one(i,k,t):
    out=f'{ADIR}/{i}_{k}.mp3'
    if os.path.exists(out) and not os.environ.get("FORCE"):
        d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",out]).decode().strip()); return round(d,2)
    for attempt in range(3):
        try:
            await edge_tts.Communicate(spoken(t),VOICE,rate=os.environ.get('RATE','+20%'),proxy=os.environ.get('HTTPS_PROXY')).save(out); break
        except Exception as e:
            if attempt==2: raise
            await asyncio.sleep(2)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',out]).decode().strip())
    return round(d,2)
async def main():
    for i,t in enumerate(narr):
        ss=sents(t)
        dur.append(list(await asyncio.gather(*[one(i,k,s) for k,s in enumerate(ss)])))
        print(i,len(ss),dur[-1],flush=True)
    json.dump(dur,open(DURF,'w'))
asyncio.run(main())
