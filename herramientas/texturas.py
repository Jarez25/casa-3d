# python herramientas/texturas.py: genera las texturas propias del dúplex (bloque, cemento pulido, adoquín, hojas)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / 'public' / 'tex'
R = np.random.default_rng(7)

def noise(h, w, cell, seed_amp=1.0):
    """Ruido suave que se repite sin costura"""
    gh, gw = max(1, round(h / cell)), max(1, round(w / cell))
    g = R.random((gh, gw))
    y = np.arange(h) * gh / h; x = np.arange(w) * gw / w
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = (y - y0)[:, None], (x - x0)[None, :]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a = g[y0 % gh][:, x0 % gw]; b = g[y0 % gh][:, (x0 + 1) % gw]
    c = g[(y0 + 1) % gh][:, x0 % gw]; d = g[(y0 + 1) % gh][:, (x0 + 1) % gw]
    return ((a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy - 0.5) * seed_amp

def fbm(h, w, cell, octs=5):
    return sum(noise(h, w, max(1.01, cell / 2 ** i), 0.5 ** i) for i in range(octs))

def normal(height, k):
    dx = (np.roll(height, 1, 1) - np.roll(height, -1, 1)) * k
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * k
    n = np.dstack([dx, dy, np.ones_like(height)])
    return (n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5) * 255

def save(a, name, q=82):
    Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(OUT / name, quality=q, method=6)

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- bloque visto: 3.2 x 1.6 m, piezas de 40 x 20 cm a soga ----------
H, W = 1024, 2048
px = W / 3.2
y, x = np.mgrid[0:H, 0:W] / px
row = np.floor(y / 0.2).astype(int)
u = x + 0.2 * (row % 2)
col = np.floor(u / 0.4).astype(int) % 8
dx = np.minimum(u % 0.4, 0.4 - u % 0.4); dy = np.minimum(y % 0.2, 0.2 - y % 0.2)
wob = fbm(H, W, 26, 3) * 0.0022
face = smooth(0.0035, 0.0085, np.minimum(dx, dy) + wob)
tone = R.normal(0, 1, (8, 8))[row % 8, col]; warm = R.normal(0, 1, (8, 8))[row % 8, col]
grit = R.normal(0, 1, (H, W)); grit = grit * 0.5 + np.roll(grit, 1, 0) * 0.25 + np.roll(grit, 1, 1) * 0.25
pores = smooth(0.32, 0.44, fbm(H, W, 7, 2)) * face
stain = fbm(H, W, 420, 5)
v = 158 + tone * 8 + stain * 30 + grit * 9 + fbm(H, W, 22, 3) * 16 - pores * 20
v = v * face + (146 + stain * 24 + grit * 6) * (1 - face)
v -= 20 * np.exp(-((np.minimum(dx, dy) - 0.006) / 0.003) ** 2)
save(np.dstack([v * (1.01 + warm * 0.008), v * 0.975, v * (0.925 - warm * 0.012)]), 'bloque.webp', 80)
save(normal(face * 3.2 + grit * 0.16 - pores * 0.5 + fbm(H, W, 12, 2) * 0.5, 0.9), 'bloque_nor.webp', 78)

# ---------- cemento pulido: 4 x 4 m ----------
N = 1024
a, b, c = fbm(N, N, 330, 6), fbm(N, N, 120, 5), fbm(N, N, 36, 4)
veil = smooth(-0.1, 0.35, np.abs(a + b * 0.5) * -1 + 0.16)
v = 134 + a * 40 + b * 26 + c * 10 - veil * 9 + R.normal(0, 1.6, (N, N))
save(np.dstack([v * 1.02, v * 0.97, v * 0.905]), 'cemento.webp', 82)
r = 96 + b * 90 + c * 40 + veil * 26
save(np.dstack([r * 0 + 255, r, r * 0]), 'cemento_arm.webp', 70)

# ---------- adoquín en espiga: 1.6 x 1.6 m, piezas de 20 x 10 cm ----------
N = 1024; n = 16
g = np.zeros((N, N)); tone = np.zeros((N, N)); s = N // n
for j in range(n):
    for i in range(n):
        k = (i - j) % 4
        if k == 0: w, h = 2, 1
        elif k == 3: w, h = 1, 2
        else: continue
        t = R.normal(0, 1)
        yy, xx = np.mgrid[0:h * s, 0:w * s]
        e = np.minimum(np.minimum(xx, w * s - 1 - xx), np.minimum(yy, h * s - 1 - yy))
        f = smooth(1.5, 7, e)
        iy, ix = (yy + j * s) % N, (xx + i * s) % N
        g[iy, ix] = f; tone[iy, ix] = t
grit = R.normal(0, 1, (N, N)); st = fbm(N, N, 300, 4)
v = (138 + tone * 11 + st * 26 + grit * 9 + fbm(N, N, 14, 3) * 18) * (0.38 + 0.62 * g)
save(np.dstack([v * 1.03, v * 0.965, v * 0.9]), 'adoquin.webp', 80)
save(normal(g * 4 + grit * 0.2 + fbm(N, N, 14, 3) * 0.8, 0.8), 'adoquin_nor.webp', 76)

# ---------- hojas: silueta para que el sol se cuele entre las ramas ----------
S = 1024
im = Image.new('L', (S, S), 0); d = ImageDraw.Draw(im)
for _ in range(34):
    ang = R.random() * 6.283; rad = np.sqrt(R.random()) * S * 0.36
    cx, cy = S / 2 + np.cos(ang) * rad, S / 2 + np.sin(ang) * rad
    for _ in range(30):
        px_, py_ = cx + R.normal(0, 46), cy + R.normal(0, 46)
        l, w, t = R.uniform(13, 25), R.uniform(5, 9), R.random() * 6.283
        q = np.linspace(-1, 1, 9)
        up = [(l * k, w * (1 - k * k)) for k in q]; pts = up + [(p, -v) for p, v in up[::-1]]
        d.polygon([(px_ + p * np.cos(t) - v * np.sin(t), py_ + p * np.sin(t) + v * np.cos(t)) for p, v in pts], fill=255)
im = im.resize((512, 512), Image.LANCZOS)
Image.merge('LA', (Image.new('L', im.size, 255), im)).convert('RGBA').save(OUT / 'hojas.webp', quality=70, method=6)
for p in ['bloque', 'bloque_nor', 'cemento', 'cemento_arm', 'adoquin', 'adoquin_nor', 'hojas']: print(p, (OUT / f'{p}.webp').stat().st_size // 1024, 'KB')
