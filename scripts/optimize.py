from pathlib import Path
from PIL import Image,ImageOps,ImageCms
import pillow_heif,sys,re,io
pillow_heif.register_heif_opener()
root=Path(__file__).resolve().parents[1]
for p in Path(sys.argv[1]).rglob('*'):
 if p.suffix.lower() not in ('.jpg','.jpeg','.heic','.png','.webp'):continue
 m=re.fullmatch(r'([a-z0-9_]+)_(main|detail\d+|alt\d+|context\d+|back)',p.stem)
 if not m: print('Skipped:',p);continue
 dest=root/'images/artworks'/m[1]/(p.stem+'.webp');dest.parent.mkdir(parents=True,exist_ok=True)
 with Image.open(p) as src:
  im=ImageOps.exif_transpose(src);icc=im.info.get('icc_profile')
  if icc: im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(icc)),ImageCms.createProfile('sRGB'),outputMode='RGB')
  else: im=im.convert('RGB')
  im.thumbnail((2000,2000),Image.Resampling.LANCZOS);im.save(dest,quality=88,method=6)
 print(dest)
