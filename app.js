(() => {
  // =========================
  // Config
  // =========================
  const TOTAL = 15;

  // If your images are named differently, edit this function.
  // Current expectation: images/Slide1.PNG ... images/Slide15.PNG
  function imgPath(step) {
    return `images/Slide${step}.PNG`;
  }

  // Play speed (ms per frame)
  const PLAY_INTERVAL_MS = 900;

  // =========================
  // Elements
  // =========================
  const imgEl = document.getElementById("frameImg");
  const loadingEl = document.getElementById("loading");

  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const playBtn = document.getElementById("playBtn");

  const stepLabel = document.getElementById("stepLabel");
  const stepRange = document.getElementById("stepRange");
  const rangeValue = document.getElementById("rangeValue");
  const stepSelect = document.getElementById("stepSelect");

  // =========================
  // State
  // =========================
  let step = 1;
  let isPlaying = false;
  let timerId = null;

  // =========================
  // Helpers
  // =========================
  function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
  }

  function setHashStep(s) {
    // Keep hash shareable: #step=7
    const newHash = `step=${s}`;
    if (location.hash.replace("#", "") !== newHash) {
      history.replaceState(null, "", `#${newHash}`);
    }
  }

  function readHashStep() {
    const h = (location.hash || "").replace("#", "").trim();
    // Accept formats: step=7, 7
    if (!h) return null;
    const m = h.match(/step\s*=\s*(\d+)/i);
    if (m) return parseInt(m[1], 10);
    const asNum = parseInt(h, 10);
    return Number.isFinite(asNum) ? asNum : null;
  }

  function updateControls() {
    prevBtn.disabled = step <= 1;
    nextBtn.disabled = step >= TOTAL;
    stepLabel.textContent = `Step ${step}/${TOTAL}`;
    stepRange.value = String(step);
    rangeValue.textContent = String(step);
    stepSelect.value = String(step);
  }

  function showLoading(show) {
    loadingEl.style.display = show ? "grid" : "none";
  }

  function stopPlay() {
    isPlaying = false;
    if (timerId) clearInterval(timerId);
    timerId = null;
    playBtn.textContent = "▶ Play";
    playBtn.classList.add("btn-primary");
  }

  function startPlay() {
    if (isPlaying) return;
    isPlaying = true;
    playBtn.textContent = "⏸ Pause";
    playBtn.classList.add("btn-primary");

    timerId = setInterval(() => {
      if (step >= TOTAL) {
        stopPlay();
        return;
      }
      goToStep(step + 1);
    }, PLAY_INTERVAL_MS);
  }

  async function preloadImages() {
    // Preload to reduce flicker and lag
    const promises = [];
    for (let s = 1; s <= TOTAL; s++) {
      promises.push(
        new Promise((resolve) => {
          const im = new Image();
          im.onload = () => resolve();
          im.onerror = () => resolve(); // don't block if some missing
          im.src = imgPath(s);
        })
      );
    }
    await Promise.all(promises);
  }

  function loadStepImage(s) {
    return new Promise((resolve, reject) => {
      showLoading(true);
      const src = imgPath(s);

      // If already same src, still resolve quickly
      if (imgEl.src.endsWith(src)) {
        showLoading(false);
        resolve();
        return;
      }

      const tmp = new Image();
      tmp.onload = () => {
        imgEl.src = src;
        imgEl.alt = `DFS traversal frame - step ${s} of ${TOTAL}`;
        showLoading(false);
        resolve();
      };
      tmp.onerror = () => {
        showLoading(false);
        reject(new Error(`Failed to load: ${src}`));
      };
      tmp.src = src;
    });
  }

  async function goToStep(s) {
    const target = clamp(s, 1, TOTAL);
    step = target;
    updateControls();
    setHashStep(step);

    try {
      await loadStepImage(step);
    } catch (err) {
      // Show a helpful fallback in console; keep UI usable.
      console.error(err);
      imgEl.removeAttribute("src");
      imgEl.alt = `Missing image for step ${step}. Check file name/path.`;
      // Put a friendly message overlay
      loadingEl.textContent = `Missing image: ${imgPath(step)}`;
      showLoading(true);
    }
  }

  function buildSelectOptions() {
    stepSelect.innerHTML = "";
    for (let s = 1; s <= TOTAL; s++) {
      const opt = document.createElement("option");
      opt.value = String(s);
      opt.textContent = `Step ${s}`;
      stepSelect.appendChild(opt);
    }
  }

  // =========================
  // Events
  // =========================
  prevBtn.addEventListener("click", () => goToStep(step - 1));
  nextBtn.addEventListener("click", () => goToStep(step + 1));

  playBtn.addEventListener("click", () => {
    if (isPlaying) stopPlay();
    else startPlay();
  });

  stepRange.addEventListener("input", (e) => {
    stopPlay();
    goToStep(parseInt(e.target.value, 10));
  });

  stepSelect.addEventListener("change", (e) => {
    stopPlay();
    goToStep(parseInt(e.target.value, 10));
  });

  window.addEventListener("keydown", (e) => {
    // Avoid hijacking when typing in a select, etc.
    const tag = (e.target && e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea") return;

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stopPlay();
      goToStep(step - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stopPlay();
      goToStep(step + 1);
    } else if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      if (isPlaying) stopPlay();
      else startPlay();
    } else if (e.key === "Home") {
      e.preventDefault();
      stopPlay();
      goToStep(1);
    } else if (e.key === "End") {
      e.preventDefault();
      stopPlay();
      goToStep(TOTAL);
    }
  });

  window.addEventListener("hashchange", () => {
    const hs = readHashStep();
    if (hs != null) {
      stopPlay();
      goToStep(hs);
    }
  });

  // =========================
  // Init
  // =========================
  (async function init() {
    // Setup UI
    stepRange.min = "1";
    stepRange.max = String(TOTAL);
    buildSelectOptions();

    // Determine initial step from hash if present
    const hs = readHashStep();
    if (hs != null) step = clamp(hs, 1, TOTAL);

    updateControls();

    // Preload and then show initial image
    await preloadImages();
    await goToStep(step);
  })();
})();