#!/usr/bin/env python3
"""Build the product detail pages (p/<slug>.html) for the ALZOZ store.

Source of truth for wording: the live catalogue on index.html. Nothing here
invents a price, a measurement, an address or an opening hour: unknown facts
are deferred to WhatsApp, exactly like the rest of the site.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "p"

WA = "201559110289"
SITE = "https://alzoz-store.github.io"
CONFIRM = ("لتأكيد الطلب: ابعتولي التصميم النهائي والإجمالي شامل الشحن لو فيه، "
           "وطريقة الاستلام ومدة التنفيذ. بعد موافقتي ابعتولي رقم مرجعي للطلب أقدر أتابع بيه.")

SIZE_GARMENT = "من صغير لكبير، والمقاس اللي محتاجه بيتأكد على واتساب."
SIZE_PLAIN = "المقاس أو السعة بيتأكد على واتساب حسب المنتج."
COLOUR_PLAIN = "الألوان المتاحة بتتأكد على واتساب قبل الطلب."
COLOUR_GARMENT = "أبيض، أزرق، أسود، رمادي، أحمر غامق، زيتوني."
COST = "بيتحدد على واتساب قبل تأكيد الطلب، حسب المقاس والكمية."
TIME = "خلال يومين من تأكيد الطلب، أو يوم واحد لو هتستلم من الورشة."
DELIVERY = ("توصيل للقاهرة والجيزة والقليوبية، أو استلام من الورشة. "
            "تكلفة التوصيل حسب المنطقة، والعنوان وميعاد الاستلام بيتأكدوا على واتساب.")

GARMENT_COLOURS = ["أبيض", "أزرق", "أسود", "رمادي", "أحمر غامق", "زيتوني"]

PREVIEW = {
    "mug-engrave": dict(src="p-prev-digital.webp", ink="#f2eee2",
                        quad=[[26.67, 23.08], [73.33, 23.08], [73.33, 71], [26.67, 71]]),
    "mug-steel": dict(src="p-prev-thermos.webp", ink="#1b1b1b",
                      quad=[[18.75, 27.38], [51.56, 27.38], [51.56, 77], [18.75, 77]]),
    "tee-print": dict(src="p-prev-tee.webp", ink="#1b1b1b",
                      quad=[[31.58, 20.21], [68.42, 20.21], [68.42, 40.43], [31.58, 40.43]]),
    "tee-group": dict(src="p-prev-tee.webp", ink="#1b1b1b",
                      quad=[[31.58, 20.21], [68.42, 20.21], [68.42, 40.43], [31.58, 40.43]]),
    "hoodie-print": dict(src="p-prev-hoodie.webp", ink="#1b1b1b",
                         quad=[[36, 36], [64, 36], [64, 48], [36, 48]]),
    "tote": dict(src="p-prev-tote.webp", ink="#1b1b1b",
                 quad=[[22, 42], [78, 42], [78, 81], [22, 81]]),
    "wood-box": dict(src="p-prev-box.webp", ink="#3a2a18",
                     quad=[[35.12, 17.5], [82.14, 35], [61.9, 52.5], [15.48, 41.88]]),
    "wallet": dict(src="p-prev-wallet.webp", ink="#d8a72a",
                   quad=[[17.14, 40], [82.86, 40], [82.86, 78], [17.14, 78]]),
}


GAL2 = {
    "tee-print": ("p-tee-white-mock.webp", "نفس التيشيرت بالطباعة من قدام"),
    "tee-group": ("p-tee-md.webp", "التيشيرت القطن من غير طباعة"),
    "hoodie-print": ("p-hoodie-grey-mock.webp", "الهودي بلون رمادي"),
}


PRODUCTS = [
    dict(slug="mug-engrave", cat="c-mugs", cat_name="مجات", name="مج بحفر ليزر",
         desc="اسم أو شعار محفور، مش بيتمسح مع الغسيل",
         img="p-mug_pick_03.webp", alt="مج حراري أسود عليه حفر قطة", kind="engrave",
         place_hint="مثال: على الوش"),
    dict(slug="mug-print", cat="c-mugs", cat_name="مجات", name="مج بالطباعة",
         desc="اسم أو صورة أو شعار، طباعة على وش المج",
         img="p-mug_pick_01.webp", alt="مج أبيض مطبوع عليه رسمة قطة مصرية بأجنحة", kind="plain",
         place_hint="مثال: على الوش"),
    dict(slug="mug-steel", cat="c-mugs", cat_name="مجات", name="مج ستانلس ستيل بغطا محكم",
         desc="ستانلس ستيل بغطا محكم، للشرب في الشغل أو السفر",
         img="p-mug_pick_08.webp", alt="مج حراري أسود بغطا ضغط عليه حفر", kind="engrave",
         place_hint="مثال: على الجسم"),
    dict(slug="sticker-custom", cat="c-stickers", cat_name="الاستيكرات", name="استيكر بمقاس تختاره",
         desc="قص حر أو شكل، للاب توب والموبايل والتابلت",
         img="p-stick_01.webp", alt="لابتوب عليه استيكرات مقصوصة", kind="plain",
         place_hint="مثال: على اللابتوب"),
    dict(slug="sticker-labels", cat="c-stickers", cat_name="الاستيكرات", name="ملصقات للمنتجات والمحلات",
         desc="شعار واسم المحل والسعر، بأي كمية",
         img="p-stickers_real-md.webp", alt="ملصقات سوداء بشعار على منتجات", kind="plain",
         place_hint="مثال: على العلبة"),
    dict(slug="sticker-clear", cat="c-stickers", cat_name="الاستيكرات", name="استيكر شفاف",
         desc="بيركب على الزجاج والفاترينة",
         img="p-stick_05.webp", alt="استيكرات أسماء مقصوصة", kind="plain",
         place_hint="مثال: على الفاترينة"),
    dict(slug="tee-print", cat="c-tees", cat_name="تيشيرتات", name="تيشيرت قطن بالطباعة",
         desc="طباعة قدام أو ورا، بمقاسات من صغير لكبير",
         img="p-tee-md.webp", alt="تيشيرت قطن أبيض", kind="garment", garment="tee"),
    dict(slug="tee-group", cat="c-tees", cat_name="تيشيرتات", name="تيشيرتات مجموعات",
         desc="نفس التصميم لعدد أفراد، مع أرقام وأسماء",
         img="p-tee-white-mock.webp", alt="تيشيرت أبيض مطبوع عليه شعار الزوز", kind="garment", garment="tee"),
    dict(slug="hoodie-print", cat="c-hoodies", cat_name="هوديز", name="هودي بالطباعة",
         desc="قطن تقيل، طباعة على الصدر أو الضهر",
         img="p-hoodie-black-mock.webp", alt="هودي أسود مطبوع عليه شعار الزوز", kind="garment", garment="hoodie"),
    dict(slug="tote", cat="c-bags", cat_name="شنط", name="شنطة قماش (توت)",
         desc="شنطة قطن طبيعي بالطباعة",
         img="p-tote_real-md.webp", alt="شنطة قماش قطنية مطبوع عليها", kind="plain",
         place_hint="مثال: على الوش"),
    dict(slug="award-wood", cat="c-laser", cat_name="الحفر بالليزر", name="درع خشب أو أكريليك محفور",
         desc="للتكريم والجوائز، باسم الشركة أو الشخص",
         img="p-award-md.webp", alt="درع خشب وأكريليك محفور", kind="engrave",
         place_hint="مثال: منتصف الدرع"),
    dict(slug="wood-box", cat="c-laser", cat_name="الحفر بالليزر", name="صندوق خشب محفور",
         desc="هدايا أزواج وتخرج وأعياد ميلاد",
         img="p-laser-box-eng-md.webp", alt="صندوق خشب بحفر ليزر", kind="engrave",
         place_hint="مثال: على الغطا"),
    dict(slug="keychain", cat="c-laser", cat_name="الحفر بالليزر", name="ميدالية أو سلسلة مفاتيح خشب",
         desc="اسم أو تاريخ أو رمز محفور",
         img="p-wood-engrave-md.webp", alt="صندوق خشب وسلسلة مفاتيح محفورة", kind="engrave",
         place_hint="مثال: على الوشين"),
    dict(slug="corporate", cat="c-laser", cat_name="الحفر بالليزر", name="هدايا شركات بشعار الشركة",
         desc="دروع وأقلام ومجات بشعار الشركة، بكميات",
         img="p-desk-set-md.webp", alt="طقم مكتب جلد وقلم بشعار شركة", kind="engrave",
         place_hint="مثال: على الغلاف"),
    dict(slug="cards-business", cat="c-cards", cat_name="كروت الأعمال", name="كروت أعمال مطبوعة",
         desc="اسم وشعار وأرقام التواصل، وش واحد أو وشين",
         img="p-cards-md.webp", alt="كروت أعمال كحلي بشعار", kind="plain",
         place_hint="مثال: على وش الكارت"),
    dict(slug="cards-shops", cat="c-cards", cat_name="كروت الأعمال", name="كروت لمحلات ومشاريع صغيرة",
         desc="تصميم بألوان البراند، بكميات تناسب البداية",
         img="p-cards_real-md.webp", alt="كروت أعمال كحلي مع قلم", kind="plain",
         place_hint="مثال: على وش الكارت"),
    dict(slug="award-person", cat="c-awards", cat_name="دروع وتكريمات", name="درع تكريم باسم الشخص",
         desc="درع تكريم باسم الشخص أو الشركة",
         img="p-award_01.webp", alt="درع تكريم أكريليك", kind="engrave",
         place_hint="مثال: منتصف الدرع"),
    dict(slug="award-bulk", cat="c-awards", cat_name="دروع وتكريمات", name="دروع بكميات للمدارس والشركات",
         desc="دروع بكميات للمدارس والشركات",
         img="p-award_02.webp", alt="درع تكريم بإطار", kind="engrave",
         place_hint="مثال: منتصف الدرع"),
    dict(slug="award-grad", cat="c-awards", cat_name="دروع وتكريمات", name="درع تخرج",
         desc="درع تخرج باسم الخريج",
         img="p-award_04.webp", alt="درع تخرج ذهبي", kind="engrave",
         place_hint="مثال: على القاعدة"),
    dict(slug="wallet", cat="c-wallets", cat_name="محافظ وأقلام محفورة", name="محفظة محفورة بالاسم",
         desc="محفظة جلد بحفر الاسم أو العبارة",
         img="p-wallet_09.webp", alt="محفظة جلد بحفر", kind="engrave",
         place_hint="مثال: على الوش"),
    dict(slug="pen", cat="c-wallets", cat_name="محافظ وأقلام محفورة", name="قلم محفور",
         desc="قلم بحفر الاسم أو شعار الشركة",
         img="p-wallet_06.webp", alt="قلم معدني بحفر على دفتر جلد", kind="engrave",
         place_hint="مثال: على جسم القلم"),
    dict(slug="wallet-pen", cat="c-wallets", cat_name="محافظ وأقلام محفورة", name="طقم محفظة وقلم هدية",
         desc="طقم هدية محفظة وقلم في علبة",
         img="p-wallet_08.webp", alt="علبة هدية فيها محفظة وقلم", kind="engrave",
         place_hint="مثال: على المحفظة والقلم"),
]


SIZE_TEE = "من M لـ XXL، والمقاس اللي محتاجه بيتأكد على واتساب."


def facts(p):
    garment = p["kind"] == "garment"
    sizes = SIZE_TEE if p["slug"] == "tee-print" else (SIZE_GARMENT if garment else SIZE_PLAIN)
    return [
        ("المقاسات", sizes),
        ("الألوان المتاحة", COLOUR_GARMENT if garment else COLOUR_PLAIN),
        ("التكلفة", COST),
        ("مدة التنفيذ", TIME),
        ("التوصيل والاستلام", DELIVERY),
    ]


def page(p):
    back = f"../index.html#{p['cat']}" if p["cat"] != "c-awards" and p["cat"] != "c-wallets" else "../index.html#products"
    facts_html = "\n".join(
        f'        <div class="fact"><b>{k}</b><span>{v}</span></div>' for k, v in facts(p))
    garment = p["kind"] == "garment"
    data = {
        "slug": p["slug"],
        "name": p["name"],
        "kind": p["kind"],
        "garment": p.get("garment", ""),
        "place": p.get("place_hint", "لو ينطبق"),
        "confirm": CONFIRM,
        "preview": PREVIEW.get(p["slug"]),
    }
    second = GAL2.get(p["slug"])
    if second:
        gal_html = (
            f'        <img class="gal__a" src="../{p["img"]}" alt="{html.escape(p["alt"])}" fetchpriority="high" decoding="async">\n'
            f'        <img class="gal__b" src="../{second[0]}" alt="{html.escape(second[1])}" loading="lazy" decoding="async">')
        gal_cls = "gal gal--two"
    else:
        gal_html = f'        <img class="gal__a" src="../{p["img"]}" alt="{html.escape(p["alt"])}" fetchpriority="high" decoding="async">'
        gal_cls = "gal gal--one"
    cap = ('الصورة توضيح للطباعة على المنتج، ولون المنتج ومكان الطباعة اختيارات للطلب. '
           'مفيش موديل في الصور، والمقاس اللي بتحبه بيتأكد على واتساب قبل التنفيذ.'
           if garment else
           'الصورة للمنتج نفسه. المقاس أو السعة بيتأكد على واتساب قبل التنفيذ.')
    return f"""<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{html.escape(p['name'])} | الزوز</title>
