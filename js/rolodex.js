/**
 * Rolling-digit (odometer / rolodex) display.
 * Digits slide vertically into the latest value. Rapid updates retarget
 * immediately so the counter never lags or misses a count.
 */

const ROLL_MS = 500;

export function prefersReducedMotion() {
  return typeof window !== "undefined"
    && window.matchMedia
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
}

function isDigit(ch) {
  return ch >= "0" && ch <= "9";
}

function onlyDigits(text) {
  return String(text || "").replace(/\D/g, "");
}

function padDigits(text, width) {
  const digits = onlyDigits(text);
  if (digits.length >= width) return digits;
  return `${"0".repeat(width - digits.length)}${digits}`;
}

function createDigit() {
  const windowEl = document.createElement("span");
  windowEl.className = "digit";
  const outgoing = document.createElement("span");
  const incoming = document.createElement("span");
  windowEl.append(outgoing, incoming);
  return { windowEl, outgoing, incoming, shown: "0" };
}

function paintDigit(digit, fromCh, toCh, progress, direction) {
  const moving = progress > 0.001 && progress < 0.999 && fromCh !== toCh;
  const sign = direction === "down" ? -1 : 1;
  const fromY = moving ? -sign * progress * 100 : 0;
  const toY = moving ? sign * (1 - progress) * 100 : 0;
  digit.outgoing.textContent = fromCh;
  digit.incoming.textContent = toCh;
  digit.outgoing.style.transform = `translateY(${fromY}%)`;
  digit.incoming.style.transform = `translateY(${toY}%)`;
  digit.outgoing.style.opacity = moving ? String(Math.max(0.15, 1 - progress * 1.15)) : "1";
  digit.incoming.style.opacity = moving ? String(Math.min(1, 0.2 + progress * 1.2)) : "0";
  const blur = moving ? Math.sin(Math.PI * progress) * 0.55 : 0;
  digit.windowEl.style.filter = blur ? `blur(${blur.toFixed(2)}px)` : "none";
  digit.windowEl.classList.toggle("is-rolling", moving);
  if (!moving) digit.shown = toCh;
}

