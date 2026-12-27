(() => {
  const background = document.querySelector(".dot-background");
  const glow = background?.querySelector(".paper-glow");
  const canvas = background?.querySelector("[data-dot-grid]");
  if (!glow || !canvas) return;

  const context = canvas.getContext("2d");
  const enabled = matchMedia("(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)");
  const spacing = 28;
  const influenceRadius = 160;
  let dots = [];
  let width, height, x, y;
  let pointer = null;
  let active = false;
  let edge = null;
  let frame = 0;
  let previousTime = 0;

  const setEdge = (element) => {
    if (element === edge) return;
    if (edge) {
      edge.classList.remove("glow-edge");
      edge.style.removeProperty("--glow-x");
      edge.style.removeProperty("--glow-y");
    }
    edge = element;
  };

  const drawGlow = () => {
    if (edge) {
      const bounds = edge.getBoundingClientRect();
      edge.style.setProperty("--glow-x", `${x - bounds.left}px`);
      edge.style.setProperty("--glow-y", `${y - bounds.top}px`);
      edge.classList.add("glow-edge");
    }
    glow.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  };

  const drawDots = () => {
    if (!context) return;
    context.clearRect(0, 0, width, height);
    // Batch the quiet part of the grid, then draw the displaced dots over it.
    context.fillStyle = "rgba(113, 126, 117, 0.18)";
    context.beginPath();
    for (const dot of dots) {
      if (dot.strength) continue;
      context.moveTo(dot.x + 0.8, dot.y);
      context.arc(dot.x, dot.y, 0.8, 0, Math.PI * 2);
    }
    context.fill();
    for (const dot of dots) {
      if (!dot.strength) continue;
      context.fillStyle = `rgba(113, 126, 117, ${0.18 + dot.strength * 0.32})`;
      context.beginPath();
      context.arc(dot.x + dot.dx, dot.y + dot.dy, 0.8 + dot.strength * 0.8, 0, Math.PI * 2);
      context.fill();
    }
  };

  const animate = (time) => {
    const elapsed = previousTime ? Math.min(time - previousTime, 40) : 1000 / 60;
    const ease = 1 - Math.pow(0.8, elapsed / (1000 / 60));
    let moving = false;
    if (active) {
      const follow = 1 - Math.exp(-elapsed / 65);
      x += (pointer.x - x) * follow;
      y += (pointer.y - y) * follow;
      moving = Math.hypot(pointer.x - x, pointer.y - y) > 0.25;
      if (!moving) {
        x = pointer.x;
        y = pointer.y;
      }
    }

    for (const dot of dots) {
      let dx = 0, dy = 0, strength = 0;
      if (active) {
        const offsetX = dot.x - pointer.x;
        const offsetY = dot.y - pointer.y;
        const distance = Math.hypot(offsetX, offsetY);
        if (distance < influenceRadius) {
          strength = (1 - distance / influenceRadius) ** 2;
          const push = 16 * strength;
          // A dot directly under the pointer still needs a direction to escape.
          dx = distance ? offsetX * push / distance : push;
          dy = distance ? offsetY * push / distance : 0;
        }
      }
      if (!strength && !dot.strength) continue;
      dot.dx += (dx - dot.dx) * ease;
      dot.dy += (dy - dot.dy) * ease;
      dot.strength += (strength - dot.strength) * ease;
      if (Math.abs(dx - dot.dx) < 0.015 && Math.abs(dy - dot.dy) < 0.015
          && Math.abs(strength - dot.strength) < 0.002) {
        dot.dx = dx;
        dot.dy = dy;
        dot.strength = strength;
      } else {
        moving = true;
      }
    }

    // Leave both layers in place once settled, without an idle animation loop.
    drawGlow();
    drawDots();
    previousTime = moving ? time : 0;
    frame = moving ? requestAnimationFrame(animate) : 0;
  };

  const update = (element, scrolling = false) => {
    const wasActive = active;
    active = Boolean(pointer && element && !element.closest(".intro, .opening"));
    setEdge(active ? element.closest(".publication-card, .experience-card, .button, .publication-links a") : null);
    if (frame || (!active && !wasActive)) return;
    // The grid is fixed. Only the card under a stationary pointer shifts on scroll.
    if (scrolling && active === wasActive) {
      if (edge) drawGlow();
      return;
    }
    frame = requestAnimationFrame(animate);
  };

  const elementUnderPointer = () => document.elementFromPoint(pointer.x, pointer.y);

  const resize = () => {
    cancelAnimationFrame(frame);
    frame = previousTime = 0;
    const interactive = enabled.matches;
    background.classList.toggle("is-interactive", interactive && Boolean(context));
    glow.classList.toggle("is-visible", interactive);
    dots = [];
    if (!interactive) {
      pointer = null;
      active = false;
      setEdge(null);
      return;
    }

    width = background.clientWidth;
    height = background.clientHeight;
    x = Math.min(x ?? width * 0.48, width);
    y = Math.min(y ?? height * 0.36, height);
    if (context) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      for (let top = spacing / 2; top < height; top += spacing) {
        for (let left = spacing / 2; left < width; left += spacing) {
          dots.push({ x: left, y: top, dx: 0, dy: 0, strength: 0 });
        }
      }
    }
    if (pointer) update(elementUnderPointer());
    drawGlow();
    drawDots();
  };

  const release = () => {
    // Let the dots return to the grid, but keep the light where it was.
    pointer = null;
    update(null);
  };

  document.addEventListener("pointermove", (event) => {
    if (!enabled.matches || event.pointerType === "touch") return;
    pointer = { x: event.clientX, y: event.clientY };
    update(event.target);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", release);
  window.addEventListener("pointercancel", release);
  window.addEventListener("blur", release);
  window.addEventListener("scroll", () => {
    if (pointer) update(elementUnderPointer(), true);
  }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  enabled.addEventListener("change", resize);
  resize();
})();
