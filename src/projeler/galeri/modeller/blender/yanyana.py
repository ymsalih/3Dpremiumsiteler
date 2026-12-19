# İki görüntüyü yan yana birleştirir: python yanyana.py once.png sonra.png cikti.jpg
import sys
from PIL import Image
a, b = Image.open(sys.argv[1]).convert('RGB'), Image.open(sys.argv[2]).convert('RGB')
w, h = a.size
c = Image.new('RGB', (w * 2, h))
c.paste(a, (0, 0)); c.paste(b.resize((w, h)), (w, 0))
c.save(sys.argv[3], quality=85)
