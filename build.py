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
    preview = menu_page(slug, d, 0, limit=2)
    preview_caption = t("Sample menu", "餐牌樣本")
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
<div class="demo-bar"><div class="shell"><a href="../index.html">{t("Home","首頁")}</a><span>{t("Fictional restaurant demo","虛構餐廳示範")}</span></div></div>
<header class="header"><div class="shell nav-wrap">
<a class="brand" href="./index.html">{marks[slug]}<span class="wordmark-name">{name}</span></a>
<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="navigation" hidden>{t("Explore","瀏覽")}</button>
<nav id="navigation" aria-label="Main navigation"><a href="#menu">{t("Menu","餐牌")}</a><a href="#visit">{t("Visit","到訪")}</a><a class="nav-cta" href="#reservation">{t("Table enquiry","訂枱查詢")}</a></nav></div></header>
<main id="main">
<section class="hero shell"><div class="hero-copy"><p class="eyebrow">{t(d["place"], value=d.get("placeZh"))}</p><h1>{t(d["tag"], value=d.get("tagZh"))}</h1><p class="lead">{t(d["intro"], value=d.get("introZh"))}</p><a class="action" href="#menu">{t("Explore the menu","睇餐牌")}</a></div><figure class="restaurant-preview">{preview}<figcaption>{preview_caption}</figcaption></figure></section>
<section id="menu" class="menu-section"><div class="shell section-inner menu-frame"><div class="menu-heading"><div><h2>{t("On the menu","餐牌")}</h2><p class="menu-currency">{t("Sample prices in AUD","示範價格以澳元計")}</p></div><div class="filters" role="group" aria-label="{t('Menu categories')}" hidden>{buttons}</div></div><p class="sr-only" role="status" data-menu-status></p><ul class="menu-list">{items}</ul></div></section>
<section id="visit" class="visit shell section-inner"><div><h2>{t("Plan a visit","到訪資料")}</h2><p>{t("Sample information for this fictional venue.","以下為虛構餐廳的示範資料。")}</p></div><div><h3>{t("Sample hours","示範營業時間")}</h3><dl>{hours}</dl></div><div><h3>{t("Area & contact","地區及聯絡")}</h3><p>{t(d["area"], value=d.get("areaZh"))}<br>{t("Illustrative neighbourhood only","僅作地區示例")}</p><span class="sample-email">hello@{slug}.example</span></div></section>
<section id="reservation" class="booking"><div class="shell section-inner booking-grid"><div><h2>{t("Table enquiry","訂枱查詢")}</h2><p id="demo-note">{t("Demo only. Try a sample date, time and party size. Nothing is sent or saved.","只供示範。可選擇日期、時間及人數，資料不會傳送或儲存。")}</p></div><form aria-describedby="demo-note"><div class="form-fields"><label>{t("Date","日期")}<input type="date" id="date" required></label><label>{t("Time","時間")}<select id="time" required><option value="">{choose}</option>{slots}</select></label><label>{t("Guests","人數")}<select id="guests" required>{guests}</select></label></div><button class="action" type="submit" disabled>{t("Preview demo enquiry","預覽示範查詢")}</button><noscript><p>{t("Enable JavaScript to preview an enquiry.","請啟用 JavaScript 以預覽查詢。")}</p></noscript><p class="form-result" role="status" hidden></p></form></div></section>
</main><footer class="shell footer"><span>{name}</span><a href="../index.html">{t("Home","首頁")}</a></footer>
"""
    folder = SITE / slug
    folder.mkdir(exist_ok=True)
    (folder / "index.html").write_text(page(f'{d["name"]} | Restaurant website demo', slug, body, d["intro"]))

def menu_item_label(slug, name, local):
    if slug == "cha":
        return bilingual(name, local)
    if slug == "sushi" and local:
        return f'{escape(name)} <span class="menu-japanese" lang="ja">{escape(local)}</span>'
    return escape(name)

def menu_page(slug, data, category, limit=None):
    mark = {"cha": "翠", "sushi": "絹", "coffee": "W"}[slug]
    if category is None:
        local = data["local"]
        subtitle = (bilingual("Sample menu", "餐牌樣本") if slug == "cha" else "Sample menu")
        names = {
            "cha": f'<span lang="zh-Hant">{escape(local)}</span>',
            "sushi": '<span lang="ja">お品書き</span>',
            "coffee": '<span>Specialty coffee &amp; brunch</span>',
        }
        name = names[slug]
        return f"""<div class="menu-face menu-{slug} book-cover">
          <div class="sample-mark" aria-hidden="true">{mark}</div>
          <div class="sample-brand">{escape(data["name"])}</div>{name}
          <div class="sample-label">{subtitle}</div>
          <div class="cover-place">{escape(data["place"].split(",")[0])}</div>
        </div>"""
    if category == len(data["categories"]):
        area = bilingual(data["area"], data.get("areaZh", ""))
        label = bilingual("Visit", "到訪資料" if slug == "cha" else "")
        return f'<div class="menu-face menu-{slug}"><h3>{label}</h3><p>{area}</p></div>'
    label = bilingual(*data["categories"][category])
    if slug == "sushi":
        japanese = ("握り", "小皿料理", "お飲み物")[category]
        label += f' <span class="menu-japanese" lang="ja">{japanese}</span>'
    entries = [item for item in data["items"] if item[0] == category][:limit]
    rows = "".join(
        f'<li><span>{menu_item_label(slug, name, local)}</span>'
        f'<strong>{data["currency"]}{price}</strong></li>'
        for _, name, local, _, _, price in entries
    )
    return f'<div class="menu-face menu-{slug}"><h3>{label}</h3><ul>{rows}</ul></div>'

def studio():
    cards = ""
    panels = ""
    options = ""
    for i, (slug, d) in enumerate(DATA.items()):
        title = bilingual(d["name"], d["local"]) if slug == "cha" else escape(d["name"])
        front = menu_page(slug, d, None)
        pages = [menu_page(slug, d, category) for category in range(len(d["categories"]) + 1)]
        spreads = f'<div class="book-spread closed" data-book-spread>{front}</div>'
        for page_index in range(0, len(pages), 2):
            spreads += f'<div class="book-spread" data-book-spread hidden>{pages[page_index]}{pages[page_index + 1]}</div>'
        asset = "jade" if slug == "cha" else slug
        cover_description = f'{escape(d["name"])} menu book cover'
        image = f"""<div class="book-surface" data-book-surface data-frame-folder="assets/{asset}-book">
          <img src="assets/{asset}-book/00.jpg" width="880" height="704" draggable="false" alt="{cover_description}">
          <canvas width="880" height="704" hidden aria-hidden="true"></canvas>
        </div>"""
        print_label = bilingual("Large-print menu", "大字餐牌" if slug == "cha" else "")
        panels += f'<div class="rendered-book" data-menu-model="{slug}"{" hidden" if i else ""}>{image}<div class="book-readable"><div class="book-reader-heading"><p class="book-print-label">{print_label}</p><a class="full-menu-link" href="{slug}/index.html#menu">{bilingual("Full menu", "完整餐牌" if slug == "cha" else "")}</a></div>{spreads}</div></div>'
        options += f'<button type="button" data-menu-choice="{slug}" aria-pressed="{str(i == 0).lower()}">{escape(d["name"])}</button>'
        cards += f"""<article class="project project-{slug}"><a href="{slug}/index.html"><div class="project-menu" aria-hidden="true"><img src="assets/{asset}-book/00.jpg" width="880" height="704" alt=""></div><div class="project-copy"><p class="eyebrow">{d["place"]}</p><h3>{title}</h3><p>{d["kind"]}</p><span class="project-link">Open demo<span class="sr-only"> for {escape(d["name"])}</span></span></div></a></article>"""
    body = f"""
