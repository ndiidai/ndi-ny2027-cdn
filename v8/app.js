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
    crown: CDN + "/media/packs/em_clean_10_jackpot_crown.png",
    wheel: CDN + "/media/packs/em_clean_11_fortune_wheel.png",
    champagne: CDN + "/media/packs/em_clean_12_champagne.png",
    bell: CDN + "/media/packs/em_clean_13_bell_jingle.png",
    brain: CDN + "/media/packs/em_clean_14_ai_brain_crystal.png",
    scroll: CDN + "/media/packs/em_clean_15_copy_scroll.png",
    shield: CDN + "/media/packs/em_clean_16_vip_shield.png",
    wand: CDN + "/media/packs/em_clean_17_prompt_wand.png",
    prize_key: CDN + "/media/packs/em_clean_18_prize_key.png",
    candy: CDN + "/media/packs/em_clean_19_candy_cane.png",
    reindeer: CDN + "/media/packs/em_clean_20_reindeer_cyber.png",
    dm: CDN + "/media/packs/em_clean_21_chat_dm.png",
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
  const wheelAudio = document.getElementById("wheel-audio");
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

  // Preload all Radar + Wheel illustrated sprites + cozy banners (0ms instant reveal!)
  const SPRITES = {};
  [
    "santa", "tangerine", "gift", "tree", "bot", "bug",
    "crown", "brain", "champagne", "bell", "prize_key", "wand", "shield", "wheel", "snow",
  ].forEach((k) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      if (typeof drawWheel === "function") try { drawWheel(state.wheelAngle); } catch {}
    };
    im.src = ICO[k];
    SPRITES[k] = im;
  });
  ["banner_gift_cozy.jpg", "banner_empty_cozy.jpg"].forEach((bn) => {
    const im = new Image();
    im.src = CDN + "/media/" + bn;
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
    lang: "ru",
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
    lastWheelRes: null,
  };

  const I18N = {
    ru: {
      lblLang: "Язык",
      readyCode: "НОВОГОДНЯЯ ПОЧТА · 2027",
      readyVoice: "Дед Мороз",
      h1L1: "С Новым 2027",
      h1L2: "годом!",
      readySub: "25 секунд тёплого поздравления от Деда Мороза и три простых шага — включи звук и жми на кнопку ниже!",
      readySubReplay: "Слушай новое поздравление Деда Мороза или крути Колесо 2027 — твой подарок всегда на месте!",
      readyPrep: "Готовим открытку...",
      btnStart: "Начать · забрать подарок",
      btnStartReplay: "Послушать поздравление",
      btnWheel1: "Колесо Нового года · Ивент",
      btnMyGift: "Мой подарок",
      btnRetry: "Попробовать ещё раз",
      lblIssued: "Выдано подарков:",
      lblRemain: "Осталось:",
      lblSpins: "Круток колеса:",
      wEyebrow: "ИВЕНТ · КОЛЕСО 2027",
      wChip: "Джекпот: GPT Астры (3 дн.)",
      wTitle: "Колесо Нового года",
      wSub: "Крути новогоднее колесо за мемные ИИ-поздравления — каждый 2000-й прокрут дарит 1 из 4 редких аккаунтов!",
      wsTotal: "Всего круток",
      wsMine: "Твои крутки",
      wsLeft: "Призов в колесе",
      hubTag: "КРУТИ",
      btnSpin: "Крутить Колесо 2027",
      btnSpinning: "Крутится колесо...",
      btnSpinAgain: "Крутануть ещё раз",
      btnWheelBack: "К подарку",
      btnWrOpen: "Открыть приз",
      btnJpDm: "Написать @ndiid за джекпотом",
      p1Guide: "<b>Шаг 1 из 3:</b> Нажми на снежинку и держи палец 2 секунды, не отпуская",
      bioHold: "ЖМИ И ДЕРЖИ 2.2 СЕК",
      bioLighting: "Зажигаем огни... ",
      p2Guide: "<b>Шаг 2 из 3:</b> Тыкай по подаркам, мандаринам и ёлкам (нужно 3 шт.) — красных жуков не трогай!",
      lblTap: "ЖМИ",
      lblAvoid: "НЕ ЖМИ",
      p3Guide: "<b>Шаг 3 из 3:</b> Дослушай поздравление до 00.0, потом потяни бегунок вправо (или нажми на него)",
      p3GuideReady: "<b>Готово!</b> Куранты пробили — тяни бегунок вправо (или просто нажми на него)",
      sliderWait: "Ждём бой курантов...",
      sliderReady: "Потяни вправо или нажми →",
      sliderPrefix: "До подарка: ",
      sliderSec: " сек",
      sliderAlmost: "Почти готово...",
      toastStart: "Не сворачивай окно — Дед Мороз поздравляет!",
      toastChime: "Поздравление завершено — открывай подарок!",
      toastStep1: "Шаг 1 готов! Теперь потыкай по 3 новогодним подаркам",
      toastEarly: "Рано отпустил! Подержи палец на снежинке 2 секунды до конца!",
      toastBug: "Ой, это был красный жук! Лови только подарки, мандарины и ёлки!",
      toastSpeed: "Не торопись! Дослушай поздравление Деда Мороза до 00.0!",
      toastTab: "Эй, не убегай с новогодней ёлки!",
      toastUnlocking: "Открываем твой новогодний подарок...",
      toastCopied: "Ссылка скопирована!",
      toastSelectLink: "Выдели ссылку выше",
      intH2: "Куда убежал?!",
      int1: "Дед Мороз ещё не договорил поздравление, а ты уже убежал! Возвращайся за подарком.",
      int2: "Опять убежал! Добавили +3 секунды — дослушай поздравление до конца!",
      btnResume: "Вернуться к поздравлению",
      giftH2: "С Новым 2027!",
      giftNote: "Откройте ссылку выше и нажмите «Получить проверенный аккаунт» — система проверит аккаунт в реальном времени (Live QC) и мгновенно выдаст почту + ссылку Webmail для кода OTP. Для входа из РФ используйте VPN (США/Сингапур).",
      btnOpen: "Открыть подарок",
      btnCopy: "Скопировать",
      btnReplay: "Послушать ещё",
      btnWheel2: "Крутануть Колесо 2027",
      empH2: "С наступающим 2027!",
      empSub: "Подарки этой раздачи уже разобрали — я оповещу тебя о новой раздаче, или можешь написать ndiid.",
      empVtitle: "Голосовое поздравление",
      empVhint: "Нажми, чтобы послушать",
      empVplay: "Идёт поздравление от Деда Мороза...",
      empVagain: "Послушать ещё раз",
      btnContact: "Написать ndiid",
      btnEmpWheel: "Колесо 2027",
      c1t: "Зажги", c1s: "Держи 2с", c1ft: "Готово", c1fs: "Шаг 1",
      c2t: "Поймай", c2s: "3 подарка", c2ft: "Готово", c2fs: "Шаг 2",
      c3t: "Открой", c3s: "Подарок", c3ft: "2027!", c3fs: "Ура",
      marquee: ["С Новым 2027", "Колесо 2027", "Джекпот Астры", "Шампанское", "Куранты", "С Новым годом", "Дед Мороз Live"],
      footer: "от ndiid",
      catches: [
        "Отлично! +1 к новогоднему настроению 2027!",
        "Поймал! Ещё чуть-чуть и подарок твой!",
        "Супер! Все три подарка собраны!",
      ],
      enCaps: null,
    },
    en: {
      lblLang: "Lang",
      readyCode: "NEW YEAR MAIL · 2027",
      readyVoice: "Santa Live",
      h1L1: "Happy New",
      h1L2: "2027!",
      readySub: "25 seconds of warm holiday wishes from Santa and three fun steps — turn on sound and tap below!",
      readySubReplay: "Enjoy another festive greeting from Santa or spin the 2027 Wheel — your gift is always safe here!",
      readyPrep: "Preparing card...",
      btnStart: "Start · Claim Your Gift",
      btnStartReplay: "Replay Greeting",
      btnWheel1: "New Year Wheel · Event",
      btnMyGift: "My Gift",
      btnRetry: "Try again",
      lblIssued: "Gifts claimed:",
      lblRemain: "Left:",
      lblSpins: "Wheel spins:",
      wEyebrow: "EVENT · WHEEL 2027",
      wChip: "Jackpot: Astra GPT (3d)",
      wTitle: "New Year Wheel",
      wSub: "Spin the festive wheel for AI meme wishes — every 2,000th spin unlocks 1 of 4 rare gift accounts!",
      wsTotal: "Total Spins",
      wsMine: "Your Spins",
      wsLeft: "Wheel Prizes",
      hubTag: "SPIN",
      btnSpin: "Spin Wheel 2027",
      btnSpinning: "Spinning wheel...",
      btnSpinAgain: "Spin Again",
      btnWheelBack: "Back to Gift",
      btnWrOpen: "Open Prize",
      btnJpDm: "Message @ndiid for Jackpot",
      p1Guide: "<b>Step 1 of 3:</b> Press and hold the snowflake for 2 seconds without letting go",
      bioHold: "PRESS & HOLD 2.2 SEC",
      bioLighting: "Lighting sparkles... ",
      p2Guide: "<b>Step 2 of 3:</b> Tap 3 festive gifts, tangerines & trees — skip the red bugs!",
      lblTap: "TAP",
      lblAvoid: "AVOID",
      p3Guide: "<b>Step 3 of 3:</b> Listen until 00.0, then slide right (or tap the handle)",
      p3GuideReady: "<b>Ready!</b> Midnight chimes struck — slide right or tap to open your gift!",
      sliderWait: "Waiting for midnight chimes...",
      sliderReady: "Slide right or tap →",
      sliderPrefix: "Gift opens in: ",
      sliderSec: "s",
      sliderAlmost: "Almost ready...",
      toastStart: "Stay right here — Santa is wishing you a Happy 2027!",
      toastChime: "Chimes complete — open your gift!",
      toastStep1: "Step 1 done! Now tap 3 holiday gifts on the radar",
      toastEarly: "Too early! Hold the snowflake for a full 2 seconds!",
      toastBug: "Oops, red bug! Tap only gifts, tangerines & Christmas trees!",
      toastSpeed: "Hold on! Listen to Santa's greeting until 00.0!",
      toastTab: "Hey, don't run off from the Christmas tree!",
      toastUnlocking: "Unwrapping your 2027 gift...",
      toastCopied: "Link copied!",
      toastSelectLink: "Select link above",
      intH2: "Hey, Come Back!",
      int1: "Santa isn't finished yet! Come right back to claim your New Year gift.",
      int2: "You left again! +3 seconds added — stay until the chimes finish!",
      btnResume: "Back to Greeting",
      giftH2: "Happy 2027!",
      giftNote: "Open the link above and click «Get Verified Account» — the system runs Live QC in real time and instantly provides the email + Webmail link for the OTP code. From Russia, use VPN (US/Singapore).",
      btnOpen: "Open Gift",
      btnCopy: "Copy Link",
      btnReplay: "Listen Again",
      btnWheel2: "Spin Wheel 2027",
      empH2: "Happy New 2027!",
      empSub: "All gifts from this drop are claimed — I'll notify you on the next drop, or message ndiid.",
      empVtitle: "Voice Greeting",
      empVhint: "Tap to listen",
      empVplay: "Santa's greeting is playing...",
      empVagain: "Listen again",
      btnContact: "Message ndiid",
      btnEmpWheel: "Wheel 2027",
      c1t: "Spark", c1s: "Hold 2s", c1ft: "Done", c1fs: "Step 1",
      c2t: "Catch", c2s: "3 gifts", c2ft: "Done", c2fs: "Step 2",
      c3t: "Open", c3s: "Your Gift", c3ft: "2027!", c3fs: "Yay",
      marquee: ["Happy 2027", "Wheel 2027", "Astra Jackpot", "Champagne", "Midnight", "New Year", "Santa Live"],
      footer: "by ndiid",
      catches: [
        "Nice! +1 holiday spirit for 2027!",
        "Caught it! Almost ready to unwrap!",
        "Awesome! All 3 holiday gifts collected!",
      ],
      enCaps: [
        { t: 0, text: "«Ho-ho-ho! Happy New Year 2027, my friend! Santa speaking live...»" },
        { t: 6, text: "«As the midnight chimes ring — wishing you warmth and bright wins»" },
        { t: 13, text: "«May every big dream come true effortlessly this year»" },
        { t: 19, text: "«Just a few seconds left — your gift is waiting under the tree!»" },
      ],
    },
  };

  function tr(key) {
    return (I18N[state.lang] || I18N.ru)[key];
  }

  function setElText(id, val) {
    const el = document.getElementById(id);
    if (el && val != null) el.textContent = val;
  }

  function setElHtml(id, val) {
    const el = document.getElementById(id);
    if (el && val != null) el.innerHTML = val;
  }

  function applyLang(lang) {
    state.lang = lang === "en" ? "en" : "ru";
    document.documentElement.lang = state.lang;
    const d = I18N[state.lang];
    setElText("lbl-lang", d.lblLang);
    setElText("h1-l1", d.h1L1);
    setElText("h1-l2", d.h1L2);
    if (state.lang === "en") {
      setElText("ready-code", d.readyCode);
      setElText("ready-voice", d.readyVoice);
      setElText("cap-code", d.readyCode);
      setElText("cap-voice", d.readyVoice);
    } else if (state.session && state.session.scenario) {
      setElText("ready-code", state.session.scenario.codeName);
      setElText("ready-voice", state.session.scenario.voiceLabel);
      setElText("cap-code", state.session.scenario.codeName);
      setElText("cap-voice", state.session.scenario.voiceLabel);
    } else {
      setElText("ready-code", d.readyCode);
      setElText("ready-voice", d.readyVoice);
    }
    setElText("ready-sub", state.isReplay ? d.readySubReplay : d.readySub);
    if (!btnStart.disabled) setElText("btn-start-txt", state.isReplay ? d.btnStartReplay : d.btnStart);
    else setElText("btn-start-txt", d.readyPrep);
    setElText("txt-wheel-1", d.btnWheel1);
    setElText("txt-my-gift", d.btnMyGift);
    setElText("txt-retry", d.btnRetry);
    ["lbl-st-issued", "lbl-ws-issued", "lbl-g-issued"].forEach((id) => setElText(id, d.lblIssued));
    setElText("lbl-st-remain", d.lblRemain);
    setElText("lbl-g-spins", d.lblSpins);
    setElText("w-eyebrow", d.wEyebrow);
    setElText("w-chip-txt", d.wChip);
    setElText("w-title-txt", d.wTitle);
    setElText("w-sub", d.wSub);
    setElText("lbl-ws-total", d.wsTotal);
    setElText("lbl-ws-mine", d.wsMine);
    setElText("lbl-ws-left", d.wsLeft);
    setElText("hub-tag", d.hubTag);
    if (!state.wheelSpinning) setElText("btn-spin-txt", state.wheelLastIndex >= 0 ? d.btnSpinAgain : d.btnSpin);
    else setElText("btn-spin-txt", d.btnSpinning);
    setElText("txt-wheel-back", d.btnWheelBack);
    setElText("wr-acc-note", d.giftNote);
    setElText("txt-wr-open", d.btnWrOpen);
    setElText("txt-jp-dm", d.btnJpDm);
    setElHtml("p1-guide", d.p1Guide);
    setElText("bio-hint", d.bioHold);
    setElHtml("p2-guide", d.p2Guide);
    setElText("lbl-tap", d.lblTap);
    setElText("lbl-avoid", d.lblAvoid);
    setElHtml("gate-guide", d.p3Guide);
    if (document.getElementById("slider-track")?.classList.contains("locked")) setElText("slider-label", d.sliderWait);
    else setElText("slider-label", d.sliderReady);
    setElText("gift-h2", d.giftH2);
    setElText("gift-note", d.giftNote);
    setElText("txt-open", d.btnOpen);
    setElText("txt-copy", d.btnCopy);
    setElText("txt-replay", d.btnReplay);
    setElText("txt-wheel-2", d.btnWheel2);
    setElText("emp-h2", d.empH2);
    setElText("emp-sub", d.empSub);
    setElText("emp-vtitle", d.empVtitle);
    setElText("empty-voice-hint", emptyAudio && !emptyAudio.paused ? d.empVplay : d.empVhint);
    setElText("txt-contact", d.btnContact);
    setElText("txt-emp-replay", d.btnReplay);
    setElText("txt-emp-wheel", d.btnEmpWheel);
    setElText("c1-t", d.c1t); setElText("c1-s", d.c1s); setElText("c1-ft", d.c1ft); setElText("c1-fs", d.c1fs);
    setElText("c2-t", d.c2t); setElText("c2-s", d.c2s); setElText("c2-ft", d.c2ft); setElText("c2-fs", d.c2fs);
    setElText("c3-t", d.c3t); setElText("c3-s", d.c3s); setElText("c3-ft", d.c3ft); setElText("c3-fs", d.c3fs);
    setElText("nw-footer", d.footer);
    setElText("int-h2", d.intH2);
    setElText("btn-resume-txt", d.btnResume);
    document.querySelectorAll("#nw-track .logo-card").forEach((card) => {
      const idx = parseInt(card.getAttribute("data-mq") || "0", 10);
      const sp = card.querySelector("span");
      if (sp && d.marquee[idx]) sp.textContent = d.marquee[idx];
    });
    if (typeof measureTrack === "function") setTimeout(measureTrack, 20);
    if (typeof drawWheel === "function") try { drawWheel(state.wheelAngle); } catch {}
    if (state.lastWheelRes && typeof renderWheelResultText === "function") renderWheelResultText(state.lastWheelRes);
  }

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

  // ---------- JUICY FESTIVE NEW YEAR 2027 ASMR ACOUSTIC FOLEY ENGINE (ZERO HARSH BUZZ) ----------
  const HolidayAudio = (() => {
    let ctx = null;
    let masterComp = null;
    let dryBus = null;
    let wetBus = null;
    let whiteBuf = null;
    let pinkBuf = null;
    let activeVoices = 0;
    let activeVoiceSrc = null;
    const voiceCache = new Map();
    const MAX_VOICES = 14;

    function jitter(span) {
      return 1 + (Math.random() * 2 - 1) * (span || 0.06);
    }

    function ensure() {
      if (state.muted) return null;
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();

          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -12;
          comp.knee.value = 18;
          comp.ratio.value = 4;
          comp.attack.value = 0.004;
          comp.release.value = 0.16;
          masterComp = comp;

          const master = ctx.createGain();
          master.gain.value = 0.92;
          comp.connect(master);
          master.connect(ctx.destination);

          dryBus = ctx.createGain();
          dryBus.gain.value = 0.88;
          dryBus.connect(comp);

          // Warm winter-hall stereo convolution reverb (silky, zero metallic ring)
          const sr = ctx.sampleRate;
          const irLen = Math.floor(sr * 1.15);
          const ir = ctx.createBuffer(2, irLen, sr);
          for (let ch = 0; ch < 2; ch++) {
            const d = ir.getChannelData(ch);
            let lp = 0;
            for (let i = 0; i < irLen; i++) {
              const env = Math.pow(1 - i / irLen, 2.7);
              const n = (Math.random() * 2 - 1) * env;
              lp = lp * 0.62 + n * 0.38;
              d[i] = lp;
            }
          }
          const conv = ctx.createConvolver();
          conv.buffer = ir;
          wetBus = ctx.createGain();
          wetBus.gain.value = 0.32;
          wetBus.connect(conv);
          conv.connect(comp);

          // Pre-generate 1.5s white + pink noise buffers for crisp sleigh bells, fizz & crackles
          const nLen = Math.floor(sr * 1.5);
          whiteBuf = ctx.createBuffer(1, nLen, sr);
          pinkBuf = ctx.createBuffer(1, nLen, sr);
          const wd = whiteBuf.getChannelData(0);
          const pd = pinkBuf.getChannelData(0);
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
          for (let i = 0; i < nLen; i++) {
            const w = Math.random() * 2 - 1;
            wd[i] = w;
            b0 = 0.99886 * b0 + w * 0.0555179;
            b1 = 0.99332 * b1 + w * 0.0750759;
            b2 = 0.96900 * b2 + w * 0.1538520;
            b3 = 0.86650 * b3 + w * 0.3104856;
            b4 = 0.55000 * b4 + w * 0.5329522;
            b5 = -0.7616 * b5 - w * 0.0168980;
            pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
            b6 = w * 0.115926;
          }
        }
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx;
      } catch {
        return null;
      }
    }

    function claimVoice(durSec) {
      if (activeVoices >= MAX_VOICES) return false;
      activeVoices++;
      setTimeout(() => { activeVoices = Math.max(0, activeVoices - 1); }, Math.max(40, durSec * 1000 + 30));
      return true;
    }

    function noiseBurst(c, buf, t0, dur, freq, q, vol, type, wetAmt) {
      if (!buf || !claimVoice(dur)) return;
      const src = c.createBufferSource();
      src.buffer = buf;
      const flt = c.createBiquadFilter();
      flt.type = type || "bandpass";
      flt.frequency.setValueAtTime(freq, t0);
      flt.Q.setValueAtTime(q || 2.0, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.006, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(dryBus);
      if (wetAmt && wetBus) {
        const wg = c.createGain();
        wg.gain.value = wetAmt;
        g.connect(wg);
        wg.connect(wetBus);
      }
      const off = Math.random() * Math.max(0.05, buf.duration - dur - 0.05);
      src.start(t0, off, dur + 0.01);
    }

    // Warm crystalline celesta / music-box / tubular bell tone (organic inharmonic partials)
    function bellNote(c, freq, dur, vol, delay, bright) {
      if (!claimVoice(dur)) return;
      const t0 = c.currentTime + (delay || 0);
      const f = freq * jitter(0.006);
      const partials = bright
        ? [[1, 1.0, 1.0], [2.0, 0.34, 0.65], [2.76, 0.24, 0.42], [5.4, 0.10, 0.22]]
        : [[1, 1.0, 1.0], [2.0, 0.26, 0.58], [2.76, 0.16, 0.35]];
      for (const [ratio, amp, dMul] of partials) {
        if (f * ratio > 14000) continue;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(f * ratio, t0);
        const pDur = Math.max(0.05, dur * dMul);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol * amp, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + pDur);
        o.connect(g);
        g.connect(dryBus);
        if (wetBus) {
          const wg = c.createGain();
          wg.gain.value = 0.55;
          g.connect(wg);
          wg.connect(wetBus);
        }
        o.start(t0);
        o.stop(t0 + pDur + 0.02);
      }
    }

    // Warm mahogany / kalimba wooden body knock + crisp transient snap
    function woodTap(c, baseFreq, dur, vol, delay, snapHz) {
      if (!claimVoice(dur)) return;
      const t0 = c.currentTime + (delay || 0);
      const f = baseFreq * jitter(0.06);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(55, f * 0.54), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(dryBus);
      if (wetBus) {
        const wg = c.createGain();
        wg.gain.value = 0.25;
        g.connect(wg);
        wg.connect(wetBus);
      }
      o.start(t0);
      o.stop(t0 + dur + 0.015);
      noiseBurst(c, whiteBuf, t0, 0.016, (snapHz || 2200) * jitter(0.08), 2.6, vol * 0.65, "bandpass", 0.25);
    }

    // Festive brass sleigh-bell shake (shimmering metallic grains + high bell sparkles)
    function sleighShake(c, dur, vol, delay, grains) {
      const t0 = c.currentTime + (delay || 0);
      const cnt = grains || 5;
      for (let i = 0; i < cnt; i++) {
        const dt = i * (dur / cnt) * (0.75 + Math.random() * 0.45);
        const f = (5400 + i * 780) * jitter(0.09);
        noiseBurst(c, whiteBuf, t0 + dt, 0.055 + Math.random() * 0.04, f, 4.5, vol * (0.7 + Math.random() * 0.3), "bandpass", 0.65);
      }
      bellNote(c, 3136, 0.22, vol * 0.22, delay || 0, true);
      bellNote(c, 4186, 0.18, vol * 0.16, (delay || 0) + 0.03, true);
    }

    // Silky winter-air silk whoosh (pink noise sweep, zero harsh sci-fi laser)
    function airWhoosh(c, fStart, fPeak, fEnd, dur, vol, delay) {
      if (!pinkBuf || !claimVoice(dur)) return;
      const t0 = c.currentTime + (delay || 0);
      const src = c.createBufferSource();
      src.buffer = pinkBuf;
      const flt = c.createBiquadFilter();
      flt.type = "bandpass";
      flt.Q.setValueAtTime(1.5, t0);
      flt.frequency.setValueAtTime(fStart, t0);
      flt.frequency.exponentialRampToValueAtTime(fPeak, t0 + dur * 0.42);
      flt.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(dryBus);
      if (wetBus) {
        const wg = c.createGain();
        wg.gain.value = 0.55;
        g.connect(wg);
        wg.connect(wetBus);
      }
      src.start(t0, Math.random() * 0.3, dur + 0.02);
    }

    // Juicy New Year Champagne Cork POP + sparkling fizzy bubble crackle!
    function champagnePop(c, delay) {
      const t0 = c.currentTime + (delay || 0);
      // Hollow cork thump + pop snap
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(165, t0);
      o.frequency.exponentialRampToValueAtTime(48, t0 + 0.08);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.32, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);
      o.connect(g);
      g.connect(dryBus);
      o.start(t0);
      o.stop(t0 + 0.11);

      noiseBurst(c, whiteBuf, t0 + 0.004, 0.028, 1950, 1.8, 0.28, "bandpass", 0.55);
      // Sparkling foam fizz + micro bubble pops
      noiseBurst(c, whiteBuf, t0 + 0.025, 0.48, 5200, 0.9, 0.085, "highpass", 0.65);
      for (let i = 0; i < 8; i++) {
        const bt = t0 + 0.05 + i * 0.045 + Math.random() * 0.03;
        noiseBurst(c, whiteBuf, bt, 0.015, 3400 + Math.random() * 4400, 5.5, 0.09, "bandpass", 0.4);
      }
    }

    // Festive distant firework burst + glittering sparkle crackle
    function fireworkBurst(c, delay) {
      const t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(110 * jitter(0.1), t0);
      o.frequency.exponentialRampToValueAtTime(34, t0 + 0.16);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.22, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);
      o.connect(g);
      g.connect(dryBus);
      if (wetBus) g.connect(wetBus);
      o.start(t0);
      o.stop(t0 + 0.21);

      noiseBurst(c, pinkBuf, t0, 0.18, 520, 0.9, 0.16, "lowpass", 0.7);
      for (let i = 0; i < 9; i++) {
        const ct = t0 + 0.04 + i * 0.038 + Math.random() * 0.04;
        noiseBurst(c, whiteBuf, ct, 0.022, 4200 + Math.random() * 4800, 6.0, 0.095, "bandpass", 0.8);
      }
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && ctx && ctx.state === "running") {
        ctx.suspend().catch(() => {});
      }
    });

    const LYDIAN = [523.25, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, 1046.5];

    return {
      unlock() {
        ensure();
      },
      click() {
        const c = ensure();
        if (!c) return;
        woodTap(c, 540, 0.038, 0.10, 0, 2600);
        bellNote(c, 1567.98, 0.11, 0.055, 0.005, true);
      },
      startMagic() {
        const c = ensure();
        if (!c) return;
        airWhoosh(c, 260, 1450, 520, 0.42, 0.14, 0);
        sleighShake(c, 0.34, 0.11, 0.03, 6);
        [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((f, idx) => {
          bellNote(c, f, 0.52, 0.11 - idx * 0.008, idx * 0.052, true);
        });
      },
      crystalStart() {
        const c = ensure();
        if (!c) return;
        noiseBurst(c, whiteBuf, c.currentTime, 0.022, 5800, 3.8, 0.12, "bandpass", 0.5);
        bellNote(c, 523.25, 0.28, 0.11, 0, true);
      },
      crystalTick(stepIdx) {
        const c = ensure();
        if (!c) return;
        const note = LYDIAN[Math.min(LYDIAN.length - 1, Math.max(0, stepIdx))];
        noiseBurst(c, whiteBuf, c.currentTime, 0.018, 4800 + stepIdx * 420, 4.5, 0.085, "bandpass", 0.55);
        bellNote(c, note, 0.26, 0.085, 0, true);
      },
      phaseDone(stage) {
        const c = ensure();
        if (!c) return;
        const chord = stage === 2 ? [659.25, 880.0, 1046.5, 1318.5] : [587.33, 739.99, 880.0, 1174.66];
        chord.forEach((f, i) => bellNote(c, f, 0.55, 0.12, i * 0.045, true));
        sleighShake(c, 0.30, 0.12, 0.02, 5);
      },
      giftCatch(combo) {
        const c = ensure();
        if (!c) return;
        const idx = Math.max(0, Math.min(2, (combo || 1) - 1));
        const base = [523.25, 659.25, 783.99][idx];
        // Juicy tangerine/gift pop + crisp fruit snap + warm kalimba & celesta sparkle
        noiseBurst(c, whiteBuf, c.currentTime, 0.020, 3100 * jitter(0.08), 2.4, 0.14, "bandpass", 0.35);
        woodTap(c, base * 0.85, 0.07, 0.16, 0.008, 2500);
        bellNote(c, base, 0.36, 0.13, 0.012, true);
        bellNote(c, base * 1.5, 0.32, 0.09, 0.055, true);
        sleighShake(c, 0.16, 0.085, 0.02, 3);
      },
      bugBonk() {
        const c = ensure();
        if (!c) return;
        // Cozy hollow bamboo double-bonk + muffled snow thud (ZERO harsh electronic buzz!)
        woodTap(c, 245, 0.095, 0.22, 0, 920);
        woodTap(c, 185, 0.11, 0.20, 0.068, 740);
        noiseBurst(c, pinkBuf, c.currentTime, 0.11, 340, 1.1, 0.15, "lowpass", 0.3);
      },
      modalAlert() {
        const c = ensure();
        if (!c) return;
        sleighShake(c, 0.24, 0.11, 0, 4);
        bellNote(c, 440, 0.48, 0.12, 0.02, false);
        bellNote(c, 349.23, 0.56, 0.11, 0.14, false);
      },
      chimesReady() {
        const c = ensure();
        if (!c) return;
        // Rich midnight Kremlin tubular bells + shimmering snow glockenspiel
        [261.63, 392.0, 523.25, 659.25].forEach((f, i) => {
          bellNote(c, f, 1.05, 0.12, i * 0.095, true);
        });
        sleighShake(c, 0.38, 0.11, 0.18, 6);
      },
      sliderTick(stepIdx) {
        const c = ensure();
        if (!c) return;
        const note = LYDIAN[Math.min(LYDIAN.length - 1, Math.max(0, stepIdx))];
        woodTap(c, 440 + stepIdx * 55, 0.035, 0.09, 0, 2400);
        bellNote(c, note * 1.5, 0.14, 0.065, 0, true);
      },
      giftUnlock() {
        const c = ensure();
        if (!c) return;
        champagnePop(c, 0);
        sleighShake(c, 0.50, 0.14, 0.06, 8);
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
          bellNote(c, f, 0.92, 0.13 - i * 0.008, 0.08 + i * 0.065, true);
        });
        fireworkBurst(c, 0.22);
        fireworkBurst(c, 0.58);
      },
      wheelLaunch() {
        const c = ensure();
        if (!c) return;
        woodTap(c, 340, 0.065, 0.20, 0, 1850);
        airWhoosh(c, 190, 980, 320, 0.44, 0.16, 0.01);
        sleighShake(c, 0.34, 0.12, 0.02, 6);
      },
      wheelPeg(u, sectorIdx) {
        const c = ensure();
        if (!c) return;
        // Juicy mahogany wheel-flapper peg click (velocity-weighted + organic jitter)
        const speed = 1 - Math.min(1, u);
        const woodFreq = 500 + speed * 260;
        const snapHz = 1850 + speed * 1050;
        const vol = 0.15 + (1 - speed) * 0.07; // deeper, juicier clicks as wheel slows down!
        woodTap(c, woodFreq, 0.042, vol, 0, snapHz);

        // Sparkling golden glockenspiel ping whenever Jackpot (0) or Rare Account (4) passes the pin!
        if (sectorIdx === 0) {
          bellNote(c, 2093.0, 0.19, 0.11, 0, true);
        } else if (sectorIdx === 4) {
          bellNote(c, 1567.98, 0.16, 0.085, 0, true);
        } else if (speed > 0.35 && Math.random() < 0.45) {
          noiseBurst(c, whiteBuf, c.currentTime, 0.032, 6800 * jitter(0.1), 5.0, 0.055, "bandpass", 0.5);
        }
      },
      wheelWin(isBig) {
        const c = ensure();
        if (!c) return;
        if (isBig) {
          champagnePop(c, 0);
          sleighShake(c, 0.58, 0.14, 0.04, 9);
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
            bellNote(c, f, 0.85, 0.10, 0.06 + i * 0.055, true);
          });
          fireworkBurst(c, 0.18);
        } else {
          sleighShake(c, 0.32, 0.11, 0, 5);
          [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
            bellNote(c, f, 0.55, 0.085, i * 0.048, true);
          });
          fireworkBurst(c, 0.12);
        }
      },
      stopVoice() {
        try { if (activeVoiceSrc) { activeVoiceSrc.stop(); activeVoiceSrc.disconnect(); } } catch {}
        activeVoiceSrc = null;
        if (wheelAudio) { try { wheelAudio.pause(); } catch {} }
      },
      prefetchVoice(url) {
        if (!url || voiceCache.has(url)) return;
        const p = fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((ab) => {
            if (!ab) return null;
            const c = ensure();
            if (!c) return null;
            return c.decodeAudioData(ab.slice(0));
          })
          .catch(() => null);
        voiceCache.set(url, p);
      },
      async playVoiceUrl(url) {
        if (!url || state.muted) return;
        this.stopVoice();
        window.__wheelVoicePlayed = (window.__wheelVoicePlayed || 0) + 1;
        window.__lastWheelVoiceUrl = url;
        try {
          const c = ensure();
          if (c && masterComp) {
            if (!voiceCache.has(url)) this.prefetchVoice(url);
            const buf = await voiceCache.get(url);
            if (buf && !state.muted) {
              const src = c.createBufferSource();
              src.buffer = buf;
              const vg = c.createGain();
              vg.gain.value = 1.38;
              src.connect(vg);
              vg.connect(masterComp);
              activeVoiceSrc = src;
              src.onended = () => { if (activeVoiceSrc === src) activeVoiceSrc = null; };
              src.start(0);
              return;
            }
          }
        } catch {}
        if (wheelAudio && !state.muted) {
          try {
            wheelAudio.src = url;
            wheelAudio.currentTime = 0;
            wheelAudio.muted = false;
            wheelAudio.play().catch(() => {});
          } catch {}
        }
      },
    };
  })();

  function setToast(text, tone, icoSrc) {
    toastTxt.textContent = text;
    toastIco.src = icoSrc || ICO.mic;
    memeToast.className = "meme-toast" + (tone ? " " + tone : "");
  }

  function triggerGlitch(failKey, toastText, icoSrc) {
    const now = Date.now();
    haptic("notify", "error");
    if (failKey === "tab_switch") HolidayAudio.modalAlert();
    else HolidayAudio.bugBonk();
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

  async function api(path, body, timeoutMs) {
    const ms = timeoutMs || 5500;
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : 0;
      try {
        const resp = await fetch(path, {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": initData },
          body: JSON.stringify(body || {}),
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (timer) clearTimeout(timer);
        return await resp.json();
      } catch (err) {
        if (timer) clearTimeout(timer);
        if (attempt === 1) throw err;
        await new Promise((r) => setTimeout(r, 140));
      }
    }
    throw new Error("api_failed");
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
      interruptText.textContent = state.interrupts === 1 ? tr("int1") : tr("int2");
      interruptModal.classList.remove("hidden");
      triggerGlitch("tab_switch", tr("toastTab"), ICO.alarm);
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

  // Nightward RU/EN full language + video switcher
  const btnRu = document.getElementById("btn-ru");
  const btnEn = document.getElementById("btn-en");
  function setVideoMode(mode) {
    haptic("impact", "light");
    HolidayAudio.click();
    btnRu.setAttribute("aria-pressed", mode === "ru" ? "true" : "false");
    btnEn.setAttribute("aria-pressed", mode === "en" ? "true" : "false");
    applyLang(mode);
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
    if (wheelAudio) wheelAudio.muted = state.muted;
    if (state.muted) HolidayAudio.stopVoice();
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
      hint.textContent = tr("empVplay");
    } else {
      emptyAudio.pause();
      hint.textContent = tr("empVhint");
    }
  });
  emptyAudio.addEventListener("ended", () => {
    document.getElementById("empty-voice-hint").textContent = tr("empVagain");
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

      bgVideo.src = state.lang === "en"
        ? CDN + "/media/video/seedance_dystopia_en.mp4"
        : CDN + "/media/video/seedance_antiutopia_ru.mp4";
      bgVideo.play().catch(() => {});
      greetAudio.src = res.scenario.audioUrl;

      const btnMyGift = document.getElementById("btn-my-gift");
      if (btnMyGift) btnMyGift.classList.toggle("hidden", !(state.isReplay && state.claim));

      btnStart.disabled = false;
      applyLang(state.lang);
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
    if (bioHint) bioHint.textContent = tr("bioHold");
    if (sliderTrack) sliderTrack.classList.add("locked");
    setSliderPx(0, 1);
    const lbl = document.getElementById("slider-label");
    if (lbl) lbl.textContent = tr("sliderWait");
    const guide = document.getElementById("gate-guide");
    if (guide) guide.innerHTML = tr("p3Guide");
    setToast(tr("toastStart"), "", ICO.mic);
  }

  btnStart.addEventListener("click", () => {
    if (!state.session) return;
    haptic("impact", "heavy");
    HolidayAudio.startMagic();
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
      const caps = (state.lang === "en" && I18N.en.enCaps) ? I18N.en.enCaps : (state.session.scenario.captions || []);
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
          label.textContent = tr("sliderReady");
          guide.innerHTML = tr("p3GuideReady");
          if (!chimeDone) {
            chimeDone = true;
            haptic("notify", "success");
            HolidayAudio.chimesReady();
            setToast(tr("toastChime"), "good", ICO.fireworks);
          }
        } else {
          track.classList.add("locked");
          label.textContent = rem > 0.05 ? tr("sliderPrefix") + rem.toFixed(1) + tr("sliderSec") : tr("sliderAlmost");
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
  let bioHolding = false, bioStart = 0, bioRaf = 0, lastCrystalStep = -1;

  function bioTick() {
    if (!bioHolding || state.phase !== 1) return;
    const dt = Date.now() - bioStart;
    const p = Math.min(1, dt / BIO_MS);
    bioRing.style.strokeDashoffset = String(377 * (1 - p));
    bioHint.textContent = tr("bioLighting") + Math.round(p * 100) + "%";
    const cStep = Math.floor(p * 7.5);
    if (cStep > lastCrystalStep && cStep < 8) {
      lastCrystalStep = cStep;
      HolidayAudio.crystalTick(cStep);
    }
    if (p >= 1) {
      bioHolding = false;
      bioPad.classList.remove("holding");
      state.holdMs = Math.max(state.holdMs, dt);
      state.phase = 2;
      haptic("notify", "success");
      HolidayAudio.phaseDone(1);
      setToast(tr("toastStep1"), "good", ICO.ok);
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
    lastCrystalStep = 0;
    bioPad.classList.add("holding");
    haptic("impact", "medium");
    HolidayAudio.crystalStart();
    bioRaf = requestAnimationFrame(bioTick);
  });

  function releaseBio() {
    if (!bioHolding || state.phase !== 1) return;
    bioHolding = false;
    cancelAnimationFrame(bioRaf);
    bioPad.classList.remove("holding");
    const held = Date.now() - bioStart;
    bioRing.style.strokeDashoffset = "377";
    bioHint.textContent = tr("bioHold");
    if (held > 180 && held < BIO_MS) {
      triggerGlitch("early_release", tr("toastEarly"), ICO.alarm);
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
          HolidayAudio.giftCatch(state.catches);
          radarScoreEl.textContent = state.catches + " / 3";
          const m = CATCH_MEMES[(state.catches - 1) % CATCH_MEMES.length];
          const cTxt = tr("catches")[(state.catches - 1) % 3] || m.txt;
          setToast(cTxt, "good", m.ico);
          o.x = 30 + Math.random() * (rect.width - 60);
          o.y = 30 + Math.random() * (rect.height - 60);
          if (state.catches >= 3) {
            state.phase = 3;
            haptic("notify", "success");
            HolidayAudio.phaseDone(2);
            updateStepsUI();
          }
        } else {
          state.catches = Math.max(0, state.catches - 1);
          radarScoreEl.textContent = state.catches + " / 3";
          triggerGlitch("bug_hit", tr("toastBug"), ICO.bot);
        }
        return;
      }
    }
  });

  // Phase 3: Gift Gate — supports BOTH smooth drag AND easy tap once 00.0 hits!
  const sliderTrack = document.getElementById("slider-track");
  const sliderFill = document.getElementById("slider-fill");
  const sliderThumb = document.getElementById("slider-thumb");
  let sliding = false, slideStartX = 0, slideMoved = false, lastSlideStep = -1;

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
      triggerGlitch("speedrun", tr("toastSpeed"), ICO.alarm);
      return;
    }
    sliding = true;
    slideMoved = false;
    lastSlideStep = -1;
    slideStartX = e.clientX;
    if (sliderTrack.setPointerCapture) try { sliderTrack.setPointerCapture(e.pointerId); } catch {}
    haptic("impact", "light");
    HolidayAudio.click();
  });

  sliderTrack.addEventListener("pointermove", (e) => {
    if (!sliding || state.phase !== 3) return;
    const dx = e.clientX - slideStartX;
    if (Math.abs(dx) > 8) slideMoved = true;
    const maxPx = sliderTrack.clientWidth - 56;
    const pct = setSliderPx(dx, maxPx);
    const sStep = Math.floor(pct * 7);
    if (sStep > lastSlideStep) {
      lastSlideStep = sStep;
      HolidayAudio.sliderTick(sStep);
    }
    if (pct >= 0.80) {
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
    setToast(tr("toastUnlocking"), "good", ICO.gift);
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
        HolidayAudio.giftUnlock();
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
    HolidayAudio.click();
    if (tg && tg.openLink) tg.openLink(state.claim.link);
    else window.open(state.claim.link, "_blank", "noopener");
  });

  document.getElementById("btn-copy").addEventListener("click", async () => {
    if (!state.claim) return;
    haptic("impact", "light");
    HolidayAudio.click();
    const st = document.getElementById("gift-status");
    st.classList.remove("hidden");
    try {
      await navigator.clipboard.writeText(state.claim.link);
      st.className = "meme-toast good";
      st.textContent = tr("toastCopied");
    } catch {
      st.className = "meme-toast";
      st.textContent = tr("toastSelectLink");
    }
  });

  document.getElementById("btn-replay").addEventListener("click", () => {
    haptic("impact", "medium");
    HolidayAudio.click();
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

  // ---------- NEW YEAR 2027 ILLUSTRATED FORTUNE WHEEL (BILINGUAL + ELEVENLABS VOICE) ----------
  const WHEEL_ITEMS = [
    {
      label: "ДЖЕКПОТ", sub: "GPT Астры", labelEn: "JACKPOT", subEn: "Astra GPT",
      ico: "crown", bg1: "#fff6bd", bg2: "#e0be4f", fg: "#141123", jackpot: true,
      ru: { badge: "Гарантия 3 дня", title: "АБСОЛЮТНО НЕВОЗМОЖНЫЙ ДЖЕКПОТ!", text: "Вам выпал абсолютно невозможный джекпот — один из GPT-аккаунтов Астры (гарантия 3 дня)! Напишите мне: @ndiid — такое реально почти невозможно!" },
      en: { badge: "3-Day Guarantee", title: "THE IMPOSSIBLE JACKPOT!", text: "You just hit the impossible jackpot — an Astra GPT account (3-day guarantee)! Message @ndiid right now — this almost never drops!" },
    },
    {
      label: "0 галлюц.", sub: "ИИ-2027", labelEn: "0 Halluc.", subEn: "AI-2027",
      ico: "brain", bg1: "#24194a", bg2: "#130d2a", fg: "#f6f5fc",
      ru: { badge: "ИИ-Пожелание", title: "Ноль галлюцинаций в 2027!", text: "Пусть в 2027-м ни одна нейросеть не галлюцинирует на твоих задачах, промпты заходят с первого раза, а контекстное окно в жизни никогда не переполняется!" },
      en: { badge: "AI Wish", title: "Zero Hallucinations in 2027!", text: "May no AI model ever hallucinate on your work in 2027, every prompt land on the first shot, and your life context window never overflow!" },
    },
    {
      label: "Токены ∞", sub: "Удача", labelEn: "Tokens ∞", subEn: "Luck",
      ico: "champagne", bg1: "#58132d", bg2: "#2a0b1a", fg: "#f8ec9e",
      ru: { badge: "Новогодний буст", title: "Безлимит токенов на удачу!", text: "Желаю в 2027-м безлимитных токенов на удачу, ноль лимитов на доход и чтобы твой личный FPS не падал даже утром 1 января!" },
      en: { badge: "Holiday Boost", title: "Unlimited Luck Tokens!", text: "Wishing you unlimited luck tokens in 2027, zero cap on income, and smooth 120 FPS even on January 1st morning!" },
    },
    {
      label: "Без багов", sub: "Деплой", labelEn: "Zero Bugs", subEn: "Deploy",
      ico: "bell", bg1: "#123c2f", bg2: "#0a201b", fg: "#a8ffd5",
      ru: { badge: "Магия Деда Мороза", title: "Сборка с первого раза!", text: "Пусть в новом году всё собирается с первого тыка, деплой в пятницу вечером проходит идеально, а единственным красным цветом будут гирлянды на ёлке!" },
      en: { badge: "Santa's Magic", title: "Green Builds First Try!", text: "May every Friday deploy ship smoothly in 2027, and may the only red lights all year be festive garlands on your tree!" },
    },
    {
      label: "АККАУНТ", sub: "1 на 2000", labelEn: "ACCOUNT", subEn: "1 in 2000",
      ico: "prize_key", bg1: "#c7c3ff", bg2: "#7d74e0", fg: "#141123", special: true,
      ru: { badge: "1 на 2000 круток", title: "ОГО! ТЫ ВЫБИЛ РЕДКИЙ АККАУНТ!", text: "Невероятное везение — тебе выпал один из 4 зарезервированных подарочных аккаунтов Колеса 2027! Ссылка уже здесь и продублирована в чат." },
      en: { badge: "1 in 2000 Spins", title: "WHOA! YOU WON A RARE ACCOUNT!", text: "Unbelievable luck — you won 1 of the 4 reserved 2027 Wheel gift accounts! Your link is ready below and mirrored in chat." },
    },
    {
      label: "+999 промпт", sub: "Магия", labelEn: "+999 Prompt", subEn: "Magic",
      ico: "wand", bg1: "#2b194a", bg2: "#140d29", fg: "#f8ec9e",
      ru: { badge: "ИИ-Прогноз 2027", title: "+999 к силе промптов!", text: "Нейросеть Деда Мороза прогнала твой 2027-й через 1000 итераций и вынесла вердикт: в этом году у тебя всё получится с запасом и без откатов!" },
      en: { badge: "2027 AI Forecast", title: "+999 to Prompt Power!", text: "Santa's neural network ran 1,000 simulations of your 2027 and ruled: pure wins, zero rollbacks, maximum luck!" },
    },
    {
      label: "Нет 429!", sub: "VIP-2027", labelEn: "No 429!", subEn: "VIP-2027",
      ico: "shield", bg1: "#54142c", bg2: "#280a18", fg: "#f6f5fc",
      ru: { badge: "VIP Пропуск", title: "Иммунитет к ошибке 429!", text: "Выдаю официальный новогодний бафф 2027: никаких лимитов, никаких «попробуйте позже» — все нужные двери открываются с первой попытки!" },
      en: { badge: "VIP Pass", title: "Total 429 Rate-Limit Immunity!", text: "Official 2027 holiday buff unlocked: zero rate limits, zero 'try again later' — every door opens on your first knock!" },
    },
    {
      label: "Мандарин", sub: "Редкий", labelEn: "Tangerine", subEn: "Rare Drop",
      ico: "tangerine", bg1: "#12392e", bg2: "#0a1f1b", fg: "#f8ec9e",
      ru: { badge: "Редкий дроп", title: "Поймал Нейро-Мандарин!", text: "Редкий мандарин заряжает на весь 2027-й: нервы как титан, сон как у кота у тёплой батареи, а любые идеи приносят реальный кэш!" },
      en: { badge: "Rare Drop", title: "Caught a Neuro-Tangerine!", text: "This rare tangerine buffs your whole 2027: titanium nerves, cozy cat-level sleep, and real wins from every idea!" },
    },
  ];

  function wheelVoiceUrl(idx, lang) {
    const pad = String(Math.max(0, Math.min(7, Number(idx) || 0))).padStart(2, "0");
    return CDN + "/media/audio/wheel_" + pad + "_" + (lang === "en" ? "en" : "ru") + ".mp3";
  }

  function renderWheelResultText(res) {
    const it = WHEEL_ITEMS[res.sectorIndex] || WHEEL_ITEMS[1];
    const loc = it[state.lang] || it.ru;
    document.getElementById("wr-badge").textContent = state.lang === "en" ? loc.badge : (res.badge || loc.badge);
    document.getElementById("wr-title").textContent = state.lang === "en" ? loc.title : (res.title || loc.title);
    document.getElementById("wr-text").textContent = state.lang === "en" ? loc.text : (res.text || loc.text);
  }

  const LOCAL_FALLBACK_WISHES = [1, 2, 3, 5, 6, 7];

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
    HolidayAudio.click();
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
    if (!wctx) return;
    const size = 640, cx = 320, cy = 320, R = 282;
    const n = WHEEL_ITEMS.length;
    const arc = (Math.PI * 2) / n;
    wctx.clearRect(0, 0, size, size);

    // 1. Ornate New Year Pine-Velvet & Brushed Champagne-Gold Outer Wreath Rim
    const rimGrad = wctx.createRadialGradient(cx, cy, R - 4, cx, cy, R + 34);
    rimGrad.addColorStop(0, "#190f32");
    rimGrad.addColorStop(0.28, "#0f2e22");
    rimGrad.addColorStop(0.68, "#29102b");
    rimGrad.addColorStop(0.86, "#f8ec9e");
    rimGrad.addColorStop(0.95, "#cfa742");
    rimGrad.addColorStop(1, "#fff6be");
    wctx.beginPath();
    wctx.arc(cx, cy, R + 32, 0, Math.PI * 2);
    wctx.fillStyle = rimGrad;
    wctx.fill();

    // Inner gold ring bevel
    wctx.beginPath();
    wctx.arc(cx, cy, R + 4, 0, Math.PI * 2);
    wctx.lineWidth = 4;
    wctx.strokeStyle = "#f8ec9e";
    wctx.stroke();

    // 2. 32 Glowing New Year Garland Fairy-Lights around the wreath bezel
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const bx = cx + Math.cos(a) * (R + 17);
      const by = cy + Math.sin(a) * (R + 17);
      const lit = (i + ledPhase) % 2 === 0;
      const col = i % 4 === 0 ? "#fff3a8" : i % 4 === 1 ? "#ff3b62" : i % 4 === 2 ? "#5ef2a8" : "#b8b3ff";
      if (lit) {
        wctx.beginPath();
        wctx.arc(bx, by, 10.5, 0, Math.PI * 2);
        wctx.fillStyle = col;
        wctx.globalAlpha = 0.28;
        wctx.fill();
      }
      wctx.beginPath();
      wctx.arc(bx, by, lit ? 5.6 : 3.6, 0, Math.PI * 2);
      wctx.fillStyle = col;
      wctx.globalAlpha = lit ? 1 : 0.34;
      wctx.fill();
      wctx.globalAlpha = 1;
    }

    // 3. Rotate the 8 Illustrated Festive Slices (sector i centered at angleRad + i*arc - PI/2)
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

      const sg = wctx.createRadialGradient(0, 0, 44, 0, 0, R);
      sg.addColorStop(0, it.bg1);
      sg.addColorStop(1, it.bg2);
      wctx.fillStyle = sg;
      wctx.fill();

      // Subtle festive gold inlay ray along slice center
      wctx.save();
      wctx.clip();
      wctx.beginPath();
      wctx.moveTo(0, 0);
      wctx.arc(0, 0, R - 2, a0 + arc * 0.22, a1 - arc * 0.22);
      wctx.closePath();
      wctx.fillStyle = it.jackpot ? "rgba(255,255,255,0.22)" : "rgba(248,236,158,0.06)";
      wctx.fill();
      // Decorative tiny snow sparkles inside each slice
      wctx.fillStyle = it.jackpot ? "rgba(255,255,255,0.65)" : "rgba(248,236,158,0.34)";
      const mid = i * arc;
      for (const [rr, da, sz] of [[118, -0.18, 2.2], [162, 0.2, 2.6], [248, -0.22, 2.3], [250, 0.22, 2.1]]) {
        wctx.beginPath();
        wctx.arc(Math.cos(mid + da) * rr, Math.sin(mid + da) * rr, sz, 0, Math.PI * 2);
        wctx.fill();
      }
      wctx.restore();

      wctx.lineWidth = (it.jackpot || it.special) ? 4 : 2.2;
      wctx.strokeStyle = it.jackpot ? "#ff3259" : it.special ? "#fff3aa" : "rgba(248,236,158,0.62)";
      wctx.stroke();

      // Paint BIG crisp custom New Year illustration + radial label inside slice!
      wctx.save();
      wctx.rotate(i * arc);

      // Custom artwork icon near outer edge (rotated cleanly upright for viewer!)
      const spImg = SPRITES[it.ico];
      const icoX = R - 49;
      // Soft medallion glow behind icon
      wctx.beginPath();
      wctx.arc(icoX, 0, 29, 0, Math.PI * 2);
      wctx.fillStyle = it.jackpot ? "rgba(20,17,35,0.22)" : "rgba(248,236,158,0.12)";
      wctx.fill();
      wctx.lineWidth = 1.6;
      wctx.strokeStyle = it.jackpot ? "rgba(255,50,89,0.75)" : "rgba(248,236,158,0.45)";
      wctx.stroke();

      if (spImg && spImg.complete && spImg.naturalWidth > 0) {
        wctx.save();
        wctx.translate(icoX, 0);
        wctx.rotate(Math.PI / 2);
        wctx.drawImage(spImg, -25, -25, 50, 50);
        wctx.restore();
      }

      // Crisp short label + sublabel inboard of the icon (generous gap from center hub!)
      const lblMain = state.lang === "en" ? it.labelEn : it.label;
      const lblSub = state.lang === "en" ? it.subEn : it.sub;
      wctx.textAlign = "right";
      wctx.fillStyle = it.fg;
      wctx.font = (it.jackpot || it.special) ? "800 16.5px Inter, sans-serif" : "700 14.5px Inter, sans-serif";
      wctx.fillText(lblMain, R - 86, -2);
      wctx.font = (it.jackpot || it.special) ? "700 12px Inter, sans-serif" : "600 11px Inter, sans-serif";
      wctx.globalAlpha = (it.jackpot || it.special) ? 0.92 : 0.78;
      wctx.fillText(lblSub, R - 86, 14);
      wctx.globalAlpha = 1;
      wctx.restore();
    }

    // 4. 8 Shiny Brass Rim Pegs at slice borders (physical click pins!)
    for (let i = 0; i < n; i++) {
      const a = i * arc - arc / 2;
      const px = Math.cos(a) * (R - 5);
      const py = Math.sin(a) * (R - 5);
      wctx.beginPath();
      wctx.arc(px, py, 6.5, 0, Math.PI * 2);
      wctx.fillStyle = "#fff5b8";
      wctx.fill();
      wctx.lineWidth = 2;
      wctx.strokeStyle = "#9b721e";
      wctx.stroke();
    }

    // Subtle festive glossy dome highlight over upper half of wheel
    wctx.restore();
    const gloss = wctx.createRadialGradient(cx, cy - 110, 20, cx, cy, R);
    gloss.addColorStop(0, "rgba(255,255,255,0.11)");
    gloss.addColorStop(0.55, "rgba(255,255,255,0.02)");
    gloss.addColorStop(1, "rgba(0,0,0,0.12)");
    wctx.beginPath();
    wctx.arc(cx, cy, R - 2, 0, Math.PI * 2);
    wctx.fillStyle = gloss;
    wctx.fill();
  }

  function openWheelView() {
    haptic("impact", "light");
    HolidayAudio.click();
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
    HolidayAudio.click();
    if (state.prevView === "gift" && state.claim) renderGift(state.claim);
    else if (state.prevView === "empty") showView("empty");
    else showView("ready");
  });
  document.getElementById("btn-jackpot-dm").addEventListener("click", () => {
    haptic("impact", "medium");
    HolidayAudio.click();
    if (tg && tg.openTelegramLink) tg.openTelegramLink(state.contactUrl);
    else window.open(state.contactUrl, "_blank", "noopener");
  });

  function pickLocalWheelOutcome() {
    const pool = LOCAL_FALLBACK_WISHES.filter((idx) => idx !== state.wheelLastIndex);
    const idx = pool[Math.floor(Math.random() * pool.length)] || 1;
    const it = WHEEL_ITEMS[idx] || WHEEL_ITEMS[1];
    const loc = it[state.lang] || it.ru;
    const curTotal = parseInt(document.getElementById("ws-total").textContent || "0", 10) || 0;
    const curMine = parseInt(document.getElementById("ws-mine").textContent || "0", 10) || 0;
    return {
      sectorIndex: idx,
      badge: loc.badge,
      title: loc.title,
      text: loc.text,
      isJackpot: false,
      wonLink: null,
      totalSpins: curTotal + 1,
      userSpins: curMine + 1,
    };
  }

  function spinWheel() {
    if (state.wheelSpinning) return;
    state.wheelSpinning = true;
    btnSpin.disabled = true;
    btnSpinTxt.textContent = tr("btnSpinning");
    wheelRes.classList.add("hidden");
    HolidayAudio.stopVoice();
    haptic("impact", "medium");
    HolidayAudio.wheelLaunch();

    const n = WHEEL_ITEMS.length;
    const arc = (Math.PI * 2) / n;
    let outcome = null;
    let apiDone = false;
    let decelStarted = false;
    let decelStartAngle = state.wheelAngle;
    let decelTotalSpin = 0;
    let decelT0 = 0;
    const decelDurMs = 3400;
    const spinStartT = performance.now();
    let prevT = spinStartT;
    let lastPeg = Math.floor((state.wheelAngle + arc / 2) / arc);

    // Fetch server result IN PARALLEL while wheel is ALREADY spinning at 0ms (never freezes!)
    api("/api/wheel/spin", { lastIndex: state.wheelLastIndex }, 3000)
      .then((r) => {
        if (r && r.ok) outcome = r;
      })
      .catch(() => {})
      .finally(() => {
        if (!outcome) outcome = pickLocalWheelOutcome();
        apiDone = true;
        // Pre-fetch & decode matching Ded Moroz / Santa voiceover WHILE wheel decelerates -> 0ms playback latency!
        HolidayAudio.prefetchVoice(wheelVoiceUrl(outcome.sectorIndex, state.lang));
      });

    function finishSpin() {
      try {
        const res = outcome || pickLocalWheelOutcome();
        state.lastWheelRes = res;
        state.wheelSpinning = false;
        state.wheelLastIndex = res.sectorIndex;
        btnSpin.disabled = false;
        btnSpinTxt.textContent = tr("btnSpinAgain");
        updateWheelCounters(res);
        const isBig = Boolean(res.isJackpot || res.wonLink);
        wheelRes.className = "wheel-res" + (isBig ? " jackpot" : "");
        const item = WHEEL_ITEMS[res.sectorIndex] || WHEEL_ITEMS[1];
        const wrIco = document.getElementById("wr-ico");
        if (wrIco && ICO[item.ico]) wrIco.src = ICO[item.ico];
        renderWheelResultText(res);
        const accBox = document.getElementById("wr-account-box");
        if (res.wonLink) {
          wheelWonUrl = res.wonLink;
          document.getElementById("wr-account-link").textContent = res.wonLink;
          accBox.classList.remove("hidden");
        } else {
          accBox.classList.add("hidden");
        }
        document.getElementById("wr-jackpot-cta").classList.toggle("hidden", !res.isJackpot);
        wheelRes.classList.remove("hidden");
        haptic("notify", "success");
        HolidayAudio.wheelWin(isBig);
        HolidayAudio.playVoiceUrl(wheelVoiceUrl(res.sectorIndex, state.lang));
        spawnFireworks();
      } catch {
        state.wheelSpinning = false;
        btnSpin.disabled = false;
        btnSpinTxt.textContent = tr("btnSpinAgain");
      }
    }

    function animWheel(now) {
      const dtSec = Math.min(0.06, Math.max(0.001, (now - prevT) / 1000));
      prevT = now;

      if (!decelStarted) {
        // Immediate high-energy physical launch spin right from 0ms!
        state.wheelAngle += 14.5 * dtSec;
        const elapsedLaunch = now - spinStartT;
        // Start smooth deceleration once server responds (min 450ms launch feel, max 3.2s safety cap)
        if ((apiDone && elapsedLaunch >= 450) || elapsedLaunch >= 3200) {
          if (!outcome) outcome = pickLocalWheelOutcome();
          decelStarted = true;
          decelT0 = now;
          decelStartAngle = state.wheelAngle;

          const targetMod = ((-outcome.sectorIndex * arc) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          let jitter = (Math.random() - 0.5) * arc * 0.42;
          if (outcome.sectorIndex === 1) jitter = arc * 0.34;
          if (outcome.sectorIndex === 7) jitter = -arc * 0.34;

          const curMod = ((decelStartAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const delta = ((targetMod + jitter - curMod) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          decelTotalSpin = Math.PI * 2 * 4 + delta;
        }
      }

      let u = 0;
      if (decelStarted) {
        u = Math.min(1, (now - decelT0) / decelDurMs);
        const eased = 1 - Math.pow(1 - u, 4);
        state.wheelAngle = decelStartAngle + decelTotalSpin * eased;
      }

      const curPeg = Math.floor((state.wheelAngle + arc / 2) / arc);
      if (curPeg !== lastPeg) {
        lastPeg = curPeg;
        ledPhase = (ledPhase + 1) % 2;
        wheelPin.classList.add("kick");
        setTimeout(() => wheelPin.classList.remove("kick"), 55);
        const passingIdx = (((-Math.round(state.wheelAngle / arc)) % n) + n) % n;
        HolidayAudio.wheelPeg(decelStarted ? u : 0.05, passingIdx);
        if (decelStarted && u > 0.68) haptic("impact", "light");
      }

      drawWheel(state.wheelAngle);

      if (!decelStarted || u < 1) {
        requestAnimationFrame(animWheel);
      } else {
        finishSpin();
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
  let lastIdleLed = lastFrame;
  function fxLoop(now) {
    const dt = Math.min(now - lastFrame, 80);
    lastFrame = now;
    if (!state.wheelSpinning && !views.wheel.classList.contains("hidden") && now - lastIdleLed > 420) {
      lastIdleLed = now;
      ledPhase = (ledPhase + 1) % 2;
      drawWheel(state.wheelAngle);
    }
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
