"""Genera los íconos PNG de la PWA a partir del logo de Ova.

Uso: python scripts/generate-icons.py   (requiere Pillow)
El logo es el de src/components/Logo.tsx: cuadrado morado con un aro blanco.
"""
from pathlib import Path

from PIL import Image, ImageDraw

PURPLE = (0x75, 0x62, 0xD4, 255)
WHITE = (255, 255, 255, 255)
SCALE = 4  # dibujar más grande y reducir = bordes suaves
OUT = Path(__file__).resolve().parent.parent / "public"


def draw_mark(draw: ImageDraw.ImageDraw, cx: float, cy: float, unit: float) -> None:
    """Aro y punto. `unit` = tamaño del cuadrado de 72 del SVG original."""
    k = unit / 72
    r_outer, stroke, r_dot = 18 * k, 7 * k, 7 * k
    draw.ellipse(
        (cx - r_outer - stroke / 2, cy - r_outer - stroke / 2, cx + r_outer + stroke / 2, cy + r_outer + stroke / 2),
        fill=WHITE,
    )
    r_in = r_outer - stroke / 2
    draw.ellipse((cx - r_in, cy - r_in, cx + r_in, cy + r_in), fill=PURPLE)
    draw.ellipse((cx - r_dot, cy - r_dot, cx + r_dot, cy + r_dot), fill=WHITE)


def icon(size: int, *, maskable: bool = False, rounded: bool = True) -> Image.Image:
    big = size * SCALE
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    if maskable or not rounded:
        # Fondo completo: el sistema aplica su propia forma.
        draw.rectangle((0, 0, big, big), fill=PURPLE)
    else:
        draw.rounded_rectangle((0, 0, big - 1, big - 1), radius=big * 16 / 72, fill=PURPLE)
    # En maskable el logo cabe en la zona segura (círculo del 80 %).
    unit = big * (0.8 if maskable else 1.0)
    draw_mark(draw, big / 2, big / 2, unit)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    icon(192).save(OUT / "icon-192.png")
    icon(512).save(OUT / "icon-512.png")
    icon(512, maskable=True).save(OUT / "icon-maskable-512.png")
    # iOS redondea solo y no admite transparencia: fondo completo.
    icon(180, rounded=False).convert("RGB").save(OUT / "apple-touch-icon.png")
    print("Íconos generados en", OUT)


if __name__ == "__main__":
    main()
