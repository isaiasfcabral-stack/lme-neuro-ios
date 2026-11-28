import re,html,json,subprocess,sys
BASE="https://www.gov.br/saude/pt-br/assuntos/pcdt/"
def get(url):
    for _ in range(3):
        r=subprocess.run(["curl","-s","-L","--max-time","60","-A","Mozilla/5.0",url],capture_output=True)
        if r.stdout: return r.stdout.decode('utf-8','ignore')
    return ""
pages={}
for l in "abcdefghilmnoprstuv":
    start=0
    while True:
        url=f"{BASE}{l}" + (f"?b_start:int={start}" if start else "")
        t=get(url); new=0
        for href,txt in re.findall(r'<a[^>]+href="(https://www\.gov\.br/saude/pt-br/assuntos/pcdt/'+l+r'/[^"#?]+)"[^>]*>(.*?)</a>',t,re.S):
            txt=re.sub('<[^>]+>','',html.unescape(txt)).strip()
            href=href.rstrip('/')
            if txt in ('GOV.BR','') or href.endswith('/'+l): continue
            if href not in pages: pages[href]=txt; new+=1
        nxt=re.findall(r'b_start:int=(\d+)',t)
        nxts=[int(n) for n in nxt if int(n)>start]
        print(l,start,new,file=sys.stderr)
        if not nxts or new==0: break
        start=min(nxts)
json.dump(sorted(pages.items()),open('paginas.json','w'),ensure_ascii=False,indent=0)
print(len(pages))
