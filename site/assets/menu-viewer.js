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
  const jade = stage.querySelector("[data-jade-surface]");
  const jadeImage = jade.querySelector("img");
  const jadeCanvas = jade.querySelector("canvas");
  const context = jadeCanvas.getContext("2d", {alpha: false});
  const stops = [0, 24, 60];
  const jadeFrames = new Map();
  let jadeFrame = 0;
  let jadeAnimation = 0;
  let loadedThrough = -1;
  let paintVersion = 0;
  const url = frame => `assets/jade-book/${String(frame).padStart(2, "0")}.jpg`;

  function loadFrame(frame) {
    if (!jadeFrames.has(frame)) {
      const image = new Image();
      image.src = url(frame);
      jadeFrames.set(frame, image.decode().then(() => image).catch(() => {
        jadeFrames.delete(frame);
        return null;
      }));
    }
    return jadeFrames.get(frame);
  }

  async function loadFrames(start, end) {
    const decoded = await Promise.all(Array.from({length: end - start + 1},
      (_, index) => loadFrame(start + index)));
    if (loadedThrough === start - 1 && decoded.every(Boolean)) {
      loadedThrough = end;
      jade.dataset.loadedThrough = String(end);
    }
  }

  function drawJade(at) {
    jadeFrame = at;
    const target = Math.round(at);
    if (jade.dataset.frame === String(target)) { paintVersion++; return; }
    const version = ++paintVersion;
    loadFrame(target).then(image => {
      if (!image || version !== paintVersion || selected !== 0) return;
      jade.dataset.frame = String(target);
      if (context) {
        context.drawImage(image, 0, 0, jadeCanvas.width, jadeCanvas.height);
        jadeCanvas.hidden = false;
      } else {
        jadeImage.src = url(target);
      }
    });
  }

  function settleJade() {
    cancelAnimationFrame(jadeAnimation);
    const from = jadeFrame;
    const to = stops[current];
    if (reducedMotion.matches || Math.max(from, to) > loadedThrough || Math.abs(to - from) < 1) {
      drawJade(to);
      return;
    }
    const start = performance.now();
    const duration = Math.max(135, 14 * Math.abs(to - from));
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      drawJade(from + (to - from) * (1 - (1 - progress) ** 2));
      if (progress < 1) jadeAnimation = requestAnimationFrame(tick);
    };
    jadeAnimation = requestAnimationFrame(tick);
  }

  function jadeDrag(event) {
    const dx = pointer.x - event.clientX;
    const target = Math.max(0, Math.min(stops.length - 1, current + Math.sign(dx)));
    const progress = Math.min(1, Math.abs(dx) / Math.max(85, jade.clientWidth * .43));
    return {target, progress};
  }

  function restoreFocus(used) {
    if (document.activeElement === used && used.disabled) {
      (used === next ? previous : next).focus();
    }
  }

  function showPage(announce = true) {
    const spreads = [...models[selected].querySelectorAll("[data-book-spread]")];
    spreads.forEach((spread, index) => { spread.hidden = index !== current; });
    if (selected === 0) {
      jadeImage.alt = current === 0
        ? "Jade cloth cover, gold Chinese lettering and layered paper edges"
        : "Open Blender-rendered Jade Window menu. The large-print text follows the image.";
    }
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
    if (selected === 0) {
      current += direction;
      showPage();
      settleJade();
      restoreFocus(direction > 0 ? next : previous);
      return;
    }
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
    restoreFocus(direction > 0 ? next : previous);
  }

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      if (index === selected) return;
      cancelAnimationFrame(jadeAnimation);
      paintVersion++;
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
      if (selected === 0) drawJade(0);
    });
  });

  previous.addEventListener("click", () => turn(-1));
  next.addEventListener("click", () => turn(1));
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || pointer) return;
    if (selected === 0 && !jade.contains(event.target)) return;
    if (selected === 0) cancelAnimationFrame(jadeAnimation);
    pointer = {id: event.pointerId, x: event.clientX, y: event.clientY, frame: jadeFrame};
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  });
  stage.addEventListener("pointermove", event => {
    if (selected !== 0 || pointer?.id !== event.pointerId || reducedMotion.matches) return;
    const {target, progress} = jadeDrag(event);
    if (stops[target] <= loadedThrough && stops[current] <= loadedThrough) {
      drawJade(pointer.frame + (stops[target] - pointer.frame) * progress);
    }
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
    if (selected === 0) {
      const {target, progress} = jadeDrag(event);
      clearPointer(event);
      if (progress >= .30 && Math.abs(horizontal) > Math.abs(vertical) && target !== current) {
        turn(target - current);
      } else {
        settleJade();
      }
      return;
    }
    clearPointer(event);
    if (Math.abs(horizontal) >= 38 && Math.abs(horizontal) > Math.abs(vertical)) {
      turn(horizontal < 0 ? 1 : -1);
    }
  });
  function cancelDrag(event) {
    if (pointer?.id !== event.pointerId) return;
    clearPointer(event);
    if (selected === 0) settleJade();
  }
  stage.addEventListener("pointercancel", cancelDrag);
  stage.addEventListener("lostpointercapture", cancelDrag);

  showPage(false);
  stage.classList.add("can-turn");
  toolbar.hidden = false;
  controls.hidden = false;
  loadFrames(0, 24).then(() => loadFrames(25, 60));
})();
