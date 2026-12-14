import json,re,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from catalog_specs import lookup
from catalog_codes import codes as catalog_codes
SP=sys.argv[1]; web_codes=json.load(open(SP+'/codes.json'))
# Referencias: las de las TABLAS DE CONFIGURACIÓN del catálogo + accesorios de la web
cat_codes=catalog_codes()
codes=cat_codes+[c for c in web_codes if not c.startswith(('F41SF','F41RE','F42SF','F42RE'))]
not_web=[c for c in cat_codes if c not in set(web_codes)]
web_only=[c for c in web_codes if c.startswith(('F41SF','F41RE','F42SF','F42RE')) and c not in set(cat_codes)]
print('catalogo',len(cat_codes),'sin ficheros en web',len(not_web),'solo web (descartadas)',len(web_only))
arr=json.load(open(SP+'/specs_raw.json'))
raw={c:dict(name=a[0],lm=a[1],w=a[2],ang=a[3],ip=a[4],ik=a[5]) for c,a in arr.items()}
OKIP={'IP20','IP43','IP44','IP54','IP65'}
for c,o in raw.items():
    if o['ip'] and o['ip'] not in OKIP: o['ip']='IP20' if re.search(r'MOI[OP]',c) else None
    if o['ang'] in ('-',''): o['ang']=None
RE=re.compile(r'^(F4[12])(SF|RE)(084|112|140|168|196|224|CR|CC3|CC5)(MO|HO)(OP|PR|TE|TA|IO|IP)(8|9)?(30|35|40|TW|WB3|WB4|WBT)(N|D)(B|W|G)$')
LMM={"084":840,"112":1120,"140":1400,"168":1680,"196":1960,"224":2240}
num=lambda s: None if s in (None,"","-") else float(s.replace('.','').replace(',','.')) if re.match(r'^\d{1,3}(\.\d{3})+(,\d+)?$',s) else float(s.replace(',','.'))
specs={}
for c,o in raw.items():
    if not o or not o.get('lm') or not RE.match(c): continue
    w=c[:-1]+'W' if RE.match(c) or c.startswith('F41') else c
    specs[w]={k:v for k,v in dict(name=o.get('name'),lm=num(o['lm']),w=num(o.get('w')),ang=o.get('ang'),ip=o.get('ip'),ik=o.get('ik')).items() if v not in (None,'')}
# valores del catálogo FIL45 (prioridad sobre la web)
ncat=0
for c in codes:
    m=RE.match(c)
    if not m: continue
    f=dict(pre=m[1],inst=m[2],len=m[3],flux=m[4],opt=m[5],irc=m[6] or '',k=m[7])
    r=lookup(f)
    if not r: continue
    wc=c[:-1]+'W'; d=specs.setdefault(wc,{})
    d['w']=float(r[0]); d['lm']=float(r[1]); d['src']='cat'; ncat+=1
print('catalogo',ncat)
# estimación para variantes sin ficha descargada (lineal con la longitud)
parsed={c:RE.match(c) for c in codes}
def feats(m): return dict(pre=m[1],inst=m[2],len=m[3],flux=m[4],opt=m[5],irc=m[6] or '',k=m[7],eq=m[8])
known=[(feats(RE.match(c)),s) for c,s in specs.items() if RE.match(c)]
def per_mm(f):
    L=f['len']
    for drop in [[],['eq'],['eq','inst'],['eq','inst','k'],['eq','inst','k','irc']]:
        cand=[(g,s) for g,s in known if all(g[x]==f[x] for x in ['pre','flux','opt','irc','k','eq','inst'] if x not in drop)
              and ((g['len'] in LMM)==(L in LMM)) and (L in LMM or g['len']==L)]
        if cand:
            if L in LMM:
                lm=sum(s['lm']/LMM[g['len']] for g,s in cand)/len(cand); w=sum((s.get('w') or 0)/LMM[g['len']] for g,s in cand)/len(cand)
                return lm*LMM[L], w*LMM[L], cand[0][1]
            return sum(s['lm'] for g,s in cand)/len(cand), sum(s.get('w') or 0 for g,s in cand)/len(cand), cand[0][1]
    return None
est=0
for c in codes:
    m=parsed[c]
    if not m: continue
    wc=c[:-1]+'W'
    if wc in specs: continue
    r=per_mm(feats(m))
    if r:
        lm,w,ref=r; specs[wc]=dict(lm=round(lm),w=round(w,1),ang=ref.get('ang'),ip=ref.get('ip'),ik=ref.get('ik'),est=True); est+=1