<meta name="description" content="{html.escape(p['desc'])} — الزوز، القاهرة الكبرى. السعر بيتأكد على واتساب قبل تأكيد الطلب.">
<meta name="theme-color" content="#000000">
<link rel="icon" type="image/png" href="../favicon-64.png">
<meta property="og:type" content="product">
<meta property="og:title" content="{html.escape(p['name'])} | الزوز">
<meta property="og:description" content="{html.escape(p['desc'])}">
<meta property="og:image" content="{SITE}/{p['img']}">
<meta property="og:locale" content="ar_EG">
<link rel="canonical" href="{SITE}/p/{p['slug']}.html">
<link rel="stylesheet" href="p.css">
</head>
<body class="pdp-page" data-product='{json.dumps(data, ensure_ascii=False)}'>
<header class="nav">
  <div class="wrap nav__in">
    <a class="brand" href="../index.html">ALZOZ</a>
    <a class="back" href="{back}">رجوع للمتجر</a>
  </div>
</header>
<main class="wrap">
  <div class="pdp">
    <section class="media">
      <div class="{gal_cls}">
{gal_html}
      </div>
      <p class="cap">{cap}</p>
    </section>
    <section class="head">
      <p class="eyebrow">{html.escape(p['cat_name'])}</p>
      <h1>{html.escape(p['name'])}</h1>
      <p class="lead">{html.escape(p['desc'])}</p>
    </section>
    <div class="pvslot" id="pvSlot"></div>
    <section class="buy">
      <section class="order">
        <div class="fields" id="fields"></div>
        <a class="btn" id="wa" href="https://wa.me/{WA}" target="_blank" rel="noopener">اطلب على واتساب</a>
        <p class="hint">الرسالة بتوصل على واتساب فيها اختياراتك، والسعر النهائي شامل الشحن بيتأكد معاك قبل ما الشغل يبدأ.</p>
      </section>
    </section>
  </div>
  <section class="facts">
{facts_html}
  </section>
  <div class="note"><b>السعر النهائي</b>الأسعار النهائية بتوصلك على واتساب قبل ما الشغل يبدأ، وبتختلف حسب المقاس والكمية.</div>
</main>
<footer>
  <div class="wrap">
    <p>الزوز للطباعة والحفر بالليزر — القاهرة الكبرى.<br>الطلبات على واتساب: <bdi dir="ltr">01559110289</bdi></p>
    <div class="row"><span>© 2026 الزوز</span><a href="../index.html">المتجر</a></div>
  </div>
</footer>
<script src="p.js"></script>
</body>
</html>
"""


def main():
    OUT.mkdir(exist_ok=True)
    for p in PRODUCTS:
        (OUT / f"{p['slug']}.html").write_text(page(p), encoding="utf-8")
    (OUT / "products.json").write_text(
        json.dumps(PRODUCTS, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {len(PRODUCTS)} product pages")


if __name__ == "__main__":
    main()
