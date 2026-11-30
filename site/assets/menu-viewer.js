(() => {
  const stage = document.querySelector("[data-menu-stage]");
  const toolbar = document.querySelector("[data-menu-toolbar]");
  const controls = document.querySelector("[data-menu-controls]");
  const previous = controls.querySelector("[data-menu-prev]");
  const next = controls.querySelector("[data-menu-next]");
  const position = controls.querySelector("[data-menu-position]");
  const status = document.querySelector("[data-menu-view-status]");
  const buttons = [...toolbar.querySelectorAll("[data-menu-choice]")];
  const models = [...stage.querySelectorAll("[data-menu-model]")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let selected = 0;
  let current = 0;
  let pointer;
  let sheet;
  let queuedTurn = 0;

  function showPage(announce = true) {
    const spreads = [...models[selected].children].filter(child => child.hasAttribute("data-book-spread"));
    spreads.forEach((spread, index) => { spread.hidden = index !== current; });
    previous.disabled = current === 0;
    next.disabled = current === spreads.length - 1;
    next.textContent = current === 0 ? "Open menu" : "Next";
    next.setAttribute("aria-label", current === 0 ? "Open menu" : "Next page");
    position.textContent = current === 0 ? "Cover" : `${current} / ${spreads.length - 1}`;
    if (announce) {
      const page = spreads[current];
      const headings = [...page.querySelectorAll("h3")].map(heading => heading.textContent.trim());
      status.textContent = `${buttons[selected].textContent.trim()}: ${headings.join(", ") || "cover"}.`;
    }
  }

  function turn(direction) {
    if ((direction < 0 && previous.disabled) || (direction > 0 && next.disabled)) return;
    if (sheet) {
      queuedTurn = direction;
      return;
    }
    const model = models[selected];
    const spreads = model.querySelectorAll("[data-book-spread]");
    const oldPage = spreads[current];
    const newPage = spreads[current + direction];
    const from = direction > 0 ? oldPage.lastElementChild : newPage.lastElementChild;
    const back = direction > 0 ? newPage.firstElementChild : oldPage.firstElementChild;

    if (!reducedMotion.matches) {
      const turning = document.createElement("div");
      turning.className = direction > 0 ? "turn-sheet" : "turn-sheet reverse";
      if (oldPage.classList.contains("closed") || newPage.classList.contains("closed")) {
        turning.classList.add("cover-turn");
      }
      turning.setAttribute("aria-hidden", "true");
      turning.append(from.cloneNode(true), back.cloneNode(true));
      model.append(turning);
      sheet = turning;
      turning.getAnimations()[0]?.finished.catch(() => {}).then(() => {
        if (sheet !== turning) return;
        turning.remove();
        sheet = undefined;
        const pending = queuedTurn;
        queuedTurn = 0;
        if (pending) turn(pending);
      });
      if (!turning.getAnimations().length) {
        turning.remove();
        sheet = undefined;
      }
    }
    current += direction;
    showPage();
    const used = direction > 0 ? next : previous;
    if (document.activeElement === used && used.disabled) {
      (direction > 0 ? previous : next).focus();
    }
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      if (index === selected) return;
      sheet?.remove();
      sheet = undefined;
      queuedTurn = 0;
      models[selected].hidden = true;
      buttons[selected].setAttribute("aria-pressed", "false");
      selected = index;
      current = 0;
      models[selected].hidden = false;
      button.setAttribute("aria-pressed", "true");
      showPage();
    });
  });

  previous.addEventListener("click", () => turn(-1));
  next.addEventListener("click", () => turn(1));
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || pointer) return;
    pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  });
  function clearPointer(event) {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    stage.classList.remove("is-dragging");
  }
  stage.addEventListener("pointerup", event => {
    if (pointer?.id !== event.pointerId) return;
    const horizontal = event.clientX - pointer.x;
    const vertical = event.clientY - pointer.y;
    clearPointer(event);
    if (Math.abs(horizontal) >= 38 && Math.abs(horizontal) > Math.abs(vertical)) {
      turn(horizontal < 0 ? 1 : -1);
    }
  });
  stage.addEventListener("pointercancel", clearPointer);
  stage.addEventListener("lostpointercapture", clearPointer);

  showPage(false);
  stage.classList.add("can-turn");
  toolbar.hidden = false;
  controls.hidden = false;
})();
