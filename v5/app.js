/* Nightward x NDiiD New Year 2027 — Interactive Captcha App */
(function () {
  "use strict";

  const CDN = window.__CDN__ || "https://cdn.jsdelivr.net/gh/ndiidai/ndi-ny2027-cdn@main";
  const ICO = {
    santa: CDN + "/media/packs/em_clean_00_ndiid_santa.png",
    gift: CDN + "/media/packs/em_clean_01_gift_box.png",
    snowman: CDN + "/media/packs/em_clean_02_snowman.png",
    star: CDN + "/media/packs/em_clean_03_star_gold.png",
    snow: CDN + "/media/packs/em_clean_04_snowflake.png",
    mic: CDN + "/media/packs/em_clean_05_voice_mic.png",
    tree: CDN + "/media/packs/em_clean_06_tree_neon.png",
    tangerine: CDN + "/media/packs/em_clean_07_tangerine.png",
    ok: CDN + "/media/packs/em_clean_08_check_ok.png",
    fireworks: CDN + "/media/packs/em_clean_09_fireworks.png",
    bot: CDN + "/media/packs/cap_icon_00_bot.png",
    bug: CDN + "/media/packs/cap_icon_01_bug.png",
    alarm: CDN + "/media/packs/cap_icon_02_alarm.png",
    key: CDN + "/media/packs/cap_icon_03_key.png",
  };

  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor("#100c20");
      tg.setBackgroundColor("#090612");
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
    } catch {}
  }

  const initData = tg ? tg.initData : "";
  const urlParams = new URLSearchParams(location.search);
  const isDemoParam = urlParams.get("demo") === "1";
  const startOnWheel = urlParams.get("tab") === "wheel";
  const startOnReplay = urlParams.get("tab") === "replay";
  let initialTabHandled = false;

  const nwStage = document.getElementById("nw-stage");
  const bgVideo = document.getElementById("bg-video");
  const greetAudio = document.getElementById("greet-audio");
  const failAudio = document.getElementById("fail-audio");
  const emptyAudio = document.getElementById("empty-audio");
  const btnStart = document.getElementById("btn-start");
  const btnStartTxt = document.getElementById("btn-start-txt");
  const readySub = document.getElementById("ready-sub");
  const readyRetry = document.getElementById("ready-retry");
  const timerRing = document.getElementById("timer-ring");
  const timerNum = document.getElementById("timer-num");
  const eqBarsEl = document.getElementById("eq-bars");
  const captionLine = document.getElementById("caption-line");
  const memeToast = document.getElementById("meme-toast");
  const toastIco = document.getElementById("toast-ico");
  const toastTxt = document.getElementById("toast-txt");
  const interruptModal = document.getElementById("interrupt-modal");
  const interruptText = document.getElementById("interrupt-text");

  const views = {
    ready: document.getElementById("view-ready"),
    wheel: document.getElementById("view-wheel"),
    captcha: document.getElementById("view-captcha"),
    gift: document.getElementById("view-gift"),
    empty: document.getElementById("view-empty"),
  };

  // Preload transparent custom sprites for Canvas Radar (ZERO standard emoji!)
  const SPRITES = {};
  ["santa", "tangerine", "gift", "tree", "bot", "bug"].forEach((k) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.src = ICO[k];
    SPRITES[k] = im;
  });

  // Nightward marquee clone
  const trackEl = document.getElementById("nw-track");
  const baseChips = Array.from(trackEl.children);
  for (let k = 0; k < 3; k++) baseChips.forEach((n) => trackEl.appendChild(n.cloneNode(true)));
  let trackW = 0, trackX = 0;
  function measureTrack() {
    trackW = baseChips.reduce((s, n) => s + n.offsetWidth + 10, 0);
  }
  setTimeout(measureTrack, 80);
  window.addEventListener("resize", measureTrack);

  // 16 equalizer bars
  const eqBars = [];
  for (let i = 0; i < 16; i++) {
    const bar = document.createElement("i");
    eqBarsEl.appendChild(bar);
    eqBars.push(bar);
  }

  const state = {
    session: null,
    claim: null,
    isReplay: false,
    prevView: "ready",
    contactUrl: "https://t.me/ndiid",
    muted: false,
    running: false,
    phase: 1,
    startedAtMs: 0,
    durationSec: 25,
    penaltySec: 0,
    powNonce: null,
    powSolved: false,
    holdMs: 0,
    catches: 0,
    pointerEvents: 0,
    interrupts: 0,
    sliderDone: false,
    verifying: false,
    lastFailAt: 0,
    wheelAngle: 0,
    wheelSpinning: false,
    wheelLastIndex: -1,
  };

  function updateGiveawayStats(gs) {
    if (!gs) return;
    if (gs.issuedTotal != null) {
      const v = String(gs.issuedTotal);
      ["st-issued", "g-issued", "ws-issued"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = v;
      });
    }
    if (gs.stockCount != null) {
      const el = document.getElementById("st-remain");
      if (el) el.textContent = String(gs.stockCount);
    }
    if (gs.wheelTotalSpins != null) {
      const el = document.getElementById("g-spins");
      if (el) el.textContent = String(gs.wheelTotalSpins);
    }
  }

  const CATCH_MEMES = [
    { ico: ICO.tangerine, txt: "Отлично! +1 к новогоднему настроению 2027!" },
    { ico: ICO.gift, txt: "Поймал! Ещё чуть-чуть и подарок твой!" },
    { ico: ICO.tree, txt: "Супер! Все три подарка собраны!" },
  ];

  function showView(name) {
    Object.entries(views).forEach(([k, el]) => el.classList.toggle("hidden", k !== name));
  }

  function haptic(kind, val) {
    try {
      if (!tg || !tg.HapticFeedback) return;
      if (kind === "impact") tg.HapticFeedback.impactOccurred(val || "light");
      if (kind === "notify") tg.HapticFeedback.notificationOccurred(val || "success");
    } catch {}
  }

  let actx = null;
  function playTone(freq, dur, type, vol) {
    if (state.muted) return;
    try {
      if (!actx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) actx = new AC();
      }
      if (!actx) return;
      if (actx.state === "suspended") actx.resume().catch(() => {});
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, actx.currentTime);
      o.frequency.exponentialRampToValueAtTime(freq * 1.24, actx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.08, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g);
      g.connect(actx.destination);
      o.start();
      o.stop(actx.currentTime + dur);
    } catch {}
  }

  function setToast(text, tone, icoSrc) {
    toastTxt.textContent = text;
    toastIco.src = icoSrc || ICO.mic;
    memeToast.className = "meme-toast" + (tone ? " " + tone : "");
  }

  function triggerGlitch(failKey, toastText, icoSrc) {
    const now = Date.now();
    haptic("notify", "error");
    playTone(165, 0.22, "sawtooth", 0.09);
    views.captcha.classList.remove("glitch");
    nwStage.classList.add("glitch");
    void views.captcha.offsetWidth;
    views.captcha.classList.add("glitch");
    setTimeout(() => nwStage.classList.remove("glitch"), 420);
    setToast(toastText, "fail", icoSrc || ICO.alarm);

    if (!state.muted && state.session && state.session.failAudio && state.session.failAudio[failKey] && now - state.lastFailAt > 2400) {
      state.lastFailAt = now;
      greetAudio.volume = 0.22;
      failAudio.src = state.session.failAudio[failKey];
      failAudio.currentTime = 0;
      failAudio.play().catch(() => {});
      failAudio.onended = () => { greetAudio.volume = state.muted ? 0 : 1; };
    }
  }

  async function api(path, body) {
    const resp = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": initData },
      body: JSON.stringify(body || {}),
    });
    return resp.json();
  }

  // Silent background cryptographic PoW (zero tech jargon shown to user)
  async function solvePoW(salt, difficulty) {
    const prefix = "0".repeat(difficulty);
    const enc = new TextEncoder();
    let nonce = 0;
    while (!state.powSolved) {
      const end = nonce + 400;
      for (; nonce < end; nonce++) {
        const buf = await crypto.subtle.digest("SHA-256", enc.encode(salt + ":" + nonce));
        const bytes = new Uint8Array(buf);
        if (difficulty === 4 && (bytes[0] !== 0 || bytes[1] !== 0)) continue;
        let hex = "";
        for (let i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, "0");
        if (hex.startsWith(prefix)) {
          state.powNonce = String(nonce);
          state.powSolved = true;
          return;
        }
      }
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  document.addEventListener("pointermove", () => { state.pointerEvents++; }, { passive: true });
  document.addEventListener("pointerdown", () => { state.pointerEvents += 2; }, { passive: true });

  // Tab switch anti-bail meme
  document.addEventListener("visibilitychange", () => {
    if (!state.running || state.verifying) return;
    if (document.hidden) {
      greetAudio.pause();
      state.interrupts++;
    } else {
      if (state.interrupts >= 2) state.penaltySec = Math.min(8, state.penaltySec + 3);
      interruptText.textContent =
        state.interrupts === 1
          ? "Дед Мороз ещё не договорил поздравление, а ты уже убежал! Возвращайся за подарком."
          : "Опять убежал! Добавили +3 секунды — дослушай поздравление до конца!";
      interruptModal.classList.remove("hidden");
      triggerGlitch("tab_switch", "Эй, не убегай с новогодней ёлки!", ICO.alarm);
    }
  });

  document.getElementById("btn-resume").addEventListener("click", () => {
    haptic("impact", "medium");
    interruptModal.classList.add("hidden");
    failAudio.pause();
    greetAudio.volume = state.muted ? 0 : 1;
    greetAudio.play().catch(() => {});
    bgVideo.play().catch(() => {});
  });

  // Nightward RU/EN video switcher
  const btnRu = document.getElementById("btn-ru");
  const btnEn = document.getElementById("btn-en");
  function setVideoMode(mode) {
    haptic("impact", "light");
    btnRu.setAttribute("aria-pressed", mode === "ru" ? "true" : "false");
    btnEn.setAttribute("aria-pressed", mode === "en" ? "true" : "false");
    const src = mode === "ru"
      ? CDN + "/media/video/seedance_antiutopia_ru.mp4"
      : CDN + "/media/video/seedance_dystopia_en.mp4";
    const curT = bgVideo.currentTime || 0;
    bgVideo.src = src;
    bgVideo.currentTime = curT % 28;
    bgVideo.play().catch(() => {});
  }
  btnRu.addEventListener("click", () => setVideoMode("ru"));
  btnEn.addEventListener("click", () => setVideoMode("en"));

  document.getElementById("btn-mute").addEventListener("click", (e) => {
    state.muted = !state.muted;
    e.currentTarget.classList.toggle("off", state.muted);
    document.getElementById("ico-sound-on").classList.toggle("hidden", state.muted);
    document.getElementById("ico-sound-off").classList.toggle("hidden", !state.muted);
    greetAudio.muted = state.muted;
    failAudio.muted = state.muted;
    emptyAudio.muted = state.muted;
  });

  function showEmptyScreen(res) {
    state.contactUrl = res.contactUrl || "https://t.me/ndiid";
    if (res.emptyBannerUrl) document.getElementById("empty-banner").src = res.emptyBannerUrl;
    if (res.emptyVoiceUrl) emptyAudio.src = res.emptyVoiceUrl;
    bgVideo.src = res.fallbackVideoUrl || (CDN + "/media/video/seedance_antiutopia_ru.mp4");
    bgVideo.play().catch(() => {});
    showView("empty");
  }

  document.getElementById("empty-voice-bar").addEventListener("click", () => {
    haptic("impact", "light");
    const hint = document.getElementById("empty-voice-hint");
    if (emptyAudio.paused) {
      emptyAudio.currentTime = 0;
      emptyAudio.play().catch(() => {});
      hint.textContent = "Идёт поздравление от Деда Мороза...";
    } else {
      emptyAudio.pause();
      hint.textContent = "Нажми, чтобы послушать";
    }
  });
  emptyAudio.addEventListener("ended", () => {
    document.getElementById("empty-voice-hint").textContent = "Послушать ещё раз";
  });

  document.getElementById("btn-contact-ndiid").addEventListener("click", () => {
    haptic("impact", "light");
    if (tg && tg.openTelegramLink) tg.openTelegramLink(state.contactUrl);
    else window.open(state.contactUrl, "_blank", "noopener");
  });

  async function initSession(forceReplay) {
    const useReplay = Boolean(forceReplay || (!initialTabHandled && startOnReplay));
    readyRetry.classList.add("hidden");
    btnStart.disabled = true;
    btnStartTxt.textContent = "Готовим открытку...";
    bgVideo.src = CDN + "/media/video/seedance_antiutopia_ru.mp4";
    bgVideo.play().catch(() => {});

    try {
      const res = await api("/api/captcha/start", { isDemo: isDemoParam, replay: useReplay });
      if (!res.ok) {
        readySub.textContent =
          res.error === "missing_init_data"
            ? "Открой это окно по кнопке «Пройти капчу» внутри бота Telegram."
            : "Не удалось открыть открытку. Нажми «Попробовать ещё раз».";
        btnStartTxt.textContent = "Открой в Telegram";
        readyRetry.classList.remove("hidden");
        return;
      }

      if (res.wheelState) updateWheelCounters(res.wheelState);
      if (res.giveawayStats) updateGiveawayStats(res.giveawayStats);

      if (res.status === "already_claimed" && res.claim) {
        state.claim = res.claim;
        state.prevView = "gift";
        if (!initialTabHandled && startOnWheel) {
          initialTabHandled = true;
          openWheelView();
        } else {
          initialTabHandled = true;
          renderGift(res.claim);
        }
        return;
      }
      if (res.status === "empty") {
        state.prevView = "empty";
        showEmptyScreen(res);
        if (!initialTabHandled && startOnWheel) {
          initialTabHandled = true;
          openWheelView();
        } else {
          initialTabHandled = true;
        }
        return;
      }

      state.session = res;
      state.isReplay = Boolean(res.isReplay);
      if (res.existingClaim) state.claim = res.existingClaim;
      state.prevView = state.claim ? "gift" : "ready";
      state.durationSec = res.durationSec || 25;
      state.powSolved = false;
      state.powNonce = null;

      const isEn = (res.scenario.videoUrl || "").includes("dystopia");
      btnRu.setAttribute("aria-pressed", isEn ? "false" : "true");
      btnEn.setAttribute("aria-pressed", isEn ? "true" : "false");
      bgVideo.src = res.scenario.videoUrl;
      bgVideo.play().catch(() => {});
      greetAudio.src = res.scenario.audioUrl;

      document.getElementById("ready-code").textContent = res.scenario.codeName;
      document.getElementById("ready-voice").textContent = res.scenario.voiceLabel;
      document.getElementById("cap-code").textContent = res.scenario.codeName;
      document.getElementById("cap-voice").textContent = res.scenario.voiceLabel;

      const btnMyGift = document.getElementById("btn-my-gift");
      if (state.isReplay) {
        readySub.textContent = "Слушай новое поздравление Деда Мороза или крути Колесо 2027 — твой подарок всегда на месте!";
        btnStartTxt.textContent = "Послушать поздравление";
        if (btnMyGift) btnMyGift.classList.toggle("hidden", !state.claim);
      } else {
        readySub.textContent = "25 секунд тёплого поздравления от Деда Мороза и три простых шага — включи звук и жми на кнопку ниже!";
        btnStartTxt.textContent = "Начать · забрать подарок";
        if (btnMyGift) btnMyGift.classList.add("hidden");
      }

      btnStart.disabled = false;
      solvePoW(res.powSalt, res.powDifficulty);
      if (!initialTabHandled && startOnWheel) {
        initialTabHandled = true;
        openWheelView();
      } else {
        initialTabHandled = true;
        showView("ready");
      }
    } catch {
      readySub.textContent = "Пропала связь на секунду — нажми кнопку ниже, чтобы обновить.";
      btnStartTxt.textContent = "Нет связи";
      readyRetry.classList.remove("hidden");
    }
  }

  document.getElementById("btn-retry").addEventListener("click", () => {
    haptic("impact", "light");
    initSession(state.isReplay);
  });

  document.getElementById("btn-my-gift").addEventListener("click", () => {
    haptic("impact", "light");
    if (state.claim) renderGift(state.claim);
  });

  function resetCaptchaRun() {
    state.running = false;
    state.verifying = false;
    state.phase = 1;
    state.holdMs = 0;
    state.catches = 0;
    state.interrupts = 0;
    state.penaltySec = 0;
    state.sliderDone = false;
    radarStarted = false;
    if (radarScoreEl) radarScoreEl.textContent = "0 / 3";
    if (bioRing) bioRing.style.strokeDashoffset = "377";
    if (bioHint) bioHint.textContent = "ЖМИ И ДЕРЖИ 2.2 СЕК";
    if (sliderTrack) sliderTrack.classList.add("locked");
    setSliderPx(0, 1);
    const lbl = document.getElementById("slider-label");
    if (lbl) lbl.textContent = "Ждём бой курантов...";
    const guide = document.getElementById("gate-guide");
    if (guide) guide.innerHTML = "<b>Шаг 3 из 3:</b> Дослушай поздравление до 00.0, потом потяни бегунок вправо (или нажми на него)";
    setToast("Не сворачивай окно — Дед Мороз поздравляет!", "", ICO.mic);
  }

  btnStart.addEventListener("click", () => {
    if (!state.session) return;
    haptic("impact", "heavy");
    playTone(520, 0.16, "triangle", 0.08);
    // Unlock iOS audio elements inside user gesture
    try { failAudio.load(); } catch {}
    resetCaptchaRun();
    state.running = true;
    state.startedAtMs = Date.now();
    showView("captcha");
    updateStepsUI();
    api("/api/captcha/begin", { nonce: state.session.nonce }).catch(() => {});
    bgVideo.currentTime = 0;
    bgVideo.play().catch(() => {});
    greetAudio.currentTime = 0;
    greetAudio.muted = state.muted;
    greetAudio.play().catch(() => {});
    startMainLoop();
  });

  function getRemainingSec() {
    const elapsed = (Date.now() - state.startedAtMs) / 1000;
    return Math.max(0, state.durationSec + state.penaltySec - elapsed);
  }

  function updateStepsUI() {
    const s1 = document.getElementById("st-1");
    const s2 = document.getElementById("st-2");
    const s3 = document.getElementById("st-3");
    s1.className = "card " + (state.phase > 1 ? "on" : "active");
    s2.className = "card " + (state.phase > 2 ? "on" : state.phase === 2 ? "active" : "");
    s3.className = "card " + (state.sliderDone ? "on" : state.phase === 3 ? "active" : "");
    document.getElementById("phase-1").classList.toggle("hidden", state.phase !== 1);
    document.getElementById("phase-2").classList.toggle("hidden", state.phase !== 2);
    document.getElementById("phase-3").classList.toggle("hidden", state.phase !== 3);
    if (state.phase === 2) startRadar();
  }

  function startMainLoop() {
    const circ = 125.6;
    let chimeDone = false;
    function tick() {
      if (!state.running) return;
      const rem = getRemainingSec();
      const total = state.durationSec + state.penaltySec;
      timerRing.style.strokeDashoffset = String(circ * (1 - Math.max(0, Math.min(1, rem / total))));
      timerNum.textContent = rem.toFixed(1);

      const elapsed = total - rem;
      const caps = state.session.scenario.captions || [];
      let activeCap = caps[0] ? caps[0].text : "";
      for (const c of caps) if (elapsed >= c.t) activeCap = c.text;
      captionLine.textContent = activeCap;

      const playing = !greetAudio.paused && !greetAudio.ended;
      const now = performance.now() / 130;
      for (let i = 0; i < eqBars.length; i++) {
        const h = playing ? 3 + Math.abs(Math.sin(now + i * 0.65) * Math.cos(now * 0.7 - i * 0.35)) * 15 : 3;
        eqBars[i].style.height = h.toFixed(1) + "px";
      }

      if (state.phase === 3) {
        const track = document.getElementById("slider-track");
        const label = document.getElementById("slider-label");
        const guide = document.getElementById("gate-guide");
        if (rem <= 0.05 && state.powSolved) {
          track.classList.remove("locked");
          label.textContent = "Потяни вправо или нажми →";
          guide.innerHTML = "<b>Готово!</b> Куранты пробили — тяни бегунок вправо (или просто нажми на него)";
          if (!chimeDone) {
            chimeDone = true;
            haptic("notify", "success");
            playTone(660, 0.28, "sine", 0.09);
            setToast("Поздравление завершено — открывай подарок!", "good", ICO.fireworks);
          }
        } else {
          track.classList.add("locked");
          label.textContent = rem > 0.05 ? "До подарка: " + rem.toFixed(1) + " сек" : "Почти готово...";
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Phase 1: Hold Snow Crystal (with setPointerCapture so jitter never drops hold!)
  const bioPad = document.getElementById("bio-pad");
  const bioRing = document.getElementById("bio-ring");
  const bioHint = document.getElementById("bio-hint");
  const BIO_MS = 2200;
  let bioHolding = false, bioStart = 0, bioRaf = 0;

  function bioTick() {
    if (!bioHolding || state.phase !== 1) return;
    const dt = Date.now() - bioStart;
    const p = Math.min(1, dt / BIO_MS);
    bioRing.style.strokeDashoffset = String(377 * (1 - p));
    bioHint.textContent = "Зажигаем огни... " + Math.round(p * 100) + "%";
    if (p >= 1) {
      bioHolding = false;
      bioPad.classList.remove("holding");
      state.holdMs = Math.max(state.holdMs, dt);
      state.phase = 2;
      haptic("notify", "success");
      playTone(740, 0.22, "triangle", 0.09);
      setToast("Шаг 1 готов! Теперь потыкай по 3 новогодним подаркам", "good", ICO.ok);
      updateStepsUI();
      return;
    }
    bioRaf = requestAnimationFrame(bioTick);
  }

  bioPad.addEventListener("pointerdown", (e) => {
    if (state.phase !== 1) return;
    e.preventDefault();
    if (bioPad.setPointerCapture) try { bioPad.setPointerCapture(e.pointerId); } catch {}
    bioHolding = true;
    bioStart = Date.now();
    bioPad.classList.add("holding");
    haptic("impact", "medium");
    playTone(360, 0.14, "sine", 0.06);
    bioRaf = requestAnimationFrame(bioTick);
  });

  function releaseBio() {
    if (!bioHolding || state.phase !== 1) return;
    bioHolding = false;
    cancelAnimationFrame(bioRaf);
    bioPad.classList.remove("holding");
    const held = Date.now() - bioStart;
    bioRing.style.strokeDashoffset = "377";
    bioHint.textContent = "ЖМИ И ДЕРЖИ 2.2 СЕК";
    if (held > 180 && held < BIO_MS) {
      triggerGlitch("early_release", "Рано отпустил! Подержи палец на снежинке 2 секунды до конца!", ICO.alarm);
    }
  }
  bioPad.addEventListener("pointerup", releaseBio);
  bioPad.addEventListener("pointercancel", releaseBio);

  // Phase 2: Festive Gift Catcher (Big crisp transparent sprites, ZERO standard emoji!)
  const radarCanvas = document.getElementById("radar-canvas");
  const rctx = radarCanvas.getContext("2d");
  const radarScoreEl = document.getElementById("radar-score");
  let radarStarted = false, orbs = [], radarAngle = 0;

  function spawnOrbs(rw, rh) {
    orbs = [];
    const goods = ["tangerine", "gift", "tree", "santa"];
    const bads = ["bot", "bug"];
    for (let i = 0; i < 4; i++) {
      orbs.push({
        x: 34 + Math.random() * (rw - 68),
        y: 34 + Math.random() * (rh - 68),
        vx: (Math.random() < 0.5 ? -1 : 1) * (0.75 + Math.random() * 0.7),
        vy: (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.65),
        r: 25,
        sprite: goods[i % goods.length],
        good: true,
      });
    }
    for (let i = 0; i < 2; i++) {
      orbs.push({
        x: 34 + Math.random() * (rw - 68),
        y: 34 + Math.random() * (rh - 68),
        vx: (Math.random() < 0.5 ? -1 : 1) * (0.85 + Math.random() * 0.75),
        vy: (Math.random() < 0.5 ? -1 : 1) * (0.65 + Math.random() * 0.65),
        r: 23,
        sprite: bads[i % bads.length],
        good: false,
      });
    }
  }

  function startRadar() {
    if (radarStarted) return;
    radarStarted = true;
    const rect = radarCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rw = Math.max(250, rect.width || 310);
    const rh = 176;
    radarCanvas.width = rw * dpr;
    radarCanvas.height = rh * dpr;
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    spawnOrbs(rw, rh);

    function rloop() {
      if (state.phase !== 2) return;
      rctx.clearRect(0, 0, rw, rh);
      const cx = rw / 2, cy = rh / 2;
      rctx.strokeStyle = "rgba(248,236,158,0.16)";
      rctx.lineWidth = 1;
      [32, 62, 92].forEach((rad) => {
        rctx.beginPath(); rctx.arc(cx, cy, rad, 0, Math.PI * 2); rctx.stroke();
      });
      radarAngle += 0.028;
      rctx.beginPath();
      rctx.moveTo(cx, cy);
      rctx.lineTo(cx + Math.cos(radarAngle) * 110, cy + Math.sin(radarAngle) * 110);
      rctx.strokeStyle = "rgba(248,236,158,0.38)";
      rctx.stroke();

      for (const o of orbs) {
        o.x += o.vx; o.y += o.vy;
        if (o.x < 28 || o.x > rw - 28) o.vx *= -1;
        if (o.y < 28 || o.y > rh - 28) o.vy *= -1;

        rctx.beginPath();
        rctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        rctx.fillStyle = o.good ? "rgba(248,236,158,0.16)" : "rgba(255,71,108,0.22)";
        rctx.fill();
        rctx.lineWidth = 1.6;
        rctx.strokeStyle = o.good ? "rgba(248,236,158,0.82)" : "rgba(255,71,108,0.9)";
        rctx.stroke();

        const img = SPRITES[o.sprite];
        if (img && img.complete && img.naturalWidth > 0) {
          rctx.drawImage(img, o.x - 18, o.y - 18, 36, 36);
        }
      }
      requestAnimationFrame(rloop);
    }
    requestAnimationFrame(rloop);
  }

  radarCanvas.addEventListener("pointerdown", (e) => {
    if (state.phase !== 2) return;
    const rect = radarCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      if (Math.hypot(o.x - x, o.y - y) <= o.r + 14) {
        if (o.good) {
          state.catches++;
          haptic("impact", "medium");
          playTone(560 + state.catches * 110, 0.14, "sine", 0.08);
          radarScoreEl.textContent = state.catches + " / 3";
          const m = CATCH_MEMES[(state.catches - 1) % CATCH_MEMES.length];
          setToast(m.txt, "good", m.ico);
          o.x = 30 + Math.random() * (rect.width - 60);
          o.y = 30 + Math.random() * (rect.height - 60);
          if (state.catches >= 3) {
            state.phase = 3;
            haptic("notify", "success");
            updateStepsUI();
          }
        } else {
          state.catches = Math.max(0, state.catches - 1);
          radarScoreEl.textContent = state.catches + " / 3";
          triggerGlitch("bug_hit", "Ой, это был красный жук! Лови только подарки, мандарины и ёлки!", ICO.bot);
        }
        return;
      }
    }
  });

  // Phase 3: Gift Gate — supports BOTH smooth drag AND easy tap once 00.0 hits!
  const sliderTrack = document.getElementById("slider-track");
  const sliderFill = document.getElementById("slider-fill");
  const sliderThumb = document.getElementById("slider-thumb");
  let sliding = false, slideStartX = 0, slideMoved = false;

  function setSliderPx(px, maxPx) {
    const clamped = Math.max(0, Math.min(maxPx, px));
    sliderThumb.style.left = (4 + clamped) + "px";
    sliderFill.style.width = (56 + clamped) + "px";
    return clamped / Math.max(1, maxPx);
  }

  function finishSlider() {
    sliding = false;
    const maxPx = Math.max(1, sliderTrack.clientWidth - 56);
    setSliderPx(maxPx, maxPx);
    state.sliderDone = true;
    updateStepsUI();
    completeVerification();
  }

  sliderTrack.addEventListener("pointerdown", (e) => {
    if (state.phase !== 3 || state.verifying) return;
    if (getRemainingSec() > 0.05) {
      triggerGlitch("speedrun", "Не торопись! Дослушай поздравление Деда Мороза до 00.0!", ICO.alarm);
      return;
    }
    sliding = true;
    slideMoved = false;
    slideStartX = e.clientX;
    if (sliderTrack.setPointerCapture) try { sliderTrack.setPointerCapture(e.pointerId); } catch {}
    haptic("impact", "light");
  });

  sliderTrack.addEventListener("pointermove", (e) => {
    if (!sliding || state.phase !== 3) return;
    const dx = e.clientX - slideStartX;
    if (Math.abs(dx) > 8) slideMoved = true;
    const maxPx = sliderTrack.clientWidth - 56;
    if (setSliderPx(dx, maxPx) >= 0.80) {
      finishSlider();
    }
  });

  function endSlide() {
    if (!sliding) return;
    if (!slideMoved && getRemainingSec() <= 0.05 && state.powSolved) {
      // Friendly single-tap unlock once countdown finished!
      finishSlider();
      return;
    }
    sliding = false;
    setSliderPx(0, 1);
  }
  sliderTrack.addEventListener("pointerup", endSlide);
  sliderTrack.addEventListener("pointercancel", endSlide);

  async function completeVerification() {
    if (state.verifying) return;
    state.verifying = true;
    haptic("notify", "success");
    setToast("Открываем твой новогодний подарок...", "good", ICO.gift);
    let tries = 0;
    while (!state.powSolved && tries < 60) {
      await new Promise((r) => setTimeout(r, 150));
      tries++;
    }
    try {
      const res = await api("/api/captcha/verify", {
        nonce: state.session.nonce,
        powNonce: state.powNonce,
        telemetry: {
          holdMs: state.holdMs,
          catches: state.catches,
          pointerEvents: state.pointerEvents,
          sliderDone: true,
          interrupts: state.interrupts,
        },
      });
      if (res.status === "too_early") {
        state.verifying = false;
        state.sliderDone = false;
        setSliderPx(0, 1);
        triggerGlitch("speedrun", "Подожди ещё " + res.remainingSec + " сек — куранты ещё бьют!", ICO.alarm);
        return;
      }
      if (res.giveawayStats) updateGiveawayStats(res.giveawayStats);
      if (res.status === "ok" && res.claim) {
        state.running = false;
        spawnFireworks();
        playTone(880, 0.35, "triangle", 0.1);
        setTimeout(() => renderGift(res.claim), 360);
        return;
      }
      if (res.status === "empty") {
        state.running = false;
        showEmptyScreen(res);
        return;
      }
      state.verifying = false;
      state.sliderDone = false;
      setSliderPx(0, 1);
      if (res.status === "bad_pow" && state.session) {
        state.powSolved = false;
        solvePoW(state.session.powSalt, state.session.powDifficulty);
        setToast("Секундочку, повторяем проверку — нажми бегунок ещё раз!", "fail", ICO.alarm);
      } else {
        setToast("Сессия обновилась — открываем заново...", "fail", ICO.alarm);
        state.running = false;
        setTimeout(() => { showView("ready"); initSession(); }, 1100);
      }
    } catch {
      state.verifying = false;
      state.sliderDone = false;
      setToast("Сбой связи — потяни или нажми ещё раз", "fail", ICO.alarm);
      setSliderPx(0, 1);
    }
  }

  function renderGift(claim) {
    state.claim = claim;
    greetAudio.pause();
    document.getElementById("gift-link").textContent = claim.link;
    document.getElementById("st-1").className = "card on";
    document.getElementById("st-2").className = "card on";
    document.getElementById("st-3").className = "card on";
    showView("gift");
  }

  document.getElementById("btn-open").addEventListener("click", () => {
    if (!state.claim) return;
    haptic("impact", "light");
    if (tg && tg.openLink) tg.openLink(state.claim.link);
    else window.open(state.claim.link, "_blank", "noopener");
  });

  document.getElementById("btn-copy").addEventListener("click", async () => {
    if (!state.claim) return;
    haptic("impact", "light");
    const st = document.getElementById("gift-status");
    st.classList.remove("hidden");
    try {
      await navigator.clipboard.writeText(state.claim.link);
      st.className = "meme-toast good";
      st.textContent = "Ссылка скопирована!";
    } catch {
      st.className = "meme-toast";
      st.textContent = "Выдели ссылку выше";
    }
  });

  document.getElementById("btn-replay").addEventListener("click", () => {
    haptic("impact", "medium");
    resetCaptchaRun();
    document.getElementById("st-1").className = "card active";
    document.getElementById("st-2").className = "card";
    document.getElementById("st-3").className = "card";
    showView("ready");
    initSession(true);
  });

  document.getElementById("btn-empty-replay").addEventListener("click", () => {
    haptic("impact", "medium");
    emptyAudio.pause();
    resetCaptchaRun();
    document.getElementById("st-1").className = "card active";
    document.getElementById("st-2").className = "card";
    document.getElementById("st-3").className = "card";
    showView("ready");
    initSession(true);
  });

  document.getElementById("btn-empty-wheel").addEventListener("click", () => {
    emptyAudio.pause();
    state.prevView = "empty";
    openWheelView();
  });

  // ---------- NEW YEAR 2027 FORTUNE WHEEL (NIGHTWARD EDITION) ----------
  const WHEEL_ITEMS = [
    { label: "ДЖЕКПОТ", sub: "GPT Астры · 3д", bg: "#f8ec9e", fg: "#141123", jackpot: true },
    { label: "0 галлюцинаций", sub: "ИИ-2027", bg: "#1c1336", fg: "#f6f5fc" },
    { label: "Безлимит токенов", sub: "Удача", bg: "#2e1022", fg: "#f8ec9e" },
    { label: "Код без багов", sub: "Деплой", bg: "#16112b", fg: "#a9a5f3" },
    { label: "ПРИЗ · АККАУНТ", sub: "1 на 2000", bg: "#a9a5f3", fg: "#141123", special: true },
    { label: "+999 промпт", sub: "Оверклок", bg: "#1c1336", fg: "#f8ec9e" },
    { label: "Нет 429!", sub: "VIP-2027", bg: "#2f1125", fg: "#f6f5fc" },
    { label: "Нейро-Мандарин", sub: "Редкий", bg: "#16112b", fg: "#a9a5f3" },
  ];

  const LOCAL_FALLBACK_WISHES = [
    { index: 1, badge: "ИИ-Пожелание", title: "Ноль галлюцинаций в 2027!", text: "Пусть в 2027-м ни одна нейросеть не галлюцинирует на твоих задачах, а промпты заходят с первого раза!" },
    { index: 2, badge: "Новогодний буст", title: "Безлимит токенов на удачу!", text: "Желаю безлимитных токенов на удачу, ноль лимитов на доход и высокого FPS утром 1 января!" },
    { index: 3, badge: "Магия Деда Мороза", title: "Сборка с первого раза!", text: "Пусть всё билдится с первого тыка, а единственным красным цветом в году будут гирлянды!" },
    { index: 5, badge: "ИИ-Прогноз 2027", title: "+999 к силе промптов!", text: "Нейросеть Деда Мороза прогнала твой 2027-й: в этом году всё получится с запасом и без откатов!" },
    { index: 6, badge: "VIP Пропуск", title: "Иммунитет к ошибке 429!", text: "Никаких лимитов и «попробуйте позже» — все нужные двери в 2027-м открываются с первой попытки!" },
    { index: 7, badge: "Редкий дроп", title: "Поймал Нейро-Мандарин!", text: "Нервы как титан, сон как у кота у батареи, а идеи приносят реальный кэш!" },
  ];

  function updateWheelCounters(ws) {
    if (!ws) return;
    if (ws.totalSpins != null) {
      document.getElementById("ws-total").textContent = String(ws.totalSpins);
      const gs = document.getElementById("g-spins");
      if (gs) gs.textContent = String(ws.totalSpins);
    }
    if (ws.userSpins != null) document.getElementById("ws-mine").textContent = String(ws.userSpins);
    if (ws.wheelStockCount != null) document.getElementById("ws-left").textContent = ws.wheelStockCount + " / 4";
    if (ws.issuedTotal != null) updateGiveawayStats({ issuedTotal: ws.issuedTotal });
  }

  let wheelWonUrl = "";
  document.getElementById("btn-wr-open").addEventListener("click", () => {
    if (!wheelWonUrl) return;
    haptic("impact", "light");
    if (tg && tg.openLink) tg.openLink(wheelWonUrl);
    else window.open(wheelWonUrl, "_blank", "noopener");
  });

  const wheelCanvas = document.getElementById("wheel-canvas");
  const wctx = wheelCanvas.getContext("2d");
  const wheelPin = document.getElementById("wheel-pin");
  const wheelRes = document.getElementById("wheel-result");
  const btnSpin = document.getElementById("btn-spin");
  const btnSpinTxt = document.getElementById("btn-spin-txt");
  let ledPhase = 0;

  function drawWheel(angleRad) {
    const size = 600, cx = 300, cy = 300, R = 272;
    const n = WHEEL_ITEMS.length;
    const arc = (Math.PI * 2) / n;
    wctx.clearRect(0, 0, size, size);

    // Outer metallic champagne-gold rim
    const rimGrad = wctx.createRadialGradient(cx, cy, R - 8, cx, cy, R + 22);
    rimGrad.addColorStop(0, "#24193f");
    rimGrad.addColorStop(0.65, "#100c20");
    rimGrad.addColorStop(0.92, "#f8ec9e");
    rimGrad.addColorStop(1, "#a9a5f3");
    wctx.beginPath();
    wctx.arc(cx, cy, R + 20, 0, Math.PI * 2);
    wctx.fillStyle = rimGrad;
    wctx.fill();

    // 24 festive LED bulbs around the bezel
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const bx = cx + Math.cos(a) * (R + 10);
      const by = cy + Math.sin(a) * (R + 10);
      const lit = (i + ledPhase) % 2 === 0;
      wctx.beginPath();
      wctx.arc(bx, by, lit ? 5.2 : 3.6, 0, Math.PI * 2);
      wctx.fillStyle = i % 3 === 0 ? "#f8ec9e" : i % 3 === 1 ? "#ff476c" : "#a9a5f3";
      wctx.globalAlpha = lit ? 1 : 0.35;
      wctx.fill();
      wctx.globalAlpha = 1;
    }

    // Rotate slices (sector i centered at angleRad + i*arc - PI/2)
    wctx.save();
    wctx.translate(cx, cy);
    wctx.rotate(angleRad - Math.PI / 2);

    for (let i = 0; i < n; i++) {
      const it = WHEEL_ITEMS[i];
      const a0 = i * arc - arc / 2;
      const a1 = a0 + arc;
      wctx.beginPath();
      wctx.moveTo(0, 0);
      wctx.arc(0, 0, R - 2, a0, a1);
      wctx.closePath();
      if (it.jackpot) {
        const jg = wctx.createRadialGradient(0, 0, 30, 0, 0, R);
        jg.addColorStop(0, "#fff8cb");
        jg.addColorStop(0.55, "#f8ec9e");
        jg.addColorStop(1, "#e2c35a");
        wctx.fillStyle = jg;
      } else if (it.special) {
        const sg = wctx.createRadialGradient(0, 0, 30, 0, 0, R);
        sg.addColorStop(0, "#dcd9ff");
        sg.addColorStop(0.6, "#a9a5f3");
        sg.addColorStop(1, "#7c75dc");
        wctx.fillStyle = sg;
      } else {
        wctx.fillStyle = it.bg;
      }
      wctx.fill();
      wctx.lineWidth = (it.jackpot || it.special) ? 3.5 : 2;
      wctx.strokeStyle = it.jackpot ? "#ff476c" : it.special ? "#f8ec9e" : "rgba(248,236,158,0.48)";
      wctx.stroke();

      // Label text along radial ray (generous inner margin from center hub)
      wctx.save();
      wctx.rotate(i * arc);
      wctx.textAlign = "right";
      wctx.fillStyle = it.fg;
      wctx.font = (it.jackpot || it.special) ? "800 18.5px Inter, sans-serif" : "700 16.5px Inter, sans-serif";
      wctx.fillText(it.label, R - 20, -2);
      wctx.font = (it.jackpot || it.special) ? "700 13.5px Inter, sans-serif" : "500 12.5px Inter, sans-serif";
      wctx.globalAlpha = (it.jackpot || it.special) ? 0.92 : 0.72;
      wctx.fillText(it.sub, R - 20, 16);
      wctx.globalAlpha = 1;
      wctx.restore();
    }
    wctx.restore();
  }

  function openWheelView() {
    haptic("impact", "light");
    showView("wheel");
    drawWheel(state.wheelAngle);
  }

  document.getElementById("btn-open-wheel-1").addEventListener("click", openWheelView);
  document.getElementById("btn-open-wheel-2").addEventListener("click", () => {
    state.prevView = "gift";
    openWheelView();
  });
  document.getElementById("btn-wheel-back").addEventListener("click", () => {
    haptic("impact", "light");
    if (state.prevView === "gift" && state.claim) renderGift(state.claim);
    else if (state.prevView === "empty") showView("empty");
    else showView("ready");
  });
  document.getElementById("btn-jackpot-dm").addEventListener("click", () => {
    haptic("impact", "medium");
    if (tg && tg.openTelegramLink) tg.openTelegramLink(state.contactUrl);
    else window.open(state.contactUrl, "_blank", "noopener");
  });

  async function spinWheel() {
    if (state.wheelSpinning) return;
    state.wheelSpinning = true;
    btnSpin.disabled = true;
    btnSpinTxt.textContent = "Крутится колесо...";
    wheelRes.classList.add("hidden");
    haptic("impact", "medium");

    let outcome = null;
    try {
      const r = await api("/api/wheel/spin", { lastIndex: state.wheelLastIndex });
      if (r && r.ok) outcome = r;
    } catch {}
    if (!outcome) {
      const pool = LOCAL_FALLBACK_WISHES.filter((w) => w.index !== state.wheelLastIndex);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      outcome = { sectorIndex: pick.index, badge: pick.badge, title: pick.title, text: pick.text, isJackpot: false };
    }

    const n = WHEEL_ITEMS.length;
    const arc = (Math.PI * 2) / n;
    // Target rotation so sector `sectorIndex` lands directly under top pointer (angle = 0)
    const targetMod = ((-outcome.sectorIndex * arc) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    // Add dramatic edge offset if adjacent to Jackpot (teasingly close to golden peg!)
    let jitter = (Math.random() - 0.5) * arc * 0.42;
    if (outcome.sectorIndex === 1) jitter = arc * 0.34;
    if (outcome.sectorIndex === 7) jitter = -arc * 0.34;

    const startAngle = state.wheelAngle;
    const curMod = ((startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const delta = ((targetMod + jitter - curMod) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const totalSpin = Math.PI * 2 * (6 + Math.floor(Math.random() * 2)) + delta;
    const durMs = 4100;
    const t0 = performance.now();
    let lastPeg = Math.floor(startAngle / arc);

    function animWheel(now) {
      const u = Math.min(1, (now - t0) / durMs);
      // Cubic-quartic ease-out for thrilling slow crawl past the Jackpot wedge!
      const eased = 1 - Math.pow(1 - u, 4);
      state.wheelAngle = startAngle + totalSpin * eased;
      const curPeg = Math.floor((state.wheelAngle + arc / 2) / arc);
      if (curPeg !== lastPeg) {
        lastPeg = curPeg;
        ledPhase = (ledPhase + 1) % 2;
        wheelPin.classList.add("kick");
        setTimeout(() => wheelPin.classList.remove("kick"), 55);
        playTone(420 + (1 - u) * 260, 0.045, "triangle", 0.055);
        if (u > 0.72) haptic("impact", "light");
      }
      drawWheel(state.wheelAngle);

      if (u < 1) {
        requestAnimationFrame(animWheel);
      } else {
        state.wheelSpinning = false;
        state.wheelLastIndex = outcome.sectorIndex;
        btnSpin.disabled = false;
        btnSpinTxt.textContent = "Крутануть ещё раз";
        updateWheelCounters(outcome);
        const isBig = Boolean(outcome.isJackpot || outcome.wonLink);
        wheelRes.className = "wheel-res" + (isBig ? " jackpot" : "");
        document.getElementById("wr-badge").textContent = outcome.badge;
        document.getElementById("wr-title").textContent = outcome.title;
        document.getElementById("wr-text").textContent = outcome.text;
        const accBox = document.getElementById("wr-account-box");
        if (outcome.wonLink) {
          wheelWonUrl = outcome.wonLink;
          document.getElementById("wr-account-link").textContent = outcome.wonLink;
          accBox.classList.remove("hidden");
        } else {
          accBox.classList.add("hidden");
        }
        document.getElementById("wr-jackpot-cta").classList.toggle("hidden", !outcome.isJackpot);
        wheelRes.classList.remove("hidden");
        haptic("notify", "success");
        playTone(isBig ? 1040 : 720, 0.28, "triangle", 0.09);
        spawnFireworks();
      }
    }
    requestAnimationFrame(animWheel);
  }

  btnSpin.addEventListener("click", spinWheel);
  document.getElementById("wheel-hub").addEventListener("click", spinWheel);
  drawWheel(0);

  // Live Snow + Fireworks + Nightward Marquee Loop
  const fx = document.getElementById("fx-canvas");
  const fctx = fx.getContext("2d");
  let W = 0, H = 0, flakes = [], sparks = [];

  function resizeFx() {
    const r = nwStage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(300, r.width);
    H = Math.max(460, r.height);
    fx.width = W * dpr;
    fx.height = H * dpr;
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!flakes.length) {
      for (let i = 0; i < 48; i++) {
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.1 + Math.random() * 2.2,
          vy: 0.4 + Math.random() * 0.9,
          vx: (Math.random() - 0.5) * 0.4,
          a: 0.22 + Math.random() * 0.52,
          c: i % 4 === 0 ? "248,236,158" : i % 6 === 0 ? "255,71,108" : "246,245,252",
        });
      }
    }
  }

  function spawnFireworks() {
    for (let b = 0; b < 3; b++) {
      const bx = W * (0.25 + b * 0.25);
      const by = H * (0.25 + (b % 2) * 0.14);
      for (let i = 0; i < 36; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 5.2;
        sparks.push({
          x: bx, y: by,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.1,
          life: 1,
          r: 2 + Math.random() * 2.4,
          color: i % 3 === 0 ? "#f8ec9e" : i % 3 === 1 ? "#ff476c" : "#a9a5f3",
        });
      }
    }
  }

  let lastFrame = performance.now();
  function fxLoop(now) {
    const dt = Math.min(now - lastFrame, 80);
    lastFrame = now;
    if (trackW > 0) {
      trackX -= 42 * (dt / 1000);
      if (trackX <= -trackW) trackX += trackW;
      trackEl.style.transform = "translate3d(" + trackX.toFixed(1) + "px,0,0)";
    }

    fctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.y += f.vy; f.x += f.vx;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      if (f.x < -4) f.x = W + 4;
      if (f.x > W + 4) f.x = -4;
      fctx.beginPath();
      fctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      fctx.fillStyle = "rgba(" + f.c + "," + f.a + ")";
      fctx.fill();
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.08; s.life -= 0.018;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      fctx.globalAlpha = s.life;
      fctx.fillStyle = s.color;
      fctx.beginPath();
      fctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      fctx.fill();
      fctx.globalAlpha = 1;
    }
    requestAnimationFrame(fxLoop);
  }

  window.addEventListener("resize", resizeFx);
  resizeFx();
  requestAnimationFrame(fxLoop);
  if (startOnWheel) openWheelView();
  initSession();
})();
