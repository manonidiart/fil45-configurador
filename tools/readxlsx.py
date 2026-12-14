import sys,re,zipfile,xml.etree.ElementTree as ET
z=zipfile.ZipFile(sys.argv[1]); ns={'m':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
ss=[]
if 'xl/sharedStrings.xml' in z.namelist():
    for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si',ns):
        ss.append(''.join(t.text or '' for t in si.iter('{%s}t'%ns['m'])))
wb=ET.fromstring(z.read('xl/workbook.xml'))
rels=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
rmap={r.get('Id'):r.get('Target') for r in rels}
for s in wb.find('m:sheets',ns):
    rid=s.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
    path='xl/'+rmap[rid].lstrip('/').replace('xl/','')
    print('=== SHEET',s.get('name'),path)
    sh=ET.fromstring(z.read(path))
    mc=sh.find('m:mergeCells',ns)
    if mc is not None: print('merges:',[m.get('ref') for m in mc])
    for row in sh.iter('{%s}row'%ns['m']):
        cells=[]
        for c in row.findall('m:c',ns):
            v=c.find('m:v',ns); t=c.get('t'); val=None
            if v is not None:
                val=ss[int(v.text)] if t=='s' else v.text
            else:
                is_=c.find('m:is',ns)
                if is_ is not None: val=''.join(x.text or '' for x in is_.iter('{%s}t'%ns['m']))
            if val not in (None,''): cells.append(f"{c.get('r')}={val}")
        if cells: print(' | '.join(cells))
