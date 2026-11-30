"""Generate the dependency-free static site from content.json."""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "site"
DATA = json.loads((ROOT / "content.json").read_text())

def bilingual(en, zh=""):
    return escape(en) + (f' <span class="zh" lang="zh-Hant">{escape(zh)}</span>' if zh else "")

def page(title, theme, body, description):
    prefix = "" if theme == "studio" else "../"
    portfolio_css = '<link rel="stylesheet" href="assets/portfolio.css"><script src="assets/menu-viewer.js" defer></script>' if theme == "studio" else ""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="{escape(description, quote=True)}"><title>{escape(title)}</title><link rel="stylesheet" href="{prefix}assets/style.css"><link rel="stylesheet" href="{prefix}assets/art.css">{portfolio_css}<script src="{prefix}assets/site.js" defer></script></head>
<body class="{theme}">{body}</body></html>
"""

def restaurant(slug, d):
    def t(en, zh="", value=None):
        return bilingual(en, (value if value is not None else zh) if slug == "cha" else "")
    name = t(d["name"], d["local"])
    marks = {
        "cha": '<span class="wordmark-symbol" aria-hidden="true">翠</span>',
        "sushi": f'<span class="wordmark-symbol" aria-hidden="true">{d["local"]}</span>',
        "coffee": '<span class="wordmark-symbol" aria-hidden="true">W</span>',
    }
    signature = {
        "cha": t("Pineapple bun & milk tea", "菠蘿油與港式奶茶"),
        "sushi": t("Tuna, salmon & scallop nigiri"),
        "coffee": t("Flat white & toasted banana bread"),
    }[slug]
    buttons = f'<button type="button" data-filter="all" aria-pressed="true">{t("All","全部")}</button>'
    buttons += "".join(f'<button type="button" data-filter="{i}" aria-pressed="false">{t(*category) if slug == "cha" else escape(category[0])}</button>' for i,category in enumerate(d["categories"]))
    items = ""
    for category, item, local, desc, zh_desc, price in d["items"]:
        item_name = t(item, local)
        if slug == "sushi":
            item_name += f' <span class="zh" lang="ja">{local}</span>'
        items += f'<li data-category="{category}"><div><h3>{item_name}</h3><p>{t(desc, zh_desc)}</p></div><strong>{d["currency"]}{price}</strong></li>'
    hours = "".join(f'<div><dt>{t(row[0], value=row[2] if len(row)>2 else "")}</dt><dd>{row[1]}</dd></div>' for row in d["hours"])
    guests = "".join(f'<option value="{i}">{i}</option>' for i in range(1,7))
    times = {"cha":["09:00","12:00","15:00"],"sushi":["17:30","18:30","20:00"],"coffee":["08:30","10:00","12:30"]}[slug]
    choose = "Choose / 選擇" if slug == "cha" else "Choose"
    slots = "".join(f'<option value="{time}">{time}</option>' for time in times)
    body = f"""
