import json,subprocess,os,re,time,sys,io
import pymupdf
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
pages=json.load(open('paginas.json'))
KEEP=re.compile(r'alzheimer|parkinson|epilepsia|esclerose-multipla|distonia|espasticidade|miastenia|esclerose-lateral|dor-cronica|atrofia-muscular',re.I)
meta=[]
for url,titulo in pages:
    base=re.sub(r'/view$','',url)
    slug=base.rstrip('/').split('/')[-1]
    out=f"txt/{slug}.txt"
    rec={'titulo':titulo,'pagina':url,'arquivo':base,'slug':slug}
    if os.path.exists(out) and os.path.getsize(out)>0:
        rec['status']='ok-cache'; meta.append(rec); continue
    tmp=f"tmp_{os.getpid()}.pdf"
    r=subprocess.run(["curl","-s","-L","--max-time","120","-A",UA,"-o",tmp,"-w","%{http_code} %{content_type}",base],capture_output=True,text=True)
    rec['http']=r.stdout
    try:
        head=open(tmp,'rb').read(5)
    except Exception: head=b''
    if head!=b'%PDF-':
        rec['status']='nao-pdf'; meta.append(rec); print('NAO-PDF',slug,r.stdout,file=sys.stderr); time.sleep(1); continue
    try:
        rd=pymupdf.open(tmp)
        parts=["\n<<<PAGINA %d>>>\n" % (i+1) + pg.get_text() for i,pg in enumerate(rd)]
        n=len(rd); rd.close()
        open(out,'w').write(''.join(parts))
        rec['status']='ok'; rec['paginas']=n
    except Exception as e:
        rec['status']=f'erro {e}'
    if KEEP.search(slug): os.replace(tmp,f"pdf_neuro/{slug}.pdf")
    elif os.path.exists(tmp): os.remove(tmp)
    meta.append(rec); print('OK',slug,rec.get('paginas'),file=sys.stderr)
    json.dump(meta,open('meta_download.json','w'),ensure_ascii=False,indent=0)
    time.sleep(0.5)
json.dump(meta,open('meta_download.json','w'),ensure_ascii=False,indent=0)
print('FIM',len(meta))
