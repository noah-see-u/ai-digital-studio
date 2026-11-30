(() => {
  const stage = document.querySelector("[data-menu-stage]");
  const toolbar = document.querySelector("[data-menu-toolbar]");
  const controls = document.querySelector("[data-menu-controls]");
  const flip = document.querySelector("[data-menu-flip]");
  const reset = document.querySelector("[data-menu-reset]");
  const status = document.querySelector("[data-menu-view-status]");
  const buttons = [...toolbar.querySelectorAll("[data-menu-choice]")];
  const models = [...stage.querySelectorAll("[data-menu-model]")];
  const initial = { pitch: -9, yaw: -16 };
  let model = models[0];
  let rotation = {...initial};
  let pointer = null;

  function apply() {
    model.style.setProperty("--pitch", `${rotation.pitch}deg`);
    model.style.setProperty("--yaw", `${rotation.yaw}deg`);
  }

  function announceView() {
    const front = Math.cos(rotation.yaw * Math.PI / 180) >= 0;
    const selected = buttons.find(button => button.getAttribute("aria-pressed") === "true");
    status.textContent = `${selected.textContent.trim()} menu, ${front ? "front" : "back"} view.`;
  }

  function resetView() {
    rotation = {...initial};
    apply();
    announceView();
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
      model.hidden = true;
      model = models.find(item => item.dataset.menuModel === button.dataset.menuChoice);
      resetView();
      model.hidden = false;
    });
  }

  flip.addEventListener("click", () => {
    const front = Math.cos(rotation.yaw * Math.PI / 180) >= 0;
    const turns = Math.round((rotation.yaw - initial.yaw) / 360);
    rotation = {pitch: initial.pitch, yaw: initial.yaw + 360 * turns + (front ? 180 : 0)};
    apply();
    announceView();
  });

  reset.addEventListener("click", resetView);

  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || pointer) return;
    pointer = {id: event.pointerId, x: event.clientX, y: event.clientY};
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("is-dragging");
  });

  stage.addEventListener("pointermove", event => {
    if (pointer?.id !== event.pointerId) return;
    rotation.yaw += (event.clientX - pointer.x) * 1.05;
    const pitch = rotation.pitch - (event.clientY - pointer.y) * .3;
    rotation.pitch = Math.max(-30, Math.min(30, pitch));
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    apply();
  });

  function stopDragging(event) {
    if (pointer?.id !== event.pointerId) return;
    pointer = null;
    stage.classList.remove("is-dragging");
    announceView();
  }

  stage.addEventListener("pointerup", stopDragging);
  stage.addEventListener("pointercancel", stopDragging);
  stage.addEventListener("lostpointercapture", stopDragging);
  stage.classList.add("can-rotate");
  toolbar.hidden = false;
  controls.hidden = false;
})();
