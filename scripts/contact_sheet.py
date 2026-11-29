from pathlib import Path
from PIL import Image, ImageDraw
root = Path(__file__).resolve().parents[1]
sheet = Image.new('RGB', (5 * 160, 4 * 160), 'white')
draw = ImageDraw.Draw(sheet)
for i in range(1, 21):
    x, y = ((i-1) % 5)*160, ((i-1)//5)*160
    with Image.open(root / f'.cache/coil/coil-20-proc/obj{i}__0.png') as im:
        sheet.paste(im.convert('RGB'), (x, y+20))
    draw.text((x+5,y+3), f'Object {i}', fill='black')
sheet.save(root / '.cache/coil-contact.png')
