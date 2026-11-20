"""
Detourage de la photo du hero — version 2.

L'alpha matting bavait (halo flou du mur autour de la silhouette).
On prend donc le masque brut de u2net_human_seg, puis on DURCIT le
canal alpha : tout ce qui est faiblement opaque (le halo) tombe a 0,
tout ce qui est franchement opaque monte a 255, et on ne garde qu'une
etroite rampe intermediaire pour l'antialiasing du contour.

AUCUNE retouche sur la personne : seuls les pixels du canal alpha
sont modifies, jamais les couleurs RVB.
"""
import sys
from PIL import Image, ImageFilter
import numpy as np
from rembg import remove, new_session

SRC, DST = sys.argv[1], sys.argv[2]
WORK_H = 1500

img = Image.open(SRC).convert("RGB")
print(f"source : {img.width}x{img.height}")

if img.height > WORK_H:
    ratio = WORK_H / img.height
    img = img.resize((round(img.width * ratio), WORK_H), Image.LANCZOS)
    print(f"travail : {img.width}x{img.height}")

session = new_session("u2net_human_seg")
out = remove(img, session=session, alpha_matting=False)   # masque brut, net

# --- durcissement du canal alpha ---------------------------------
r, g, b, a = out.split()
arr = np.asarray(a, dtype=np.float32)

LO, HI = 120.0, 190.0          # bornes de la rampe de contour
arr = (arr - LO) / (HI - LO)   # <LO -> transparent, >HI -> opaque
arr = np.clip(arr, 0.0, 1.0) * 255.0

a2 = Image.fromarray(arr.astype(np.uint8), mode="L")
# 0.6 px de flou : juste de quoi lisser l'escalier, sans halo
a2 = a2.filter(ImageFilter.GaussianBlur(0.6))

out = Image.merge("RGBA", (r, g, b, a2))

bbox = out.getbbox()
if bbox:
    out = out.crop(bbox)
    print(f"recadre : {out.width}x{out.height}")

# Controle : proportion de pixels a opacite intermediaire (le halo)
chk = np.asarray(out.split()[3], dtype=np.uint8)
flous = int(((chk > 25) & (chk < 230)).sum())
print(f"pixels de bord intermediaires : {flous} ({100*flous/chk.size:.2f} %)")

out.save(DST, "PNG", optimize=True)
print(f"ecrit : {DST}")
