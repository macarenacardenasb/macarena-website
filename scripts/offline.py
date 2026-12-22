"""Optional standalone HTML for offline design review; do not upload to production."""
from pathlib import Path
import re,mimetypes,base64,json
root=Path(__file__).resolve().parents[1]
def uri(p):return 'data:'+ (mimetypes.guess_type(p.name)[0] or 'application/octet-stream')+';base64,'+base64.b64encode(p.read_bytes()).decode()
html=(root/'index.html').read_text()
css=(root/'styles.css').read_text()
css=re.sub(r'url\("([^"]+)"\)',lambda m:'url("'+uri(root/m[1])+'")',css)
html=html.replace('<link rel="stylesheet" href="styles.css">','<style>'+css+'</style>')
data=(root/'data.js').read_text()
d=json.loads(data.removeprefix('const DATA = ').strip().removesuffix(';'))
for group in ('artworks','projects','exhibitions'):
 for a in d[group]:a['images']=[uri(root/p) for p in a['images']]
for key,paths in d['about_images'].items():d['about_images'][key]=[uri(root/p) for p in paths]
scripts={'data.js':'const DATA = '+json.dumps(d,ensure_ascii=False)+';','local-selection.js':(root/'local-selection.js').read_text(),'script.js':(root/'script.js').read_text(),'hero.js':(root/'hero.js').read_text()}
for name,s in scripts.items():html=html.replace('<script src="'+name+'"></script>','<script>'+s.replace('</script','<\\/script')+'</script>')
(root/'Preview-offline.html').write_text(html,encoding='utf-8')
print('Standalone preview generated')
