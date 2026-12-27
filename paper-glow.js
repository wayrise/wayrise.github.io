(() => {
  const glow = document.querySelector(".paper-glow");
  if (!glow) return;

  const enabled = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
  let frame = 0;
  let idle = 0;
  let previousTime = 0;
  let x, y, targetX, targetY;
  let edge = null;
  let target = null;

  const clearEdge = () => {
    if (!edge) return;
    edge.classList.remove("glow-edge");
    edge.style.removeProperty("--glow-x");
    edge.style.removeProperty("--glow-y");
    edge = null;
  };

  const hide = () => {
    clearTimeout(idle);
    cancelAnimationFrame(frame);
    frame = previousTime = 0;
    target = null;
    glow.classList.remove("is-visible");
    clearEdge();
  };

  const draw = (time) => {
    // Ease at the same rate on different displays and stop once settled.
    const elapsed = previousTime ? time - previousTime : 16;
    const ease = 1 - Math.exp(-elapsed / 65);
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;

    const bounds = target?.getBoundingClientRect();
    if (edge !== target) {
      clearEdge();
      edge = target;
    }
    if (edge) {
      edge.style.setProperty("--glow-x", `${x - bounds.left}px`);
      edge.style.setProperty("--glow-y", `${y - bounds.top}px`);
      edge.classList.add("glow-edge");
    }
    glow.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    glow.classList.add("is-visible");

    if (Math.hypot(targetX - x, targetY - y) > 0.25) {
      previousTime = time;
      frame = requestAnimationFrame(draw);
    } else {
      frame = previousTime = 0;
    }
  };

  window.addEventListener("pointermove", (event) => {
    if (!enabled.matches || event.pointerType === "touch") return;
    if (event.buttons || event.target.closest(".intro, .opening, .site-header")) {
      hide();
      return;
    }
    targetX = event.clientX;
    targetY = event.clientY;
    target = event.target.closest(".publication-card, .experience-card, .button, .publication-links a");
    if (!glow.classList.contains("is-visible")) {
      x = targetX;
      y = targetY;
    }
    if (!frame) frame = requestAnimationFrame(draw);
    clearTimeout(idle);
    idle = setTimeout(hide, 750);
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", hide);
  document.addEventListener("visibilitychange", hide);
  enabled.addEventListener("change", hide);
  for (const event of ["pointerdown", "pointercancel", "blur", "resize", "scroll"]) {
    window.addEventListener(event, hide, { passive: true });
  }
})();