<a class="skip" href="#main">Skip to content</a><header class="header"><div class="shell nav-wrap"><a class="brand" href="./index.html" aria-current="page">Home</a><a class="studio-nav" href="#work">Selected work</a></div></header>
<main id="main">
<section class="studio-stage">
  <div class="shell studio-intro">
    <div class="stage-copy">
      <p class="eyebrow">Hospitality web design</p>
      <h1>Restaurant menus<br><em>made to explore.</em></h1>
      <p class="lead">Explore three restaurant concepts through interactive menu books and read the full menus in large type.</p>
      <a class="stage-link" href="#work">View restaurant demos</a>
    </div>
    <div class="menu-viewer">
      <div class="menu-toolbar" role="group" aria-label="Choose a sample menu" data-menu-toolbar hidden>{options}</div>
      <div class="menu-controls" data-menu-controls hidden>
        <button type="button" data-menu-prev aria-label="Previous page" disabled>Previous</button>
        <button type="button" data-menu-next aria-label="Open menu">Open menu</button>
        <span class="book-position" data-menu-position>Cover</span>
        <p>Swipe or drag the sample booklet. All prices are in AUD.</p>
      </div>
      <div class="stage-art" data-menu-stage>{panels}</div>
      <p class="sr-only" role="status" data-menu-view-status></p>
    </div>
  </div>
</section>
<section id="work" class="work shell"><div class="work-heading"><h2 class="eyebrow work-label">Selected work</h2><p>Explore each restaurant’s menu, visit information and table enquiry demo.</p></div><div class="projects">{cards}</div></section></main>
<footer class="shell footer"><span>Noah</span><span>Restaurant &amp; café websites</span></footer>"""
    (SITE / "index.html").write_text(page("Noah | Hospitality Website Portfolio", "studio", body, "Three working hospitality website demos by Noah."))

for slug, data in DATA.items():
    restaurant(slug, data)
studio()
