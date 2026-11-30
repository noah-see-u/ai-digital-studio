const navToggle = document.querySelector(".nav-toggle");
if (navToggle) {
  const nav = document.getElementById(navToggle.getAttribute("aria-controls"));
  const mobile = matchMedia("(max-width: 760px)");
  const setNav = (expanded) => {
    navToggle.setAttribute("aria-expanded", String(expanded));
    nav.hidden = mobile.matches && !expanded;
  };
  const syncLayout = () => {
    const focused = document.activeElement;
    if (mobile.matches) {
      navToggle.hidden = false;
      if (nav.contains(focused)) navToggle.focus();
      setNav(false);
    } else {
      setNav(false);
      if (focused === navToggle) nav.querySelector("a").focus();
      navToggle.hidden = true;
    }
  };
  syncLayout();
  mobile.addEventListener("change", syncLayout);
  navToggle.addEventListener("click", () => setNav(nav.hidden));
  nav.parentElement.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobile.matches && !nav.hidden) {
      setNav(false);
      navToggle.focus();
    }
  });
  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link && mobile.matches) {
      const section = document.querySelector(link.hash);
      section.tabIndex = -1;
      section.focus({preventScroll: true});
      setNav(false);
    }
  });

  const filters = document.querySelector(".filters");
  const menuItems = [...document.querySelectorAll("[data-category]")];
  const countStatus = document.querySelector("[data-menu-status]");
  const chinese = document.body.classList.contains("cha");
  filters.hidden = false;
  filters.addEventListener("click", (event) => {
    const selected = event.target.closest("button[data-filter]");
    if (!selected) return;
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === selected));
    }
    for (const item of menuItems) {
      item.hidden = selected.dataset.filter !== "all" && item.dataset.category !== selected.dataset.filter;
    }
    const count = menuItems.filter((item) => !item.hidden).length;
    countStatus.textContent = `${count} menu items shown.`;
    if (chinese) {
      const translation = document.createElement("span");
      translation.lang = "zh-Hant";
      translation.textContent = ` 顯示 ${count} 款餐點。`;
      countStatus.append(translation);
    }
  });

  const form = document.querySelector("form");
  const date = form.querySelector("#date");
  const time = form.querySelector("#time");
  const guests = form.querySelector("#guests");
  const result = form.querySelector(".form-result");
  const now = new Date();
  date.min = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0")).join("-");
  form.addEventListener("input", () => {
    result.hidden = true;
    result.replaceChildren();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const party = Number(guests.value);
    const displayDate = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" })
      .format(new Date(`${date.value}T00:00:00Z`));
    result.hidden = false;
    result.textContent = `Demo preview · ${displayDate} at ${time.value} · ${party} ${party === 1 ? "guest" : "guests"}. Nothing was sent or booked.`;
    if (chinese) {
      const translation = document.createElement("span");
      translation.lang = "zh-Hant";
      translation.textContent = ` 示範預覽 · ${date.value} ${time.value} · ${party} 位。資料沒有傳送，亦未有訂枱。`;
      result.append(translation);
    }
  });
  form.querySelector("button[type=submit]").disabled = false;
}
