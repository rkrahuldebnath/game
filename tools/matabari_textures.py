# Crops the label text out of each swatch and mirror-tiles it so it repeats without seams. Originals are untouched.
from PIL import Image, ImageOps
width={'grass':34,'lake_water':30,'foliage':25,'soil_ground':40}
for n in 'temple_wall red_paint roof_tile stone_tile marble road_asphalt footpath paving_block soil_ground grass lake_water foliage boundary_wall'.split():
    im=Image.open(f'assets/Matabari_Game_Assets/texture_{n}.webp').convert('RGB')
    t=im.crop((4,9 if n=='road_asphalt' else 4,width.get(n,48),36))
    w,h=t.size; out=Image.new('RGB',(w*2,h*2))
    for x,a in ((0,t),(w,ImageOps.mirror(t))): out.paste(a,(x,0)); out.paste(ImageOps.flip(a),(x,h))
    out.resize((256,256),Image.LANCZOS).save(f'assets/generated/matabari/{n}.webp',quality=90)
