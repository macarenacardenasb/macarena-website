"""Refresh site data from shared Google Sheets; --local only rescans local photos."""
from pathlib import Path
import csv,io,json,os,re,sys,urllib.request,urllib.parse
root=Path(__file__).resolve().parents[1]
def yes(v): return str(v).lower() in ('yes','si','sí','true','1')
def read_data(): return json.loads((root/'data.js').read_text().removeprefix('const DATA = ').strip().removesuffix(';'))
def rows(sheet,required):
 sid=(os.environ.get('GOOGLE_SHEET_ID') or '1xWZ3C-DA7id3aG4xjU2mfks10QyrmZgv4pT5yx2mZ6c').strip()
 if not re.fullmatch(r'[A-Za-z0-9_-]+',sid): raise ValueError('Invalid sheet ID')
 url='https://docs.google.com/spreadsheets/d/'+sid+'/gviz/tq?'+urllib.parse.urlencode({'tqx':'out:csv','sheet':sheet,'headers':'1'})
 if sheet=='CV': url='https://docs.google.com/spreadsheets/d/'+sid+'/export?format=csv&gid=1107887436'
 with urllib.request.urlopen(url,timeout=45) as res: raw=res.read().decode('utf-8-sig')
 reader=csv.DictReader(io.StringIO(raw))
 if not set(required).issubset(reader.fieldnames or []): raise ValueError('Invalid or missing tab/headers: '+sheet+'; see SHEETS_SETUP.txt')
 result=[]
 for row in reader:
  if not row.get(reader.fieldnames[0]): continue
  row={k:(v.strip() if v and v.strip() else None) for k,v in row.items() if k is not None}
  for k in ('height_cm','width_cm','depth_cm','price_pen','display_order','hero_order'):
   if row.get(k) is not None: row[k]=float(row[k].replace(',',''))
  result.append(row)
 return result
def photos(category,i):
 if not re.fullmatch(r'[a-z0-9_]+',i): raise ValueError('Invalid ID: '+i)
 folder=root/'images'/category/i
 files={}
 pattern=re.compile(re.escape(i)+r'_(main|detail\d+|alt\d+|context\d+|back)')
 priority={'.webp':0,'.jpg':1,'.jpeg':2,'.png':3}
 for p in folder.glob('*'):
  m=pattern.fullmatch(p.stem)
  if m and p.suffix.lower() in priority:
   s=m[1]
   if s not in files or priority[p.suffix.lower()]<priority[files[s].suffix.lower()]: files[s]=p
 def order(s):
  return (next(j for j,k in enumerate(['main','detail','alt','context','back']) if s.startswith(k)),int(re.search(r'\d+',s)[0]) if re.search(r'\d+',s) else 0)
 return [files[s].relative_to(root).as_posix() for s in sorted(files,key=order)]
def about_photos():
 folder=root/'images/about'
 allfiles=sorted(folder.glob('*'))
 def matches(pattern):
  paths={}
  for p in allfiles:
   if re.fullmatch(pattern,p.stem) and p.suffix.lower() in ('.webp','.jpg','.jpeg','.png'):
    if p.stem not in paths or p.suffix.lower()=='.webp':paths[p.stem]=p
  return [p.relative_to(root).as_posix() for p in paths.values()]
 return {'portrait':matches('macarena_portrait'),'process':matches('macarena_process[0-9]+')}
def refresh(d):
 for a in d['artworks']:
  i=a['id']
  if a['status'] not in ('available','sold','unavailable') or a['collection'] not in ('current','archive'):raise ValueError('Invalid artwork status or collection: '+i)
  a['images']=photos('artworks',i)
  if not a['images'] or Path(a['images'][0]).stem!=i+'_main':raise ValueError('Missing main photo: '+i)
  pos=(a.get('hero_position') or '').lower()
  if pos and pos not in ('left','center','right'): raise ValueError('Invalid hero_position: '+i)
  a['hero_position']=pos
  a['hero_image_index']=0
  if pos:
   requested=(a.get('hero_image') or 'main').lower()
   found=next((j for j,p in enumerate(a['images']) if Path(p).stem==i+'_'+requested),None)
   if found is None: print('Warning: missing hero image '+i+'_'+requested+'; using main')
   else:a['hero_image_index']=found
  if a['status']!='available':a.pop('price_pen',None)
 for category in ('projects','exhibitions'):
  for a in d[category]:
   a['images']=photos(category,a['id'])
 d['about_images']=about_photos()
 for category in ('artworks','projects','exhibitions'):
  if len({a['id'] for a in d[category]})!=len(d[category]):raise ValueError('Duplicate ID in '+category)
  for a in d[category]:
   for field in ('source','review_note'):a.pop(field,None)
 return d
if __name__=='__main__':
 if '--local' in sys.argv:d=read_data()
 else:
  d=dict(artworks=[a for a in rows('Artworks',['id','published','status','collection','display_order','hero_position','hero_order','hero_image']) if yes(a['published'])],
    projects=[a for a in rows('Projects',['id','title','published']) if yes(a['published'])],
    exhibitions=[a for a in rows('Exhibitions',['id','title','year','featured','published']) if yes(a['published'])],
    artist={a['field']:a for a in rows('Artist',['field','es','en'])},settings={a['key']:a['value'] for a in rows('Settings',['key','value'])},cv=rows('CV',['year','es','en']),preview=False)
  d['artworks'].sort(key=lambda a:a.get('display_order') if a.get('display_order') is not None else 99999)
  d['projects'].sort(key=lambda a:a.get('display_order') if a.get('display_order') is not None else float('inf'))
  d['exhibitions'].sort(key=lambda a:str(a.get('year') or ''),reverse=True)
 refresh(d)
 (root/'data.js').write_text('const DATA = '+json.dumps(d,ensure_ascii=False)+';\n',encoding='utf-8')
 print('Built',len(d['artworks']),'artworks,',len(d['projects']),'projects,',len(d['exhibitions']),'exhibitions')