<a class="skip" href="#main">{t("Skip to content","跳至內容")}</a>
<div class="demo-bar"><div class="shell"><a href="../index.html">AI Digital Studio</a><span>{t("Fictional restaurant demo","虛構餐廳示範")}</span></div></div>
<header class="header"><div class="shell nav-wrap">
<a class="brand" href="./index.html">{marks[slug]}<span class="wordmark-name">{name}</span></a>
<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="navigation" hidden>{t("Explore","瀏覽")}</button>
<nav id="navigation" aria-label="Main navigation"><a href="#menu">{t("Menu","餐牌")}</a><a href="#visit">{t("Visit","到訪")}</a><a class="nav-cta" href="#reservation">{t("Table enquiry","訂枱查詢")}</a></nav></div></header>
<main id="main">
<section class="hero shell"><div class="hero-copy"><p class="eyebrow">{t(d["place"], value=d.get("placeZh"))}</p><h1>{t(d["tag"], value=d.get("tagZh"))}</h1><p class="lead">{t(d["intro"], value=d.get("introZh"))}</p><a class="action" href="#menu">{t("Explore the menu","睇餐牌")}</a></div><figure><div class="hero-photo"><img src="../assets/{slug}.jpg" alt="{escape(d["alt"], quote=True)}" width="1350" height="900" fetchpriority="high"></div><figcaption>{signature}</figcaption></figure></section>
<section id="menu" class="menu-section"><div class="shell section-inner menu-frame"><div class="menu-heading"><h2>{t("On the menu","餐牌")}</h2><div class="filters" role="group" aria-label="{t('Menu categories')}" hidden>{buttons}</div></div><p class="sr-only" role="status" data-menu-status></p><ul class="menu-list">{items}</ul></div></section>
<section id="visit" class="visit shell section-inner"><div><h2>{t("Plan a visit","到訪資料")}</h2><p>{t("Sample information for this fictional venue.","以下為虛構餐廳的示範資料。")}</p></div><div><h3>{t("Sample hours","示範營業時間")}</h3><dl>{hours}</dl></div><div><h3>{t("Area & contact","地區及聯絡")}</h3><p>{t(d["area"], value=d.get("areaZh"))}<br>{t("Illustrative neighbourhood only","僅作地區示例")}</p><span class="sample-email">hello@{slug}.example</span></div></section>
<section id="reservation" class="booking"><div class="shell section-inner booking-grid"><div><h2>{t("Table enquiry","訂枱查詢")}</h2><p id="demo-note">{t("Demo only. Try a sample date, time and party size. Nothing is sent or saved.","只供示範。可選擇日期、時間及人數，資料不會傳送或儲存。")}</p></div><form aria-describedby="demo-note"><div class="form-fields"><label>{t("Date","日期")}<input type="date" id="date" required></label><label>{t("Time","時間")}<select id="time" required><option value="">{choose}</option>{slots}</select></label><label>{t("Guests","人數")}<select id="guests" required>{guests}</select></label></div><button class="action" type="submit" disabled>{t("Preview demo enquiry","預覽示範查詢")}</button><noscript><p>{t("Enable JavaScript to preview an enquiry.","請啟用 JavaScript 以預覽查詢。")}</p></noscript><p class="form-result" role="status" hidden></p></form></div></section>
</main><footer class="shell footer"><span>{name}</span><a href="../index.html">{t("Studio portfolio","返回作品集")}</a></footer>
"""
    folder = SITE / slug
    folder.mkdir(exist_ok=True)
    (folder / "index.html").write_text(page(f'{d["name"]} | Restaurant website demo', slug, body, d["intro"]))

def menu_face(slug, data, reverse=False):
    marks = {"cha": "翠", "sushi": "絹", "coffee": "W"}
    face = "back" if reverse else "front"
    items = data["items"][3:] if reverse else data["items"][:3]
    rows = "".join(
        f'<li><span>{bilingual(name, local) if slug == "cha" else escape(name)}</span>'
        f'<strong>{data["currency"]}{price}</strong></li>'
        for _, name, local, _, _, price in items
    )
    label = bilingual("Sample menu", "餐牌樣本" if slug == "cha" else "")
    side = bilingual("Back" if reverse else "Front", ("背面" if reverse else "正面") if slug == "cha" else "")
    return f"""<div class="menu-face menu-{slug} face-{face}">
      <div class="sample-mark">{marks[slug]}</div>
      <div class="sample-brand">{escape(data["name"])}</div>
      <div class="sample-label">{label}</div>
      <ul>{rows}</ul>
      <div class="sample-side">{side}</div>
    </div>"""

def studio():
    cards = ""
    panels = ""
    options = ""
    for i, (slug, d) in enumerate(DATA.items()):
        title = bilingual(d["name"], d["local"]) if slug == "cha" else escape(d["name"])
        front = menu_face(slug, d)
        back = menu_face(slug, d, reverse=True)
        panels += f'<div class="sample-object" data-menu-model="{slug}"{" hidden" if i else ""}>{front}{back}</div>'
        options += f'<button type="button" data-menu-choice="{slug}" aria-pressed="{str(i == 0).lower()}">{escape(d["name"])}</button>'
        cards += f"""<article class="project project-{slug}"><a href="{slug}/index.html"><div class="project-menu" aria-hidden="true">{front}</div><div class="project-copy"><p class="eyebrow">{d["place"]}</p><h3>{title}</h3><p>{d["kind"]}</p><span class="project-link">Open demo<span class="sr-only"> for {escape(d["name"])}</span></span></div></a></article>"""
    body = f"""
<a class="skip" href="#main">Skip to content</a><header class="header"><div class="shell nav-wrap"><a class="brand" href="./index.html"><span class="studio-mark" aria-hidden="true">✳</span> AI Digital Studio</a><a class="studio-nav" href="#work">Selected work</a></div></header>
<main id="main">
<section class="studio-stage">
  <div class="shell studio-intro">
    <div class="stage-copy">
      <p class="eyebrow">Hospitality web design</p>
      <h1>Three places.<br><em>Three ways<br>to welcome.</em></h1>
      <p class="lead">Turn over three sample menus, then explore the full restaurant website demos.</p>
      <a class="stage-link" href="#work">Explore the demos</a>
    </div>
    <div class="menu-viewer">
      <div class="menu-toolbar" role="group" aria-label="Choose a sample menu" data-menu-toolbar hidden>{options}</div>
      <div class="stage-art" data-menu-stage aria-hidden="true">{panels}</div>
      <div class="menu-controls" data-menu-controls hidden>
        <p>Drag to rotate</p>
        <button type="button" data-menu-flip>Flip menu</button>
        <button type="button" data-menu-reset>Reset view</button>
      </div>
      <p class="sr-only" role="status" data-menu-view-status></p>
    </div>
  </div>
</section>
<section id="work" class="work shell"><h2 class="eyebrow work-label">Selected work</h2><div class="projects">{cards}</div></section></main>
<footer class="shell footer"><span>AI Digital Studio</span><span>Phase 1 Portfolio</span></footer>"""
    (SITE / "index.html").write_text(page("AI Digital Studio | Hospitality Website Portfolio", "studio", body, "Three working hospitality website demos by AI Digital Studio."))

for slug, data in DATA.items():
    restaurant(slug, data)
studio()