cad={
 "F41SF084MOIP":["CAD/F41084IO.dwg"],"F41SF112MOIP":["CAD/F41112IO.dwg"],"F41SF140MOIP":["CAD/F41140IO.dwg"],"F41SF168MOIP":["CAD/F41168IO.dwg"],
 "F41SF084MOIO":["CAD/F41RE084TE.dwg"],"F41SF112MOIO":["CAD/F41RE112TE.dwg"],"F41SF140MOIO":["CAD/F41RE140TE.dwg"],"F41SF168MOIO":["CAD/F41RE168TE.dwg"],"F41SF224MOIO":["CAD/F41RE224TE.dwg"],
 "F41RECRMOPR":["CAD/F41084IP.dwg"],"F41SFCRMOPR":["CAD/F41140IP.dwg"],
 "F41SF112MOOPTW":["CAD/F41RE084OP.dwg","CAD/F41RE112OP.dwg","CAD/F41SFCRPR.dwg"],"F41SF168MOOPTW":["CAD/F41RE084OP.dwg","CAD/F41RE112OP.dwg","CAD/F41SFCRPR.dwg"],
 "F41SF224MOOPTW":["CAD/F41RE112OP.dwg","CAD/F41RECRPR.dwg"],
 "F41RE112MOOPTW":["CAD/F41RE084OP.dwg","CAD/F41RE112OP.dwg","CAD/F41RECROP.dwg"],"F41RE168MOOPTW":["CAD/F41RE084OP.dwg","CAD/F41RE112OP.dwg","CAD/F41RECROP.dwg"],
 "F41RE224MOOPTW":["CAD/F41RE084OP.dwg","CAD/F41RE112OP.dwg","CAD/F41SFCRPR.dwg"]}
for L in ["084","112","140","168"]:
    for i in ["SF","RE"]: cad[f"F41{i}{L}MOPR"]=[f"CAD/F41RE{L}OP.dwg"]
for L in LMM:
    cad[f"F41SF{L}HOOP"]=["CAD/F41SFCRPR.dwg"]; cad[f"F41RE{L}HOOP"]=[f"CAD/F41SF{L}OP.dwg"]
acc={"F42JO":"FIL45 UNIÓN INTERMEDIA SU/RE","F42SUECW":"FIL45 TAPA FINAL SUP. WH.","F42SUECB":"FIL45 TAPA FINAL SUP. BK.","F42SUECG":"FIL45 TAPA FINAL SUP. GR.",
 "F4SFCCECW":"FIL45 TAPA FINAL CURVA WH.",
 "F4SUCCWIDE1000G":"CABLE SUSPENSIÓN REGULACIÓN RÁPIDA 1 m","F4SUCCWIDE4000G":"CABLE SUSPENSIÓN REGULACIÓN RÁPIDA 4 m","F4SUWIDE1000G":"CABLE SUSPENSIÓN 1 m"}
for f,n in {"B":"BK.","W":"WH.","G":"GR."}.items():
    acc["F41EMG3HDW"+f]="FIL45 KIT EMERGENCIA 3H "+n; acc["F41LIGHTSND"+f]="FIL45 SENSOR DE LUZ NATURAL "+n; acc["F41PUSHDIMMCN"+f]="FIL45 TAPA FINAL PUSH DIM "+n
for c,s in list(specs.items()):
    pass
for c,o in raw.items():
    if not RE.match(c) and o.get('name'): acc[c]=o['name']
acc.update({
 "F4REECB":"FIL45 TAPA FINAL EMPOTRADO BK.","F4REECW":"FIL45 TAPA FINAL EMPOTRADO WH.","F4REECG":"FIL45 TAPA FINAL EMPOTRADO GR.",
 "F4SFCCECB":"FIL45 CURVE TAPA FINAL BK.","F4SFCCECG":"FIL45 CURVE TAPA FINAL GR.",
 "F42SUWIDE1500G":"FIL45 CABLE DE ACERO REGULABLE 1500 mm","F42SUWIDE3000G":"FIL45 CABLE DE ACERO REGULABLE 3000 mm",
 "F42SUCCWIDE1500G":"FIL45 CURVE CABLE DE ACERO 1500 mm","F42SUCCWIDE3000G":"FIL45 CURVE CABLE DE ACERO 3000 mm",
 "F4FX15G":"FIL45 UNIÓN SOPORTE CORTO TECHO (2 UNID.)","F4FX50W":"FIL45 SOPORTE PARED (2 UNID.) WH.","F4FX50B":"FIL45 SOPORTE PARED (2 UNID.) BK.","F4FX50G":"FIL45 SOPORTE PARED (2 UNID.) GR."})
for h in ("1500","3000"):
    for e,et in (("N","ON/OFF"),("D","DALI")):
        for f,ft in (("B","BK."),("W","WH.")):
            acc[f"F42SUCAEMF{h}{e}{f}"]=f"FIL45 CONEXIÓN ELECTROMECÁNICA {h} mm {et} {ft}"
acc["F42JO"]="FIL45 FIJACIONES UNIÓN SU/RE (2 UNID.)"
# completar apertura/IP/IK a partir de una variante hermana (misma óptica e instalación)
for c,d in specs.items():
    m=RE.match(c)
    if not m or ('ip' in d and 'ik' in d): continue
    for c2,d2 in specs.items():
        m2=RE.match(c2)
        if m2 and m2[1]==m[1] and m2[5]==m[5] and m2[2]==m[2] and d2.get('ip'):
            for k in ('ang','ip','ik'):
                if d2.get(k) and not d.get(k): d[k]=d2[k]
            break
special=json.load(open(SP+'/special.json'))
out=dict(source="Catálogo FIL45 2026 (tablas de configuración) + lamp.es (fichas y descargas)",codes=codes,notWeb=not_web,specs=specs,cad=cad,accessories=acc,special=special)
open(sys.argv[2],'w').write("/* Datos Fil 45 extraídos de lamp.es. specs[].est = valor estimado por longitud (sin ficha leída). */\nwindow.FIL45_DATA = "+json.dumps(out,ensure_ascii=False,separators=(',',':'))+";\n")
print("specs",len(specs),"estimated",est)
