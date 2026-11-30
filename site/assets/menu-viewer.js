(() => {
  const stage = document.querySelector("[data-menu-stage]");
  const toolbar = document.querySelector("[data-menu-toolbar]");
  const controls = document.querySelector("[data-menu-controls]");
  const previous = controls.querySelector("[data-menu-prev]");
  const next = controls.querySelector("[data-menu-next]");
  const position = controls.querySelector("[data-menu-position]");
  const status = document.querySelector("[data-menu-view-status]");
  const buttons = [...toolbar.querySelectorAll("[data-menu-choice]")];
  const books = [...stage.querySelectorAll("[data-menu-model]")].map(model => {
    const surface = model.querySelector("[data-book-surface]");
    const canvas = surface.querySelector("canvas");
    return {
      model, surface, canvas,
      image: surface.querySelector("img"),
      context: canvas.getContext("2d", {alpha: false}),
      spreads: [...model.querySelectorAll("[data-book-spread]")],
    };
  });
  const stops = [0, 24, 60];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let selected = 0;
  let current = 0;
  let frame = 0;
  let animation = 0;
  let pointer;
  let loadVersion = 0;
  let paintVersion = 0;
  let loadedThrough = -1;
  let frames = new Map();

  function frameURL(book, index) {
    return `${book.surface.dataset.frameFolder}/${String(index).padStart(2, "0")}.jpg`;
  }

  function loadFrame(book, index, cache = frames) {
    if (!cache.has(index)) {
      const image = new Image();
      image.src = frameURL(book, index);
      cache.set(index, image.decode().then(() => image).catch(() => {
        cache.delete(index);
        return null;
      }));
    }
    return cache.get(index);
  }

  async function preload(book) {
    const version = ++loadVersion;
    const cache = frames;
    for (let start = 0; start <= 60; start += 6) {
      const end = Math.min(start + 5, 60);
      const batch = await Promise.all(Array.from({length: end - start + 1},
        (_, index) => loadFrame(book, start + index, cache)));
      if (version !== loadVersion || !batch.every(Boolean)) return;
      loadedThrough = end;
      book.surface.dataset.loadedThrough = String(end);
    }
  }

  function draw(at) {
    frame = at;
    const index = Math.round(at);
    const book = books[selected];
    const version = ++paintVersion;
    if (book.surface.dataset.frame === String(index)) return;
    loadFrame(book, index).then(image => {
      if (!image || version !== paintVersion) return;
      book.surface.dataset.frame = String(index);
      if (book.context) {
        book.context.drawImage(image, 0, 0, book.canvas.width, book.canvas.height);
        book.canvas.hidden = false;
      } else {
        book.image.src = frameURL(book, index);
      }
    });
  }

  function settle() {
    cancelAnimationFrame(animation);
    const from = frame;
    const to = stops[current];
    if (reducedMotion.matches || Math.max(from, to) > loadedThrough || Math.abs(to - from) < 1) {
      draw(to);
      return;
    }
    const start = performance.now();
    const duration = Math.max(135, 14 * Math.abs(to - from));
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      draw(from + (to - from) * (1 - (1 - progress) ** 2));
      if (progress < 1) animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
  }

  function showPage(announce = true) {
    const {spreads, image} = books[selected];
    const name = buttons[selected].textContent.trim();
    spreads.forEach((spread, index) => { spread.hidden = index !== current; });
    image.alt = current === 0 ? `${name} menu book cover` : `Open ${name} menu. Large-print text follows.`;
    previous.disabled = current === 0;
    next.disabled = current === spreads.length - 1;
    next.textContent = current === 0 ? "Open menu" : "Next";
    next.setAttribute("aria-label", current === 0 ? "Open menu" : "Next page");
    position.textContent = current === 0 ? "Cover" : `${current} / ${spreads.length - 1}`;
    if (announce) {
      const headings = [...spreads[current].querySelectorAll("h3")].map(heading => heading.textContent.trim());
      status.textContent = `${name}: ${headings.join(", ") || "cover"}.`;
    }
  }

  function turn(direction) {
    const used = direction > 0 ? next : previous;
    if (used.disabled) return;
    current += direction;
    showPage();
    settle();
    if (document.activeElement === used && used.disabled) (used === next ? previous : next).focus();
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      if (index === selected) return;
      cancelAnimationFrame(animation);
      paintVersion++;
      books[selected].model.hidden = true;
      buttons[selected].setAttribute("aria-pressed", "false");
      pointer = undefined;
      stage.classList.remove("is-dragging");
      selected = index;
      current = 0;
      frame = 0;
      frames = new Map();
      loadedThrough = -1;
      const book = books[selected];
      delete book.surface.dataset.loadedThrough;
      delete book.surface.dataset.frame;
      book.canvas.hidden = true;
      book.image.src = frameURL(book, 0);
      book.model.hidden = false;
      button.setAttribute("aria-pressed", "true");
      showPage();
      preload(book);
    });
  });

  previous.addEventListener("click", () => turn(-1));
  next.addEventListener("click", () => turn(1));

  stage.addEventListener("pointerdown", event => {
    const {surface} = books[selected];
    if (!event.isPrimary || event.button !== 0 || pointer || !surface.contains(event.target)) return;
    cancelAnimationFrame(animation);
    pointer = {id: event.pointerId, x: event.clientX, y: event.clientY, frame};
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  });

  function drag(event) {
    const dx = pointer.x - event.clientX;
    const dy = pointer.y - event.clientY;
    const target = Math.max(0, Math.min(stops.length - 1, current + Math.sign(dx)));
    const progress = Math.min(1, Math.abs(dx) / Math.max(85, books[selected].surface.clientWidth * .43));
    return {target, progress, horizontal: Math.abs(dx) > Math.abs(dy)};
  }

  stage.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId || reducedMotion.matches) return;
    const {target, progress, horizontal} = drag(event);
    if (horizontal && stops[target] <= loadedThrough && stops[current] <= loadedThrough) {
      draw(pointer.frame + (stops[target] - pointer.frame) * progress);
    }
  });

  function endDrag(event) {
    if (pointer?.id !== event.pointerId) return;
    const {target, progress, horizontal} = drag(event);
    pointer = undefined;
    stage.classList.remove("is-dragging");
    if (event.type === "pointerup" && horizontal && progress >= .30 && target !== current) {
      turn(target - current);
    } else {
      settle();
    }
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  stage.addEventListener("lostpointercapture", endDrag);
  showPage(false);
  toolbar.hidden = false;
  controls.hidden = false;
  preload(books[0]);
})();