export function createRolodex(host, options = {}) {
  const duration = Number(options.duration) > 0 ? Number(options.duration) : ROLL_MS;
  const state = {
    host,
    value: "",
    target: "",
    digits: [],
    seps: [],
    raf: 0,
    started: 0,
    from: "",
    progress: 1,
    direction: options.direction === "down" ? "down" : "up",
    rolling: false,
    spinTimers: [],
  };

  host.classList.add("rolodex");
  host.setAttribute("aria-live", options.live || "polite");

  function stop() {
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
    state.rolling = false;
    state.progress = 1;
    for (const timer of state.spinTimers) clearTimeout(timer);
    state.spinTimers = [];
  }

  function layout(text) {
    const chars = [...String(text)];
    host.replaceChildren();
    state.digits = [];
    state.seps = [];
    chars.forEach((ch) => {
      if (isDigit(ch)) {
        const digit = createDigit();
        host.append(digit.windowEl);
        state.digits.push(digit);
      } else {
        const sep = document.createElement("span");
        sep.className = "rolodex-sep";
        sep.textContent = ch;
        host.append(sep);
        state.seps.push(sep);
      }
    });
  }

  function snap(text) {
    stop();
    const next = String(text);
    if (state.value !== next || host.childElementCount === 0) layout(next);
    const chars = [...next].filter(isDigit);
    state.digits.forEach((digit, index) => {
      const ch = chars[index] || "0";
      paintDigit(digit, ch, ch, 1, state.direction);
    });
    state.value = next;
    state.target = next;
    host.dataset.value = next;
    host.setAttribute("aria-label", next);
  }

  function frame(now) {
    const elapsed = now - state.started;
    const t = Math.max(0, Math.min(1, elapsed / duration));
    const eased = easeInOutCubic(t);
    state.progress = eased;
    const fromDigits = padDigits(state.from, state.digits.length);
    const toDigits = padDigits(state.target, state.digits.length);
    state.digits.forEach((digit, index) => {
      paintDigit(digit, fromDigits[index] || "0", toDigits[index] || "0", eased, state.direction);
      digit.shown = eased >= 0.5 ? (toDigits[index] || "0") : (fromDigits[index] || "0");
    });
    if (t < 1) {
      state.raf = requestAnimationFrame(frame);
      return;
    }
    snap(state.target);
  }

  function setValue(nextValue, opts = {}) {
    const next = String(nextValue);
    const instant = opts.instant || prefersReducedMotion();
    if (opts.direction === "down" || opts.direction === "up") state.direction = opts.direction;
    if (next === state.target && !state.rolling) {
      if (state.value !== next) snap(next);
      return;
    }
    if (instant || state.value === "" || onlyDigits(next).length !== onlyDigits(state.value).length) {
      snap(next);
      return;
    }
    // Catch up from whatever is on screen toward the newest count.
    state.from = state.rolling ? nearestShown() : state.value;
    if (onlyDigits(state.from).length !== onlyDigits(next).length) {
      snap(next);
      return;
    }
    if ([...state.from].filter(isDigit).join("") === [...next].filter(isDigit).join("") && formatSame(state.from, next)) {
      snap(next);
      return;
    }
    stop();
    if (host.childElementCount === 0 || [...state.from].length !== [...next].length) layout(next);
    state.target = next;
    state.started = performance.now();
    state.rolling = true;
    host.dataset.value = next;
    host.setAttribute("aria-label", next);
    state.raf = requestAnimationFrame(frame);
  }

  function nearestShown() {
    const chars = state.digits.map((digit) => digit.shown || "0");
    let i = 0;
    return [...String(state.target || state.value)].map((ch) => (isDigit(ch) ? (chars[i++] || "0") : ch)).join("");
  }

  function formatSame(a, b) {
    return String(a).replace(/\d/g, "") === String(b).replace(/\d/g, "");
  }

  function spinUp(nextValue, opts = {}) {
    const next = String(nextValue);
    if (opts.instant || prefersReducedMotion()) {
      snap(next);
      return;
    }
    stop();
    const zero = String(next).replace(/\d/g, "0");
    layout(next);
    const targetDigits = [...next].filter(isDigit);
    state.digits.forEach((digit) => paintDigit(digit, "0", "0", 1, "up"));
    state.value = zero;
    state.target = next;
    host.dataset.value = next;
    host.setAttribute("aria-label", next);
    const stagger = Number(opts.stagger) >= 0 ? Number(opts.stagger) : 90;
    const started = performance.now();
    state.rolling = true;
    const tick = (now) => {
      let done = true;
      state.digits.forEach((digit, index) => {
        const begin = 160 + index * stagger;
        const local = Math.max(0, Math.min(1, (now - started - begin) / duration));
        if (local < 1) done = false;
        const eased = easeInOutCubic(local);
        const target = targetDigits[index] || "0";
        if (local <= 0) {
          paintDigit(digit, "0", "0", 1, "up");
          return;
        }
        paintDigit(digit, "0", target, eased, "up");
        digit.shown = eased >= 0.5 ? target : "0";
      });
      if (!done) {
        state.raf = requestAnimationFrame(tick);
        return;
      }
      snap(next);
    };
    state.raf = requestAnimationFrame(tick);
  }

  function destroy() {
    stop();
    host.replaceChildren();
  }

  snap(options.value == null ? "0" : options.value);

  return {
    setValue,
    snap,
    spinUp,
    destroy,
    getValue: () => state.target || state.value,
    isRolling: () => state.rolling,
  };
}

export function formatGrouped(value) {
  const n = Math.max(0, Math.round(Number(value) || 0));
  return n.toLocaleString("en-US");
}

export function rollDurationMs() {
  return ROLL_MS;
}
