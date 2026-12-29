# TF repro: a CMR blank (printed boxes, the blank's red serial number) filled in by hand, photographed: written with
# jittered, rotated letters in blue ink (no handwriting font on the stand), rotated 1.6 degrees, blurred, JPEG 68.
# Run: python3 cmr-hand.py <out.jpg>
import random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
random.seed(7)
W, H = 1700, 2300; im = Image.new("RGB", (W, H), (250, 248, 240)); d = ImageDraw.Draw(im)
F = "/usr/share/fonts/truetype/dejavu/"
f = ImageFont.truetype(F + "DejaVuSans.ttf", 18); fb = ImageFont.truetype(F + "DejaVuSans-Bold.ttf", 34)
d.text((60, 40), "CMR  МЕЖДУНАРОДНАЯ ТОВАРНО-ТРАНСПОРТНАЯ НАКЛАДНАЯ / INTERNATIONAL CONSIGNMENT NOTE", font=f, fill=(30, 60, 140))
boxes = [(1, "Отправитель / Sender", 60, 100, 840, 330), (2, "Получатель / Consignee", 60, 330, 840, 560), (3, "Место разгрузки / Place of delivery", 60, 560, 840, 700),
 (4, "Место и дата погрузки / Place and date", 60, 700, 840, 840), (5, "Прилагаемые документы / Documents attached", 60, 840, 840, 980), (16, "Перевозчик / Carrier", 840, 100, 1640, 330),
 (17, "Последующие перевозчики", 840, 330, 1640, 560), (18, "Оговорки перевозчика", 840, 560, 1640, 840), (6, "Знаки / Marks", 60, 980, 400, 1400), (7, "Мест / Packages", 400, 980, 640, 1400),
 (8, "Упаковка", 640, 980, 880, 1400), (9, "Груз / Goods", 880, 980, 1260, 1400), (10, "Стат. №", 1260, 980, 1420, 1400), (11, "Брутто, кг", 1420, 980, 1640, 1400),
 (13, "Указания отправителя", 60, 1400, 840, 1650), (22, "Подпись отправителя", 60, 1900, 600, 2200), (23, "Подпись перевозчика", 600, 1900, 1120, 2200), (24, "Груз получен", 1120, 1900, 1640, 2200)]
for n, l, x0, y0, x1, y1 in boxes:
    d.rectangle([x0, y0, x1, y1], outline=(30, 60, 140), width=2); d.text((x0 + 8, y0 + 6), f"{n}  {l}", font=f, fill=(30, 60, 140))
d.text((1100, 40), "№ 0845521", font=fb, fill=(200, 0, 0))
hw = [F + "DejaVuSansMono-Oblique.ttf", F + "DejaVuSerif.ttf"]
def write(x, y, s):
    for ch in s:
        ft = ImageFont.truetype(random.choice(hw), random.randint(30, 38))
        g = Image.new("RGBA", (60, 70), (0, 0, 0, 0)); ImageDraw.Draw(g).text((8, 8), ch, font=ft, fill=(20, 40, random.randint(120, 170), 255))
        g = g.rotate(random.uniform(-9, 9), resample=Image.BICUBIC); im.paste(g, (int(x) - 8, y - 8 + random.randint(-4, 4)), g)
        x += ft.getlength(ch) + random.randint(-2, 2)
for x, y, s in [(80, 150, "Toros Gida San. A.S."), (80, 195, "Mersin, Turkiye"), (80, 380, "OOO Gorizont Trade"), (80, 425, "Moskva, Novinsky b-r 8"), (80, 610, "Moskva, Rossiya"),
                (80, 750, "Mersin 28.10.2026"), (80, 890, "Invoice TGS2026000004512, CoO"), (860, 150, "Toros Lojistik Ltd."), (860, 195, "34 ABC 123 / 34 XY 456"),
                (80, 1080, "GT/MOW"), (420, 1080, "7200"), (660, 1080, "koli"), (900, 1080, "biscuits"), (1280, 1080, "1905"), (1440, 1080, "21480"), (120, 2050, "Demir"), (640, 2050, "A. Yilmaz")]:
    write(x, y, s)
im = im.rotate(-1.6, expand=True, fillcolor=(190, 185, 175)); im = ImageEnhance.Brightness(im).enhance(0.9).filter(ImageFilter.GaussianBlur(0.9))
im.save(sys.argv[1], quality=68)
