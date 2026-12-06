"""공유용 그림을 만든다: public/og.png (링크 미리보기 1200x630), public/apple-touch-icon.png (180x180).
표시(로고)는 public/favicon.svg 와 같은 그림(윙크하는 키캡)이다. 다시 만들 때: python scripts/make-share-images.py
Pillow 와 윈도우 글꼴(맑은 고딕)이 있어야 한다.
"""
from PIL import Image, ImageDraw, ImageFont

BG, INK, INK2, RED = '#fbf5e6', '#2b2118', '#5f5244', '#a85200'  # 화면과 같은 크림·갈색·주황
BASE, EDGE, TOP, PLAY, FACE, CHEEK = '#e6d08e', '#b9994f', '#fdf4cf', '#f08a24', '#7a4a21', '#f6b39d'
BOLD, REGULAR = 'C:/Windows/Fonts/malgunbd.ttf', 'C:/Windows/Fonts/malgun.ttf'


def mark(size: int) -> Image.Image:
    """키캡 로고(28칸 기준 그림). 네 배로 그린 뒤 줄여서 가장자리를 매끄럽게 한다"""
    big = size * 4
    u = big / 28
    im = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    p = lambda *xy: [v * u for v in xy]
    d.rounded_rectangle(p(1.5, 2.5, 26.5, 26.5), radius=6.5 * u, fill=BASE, outline=EDGE, width=round(u))
    d.rounded_rectangle(p(4.5, 4, 23.5, 21.5), radius=4.5 * u, fill=TOP)
    # 왼쪽 눈: 재생 세모
    d.polygon(p(7.9, 7.6, 13.6, 11, 7.9, 14.4), fill=PLAY)
    # 오른쪽 눈: 윙크
    w = round(1.5 * u)
    d.line(p(19.8, 8.6, 16.4, 11, 19.8, 13.4), fill=FACE, width=w, joint='curve')
    for x, y in ((19.8, 8.6), (16.4, 11), (19.8, 13.4)):
        d.ellipse(p(x - 0.75, y - 0.75, x + 0.75, y + 0.75), fill=FACE)
    # 입: 웃는 곡선
    d.arc(p(11, 12.2, 17, 17.6), start=20, end=160, fill=FACE, width=w)
    # 볼
    d.ellipse(p(5.9, 15.1, 9.3, 17.3), fill=CHEEK)
    d.ellipse(p(18.7, 15.1, 22.1, 17.3), fill=CHEEK)
    return im.resize((size, size), Image.LANCZOS)


def og() -> None:
    im = Image.new('RGB', (1200, 630), BG)
    d = ImageDraw.Draw(im)
    logo = mark(84)
    im.paste(logo, (80, 70), logo)
    d.text((184, 80), '자막핑', font=ImageFont.truetype(BOLD, 56), fill=INK)
    big = ImageFont.truetype(BOLD, 84)
    d.text((80, 212), '유튜브 한 줄 듣고,', font=big, fill=INK)
    d.text((80, 318), '한 줄 따라 치기', font=big, fill=RED)
    small = ImageFont.truetype(REGULAR, 34)
    d.text((80, 462), '좋아하는 영상의 자막을 따라 치며 외국어를 배워요.', font=small, fill=INK2)
    d.text((80, 514), '무료 · 로그인 없음 · 영어·일본어·중국어·스페인어 등 40여 개 언어', font=small, fill=INK2)
    im.save('public/og.png', optimize=True)


def touch_icon() -> None:
    im = Image.new('RGB', (180, 180), BG)
    logo = mark(148)
    im.paste(logo, (16, 16), logo)
    im.save('public/apple-touch-icon.png', optimize=True)


og()
touch_icon()
print('ok')
