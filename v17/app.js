/* Nightward x NDiiD New Year 2027 — v17 Multi-Gift Viewer + 35% (+8%/day) Wheel Odds */
(function () {
  "use strict";

  const CDN = window.__CDN__ || "https://cdn.jsdelivr.net/gh/ndiidai/ndi-ny2027-cdn@main";
  const VER = window.__VER__ || "v17";
  const ART_VER = window.__ART_VER__ || "v10";
  const VOICE_VER = window.__VOICE_VER__ || "v11";
  const PACKS = window.__PACKS__ || {
    st: "https://t.me/addstickers/ndii_dedmoroz_2027_by_NDiiDedMOROZrobot",
    em: "https://t.me/addemoji/ndii_moroz_emoji_by_NDiiDedMOROZrobot",
  };

  // Valid 44-byte 1-sample silent PCM WAV for instant iOS WKWebView & Android WebView <audio> gesture blessing
  const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

  function forcePlaybackAudioSession() {
    try {
      if (navigator && navigator.audioSession && navigator.audioSession.type !== "playback") {
        navigator.audioSession.type = "playback";
      }
    } catch {}
  }
  forcePlaybackAudioSession();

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
  const startOnGifts = urlParams.get("tab") === "gifts";
  let initialTabHandled = false;

  const soundGate = document.getElementById("sound-gate");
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
  const wrVoiceBar = document.getElementById("wr-voice-bar");
  const wrVoiceTxt = document.getElementById("wr-voice-txt");
  const wheelStageEl = document.getElementById("wheel-stage");

  // Explicitly keep background video muted so Android AudioManager NEVER steals audio focus from speech!
  if (bgVideo) {
    bgVideo.muted = true;
    bgVideo.defaultMuted = true;
  }

  const views = {
    ready: document.getElementById("view-ready"),
    wheel: document.getElementById("view-wheel"),
    captcha: document.getElementById("view-captcha"),
    gift: document.getElementById("view-gift"),
    empty: document.getElementById("view-empty"),
  };

  // Preload all 12 Wheel + Radar illustrated sprites (coalesced 50ms debounce offscreen wheel bake!)
  const SPRITES = {};
  let bakeTimer = 0;
  function scheduleBakeWheel(immediate) {
    if (bakeTimer) { clearTimeout(bakeTimer); bakeTimer = 0; }
    const run = () => {
      bakeTimer = 0;
      if (typeof bakeWheelDisc === "function") {
        try {
          bakeWheelDisc();
          drawWheel(state.wheelAngle);
        } catch {}
      }
    };
    if (immediate) requestAnimationFrame(run);
    else bakeTimer = setTimeout(() => requestAnimationFrame(run), 50);
  }
  [
    "santa", "tangerine", "gift", "tree", "bot", "bug",
    "crown", "brain", "champagne", "bell", "star", "reindeer",
    "prize_key", "wand", "shield", "snowman", "fireworks", "wheel", "snow",
  ].forEach((k) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => scheduleBakeWheel(false);
    im.src = ICO[k];
    SPRITES[k] = im;
  });
  ["banner_welcome_cozy.jpg", "banner_gift_cozy.jpg", "banner_empty_cozy.jpg"].forEach((bn) => {
    const im = new Image();
    im.src = CDN + "/media/" + ART_VER + "/" + bn;
  });

  // Nightward marquee clone (100% pure CSS GPU-composited seamless loop — zero JS work per frame!)
  const trackEl = document.getElementById("nw-track");
  const baseChips = Array.from(trackEl.children);
  baseChips.forEach((n) => trackEl.appendChild(n.cloneNode(true)));
  function measureTrack() {}

  // 16 equalizer bars for 25s Captcha
  const eqBars = [];
  for (let i = 0; i < 16; i++) {
    const bar = document.createElement("i");
    eqBarsEl.appendChild(bar);
    eqBars.push(bar);
  }

  // Persistent wish collection tracker (20 unique spoken meme wishes!)
  const COLL_KEY = "ndi_ny2027_wishes_v9";
  function loadCollectedWishes() {
    try {
      const raw = JSON.parse(localStorage.getItem(COLL_KEY) || "[]");
      return new Set(Array.isArray(raw) ? raw : []);
    } catch {
      return new Set();
    }
  }
  const collectedWishes = loadCollectedWishes();
  function markWishCollected(sectorIndex, variantIndex) {
    if (sectorIndex === 0 || sectorIndex === 6) return;
    const key = sectorIndex + ":" + (variantIndex || 0);
    if (!collectedWishes.has(key)) {
      collectedWishes.add(key);
      try { localStorage.setItem(COLL_KEY, JSON.stringify(Array.from(collectedWishes))); } catch {}
    }
    const el = document.getElementById("ws-coll");
    if (el) el.textContent = collectedWishes.size + " / 20";
  }
  setTimeout(() => {
    const el = document.getElementById("ws-coll");
    if (el) el.textContent = collectedWishes.size + " / 20";
  }, 0);

  const state = {
    lang: "ru",
    soundUnlocked: false,
    captchaVerified: false,
    session: null,
    claim: null,
    gifts: [],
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
    wheelLastVariant: -1,
    wheelWinnerIndex: -1,
    lastWheelRes: null,
    lastWheelVoiceUrl: "",
    giftChancePct: 35,
    giftChanceDailyStepPct: 8,
  };

  const I18N = {
    ru: {
      sgEyebrow: "НОВОГОДНИЙ РЕЖИМ · 2027",
      sgTitle: "Включите звук перед проверкой или Колесом!",
      sgSub: "Прибавьте громкость на телефоне — впереди стилизованная озвучка Деда Мороза, 12 разных голосов в Колесе 2027 и праздничные фанфары.",
      sgSubWheel: "Включите звук перед входом в Колесо 2027 — вас ждут 12 секторов, 12 разных стилизованных голосов и 20 новогодних поздравлений!",
      sgTip1: "12 разных голосов",
      sgTip2: "12 секторов · 20 реплик",
      sgBtn: "Звук включён · Продолжить",
      sgSkip: "Продолжить без звука",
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
      btnWheel1: "Колесо Нового года · 12 секторов",
      btnMyGift: "Мои подарки",
      btnRetry: "Попробовать ещё раз",
      lblIssued: "Всего подарков:",
      lblRemain: "Осталось:",
      lblSpins: "Всего круток:",
      lblMyGifts: "Твои подарки:",
      lblMySpins: "Твои крутки:",
      wEyebrow: "ИВЕНТ · КОЛЕСО 2027",
      wChip: "Джекпот: GPT Астры (3 дн.)",
      wTitle: "Колесо Нового года",
      wSub: "12 секторов, 12 разных голосов и 20 озвученных ИИ-поздравлений — крути и лови редкий аккаунт или Джекпот!",
      wVerifyLocked: "Без капчи аккаунты не выпадают · Пройти проверку →",
      wVerifyOk: "Проверка пройдена · Призы и Джекпот активны!",
      wsTotal: "Всего круток",
      wsMine: "Твои крутки",
      wsIssued: "Всего подарков",
      wsMyGifts: "Твои подарки",
      wsOddsAcc: "Шанс подарка:",
      wsOddsJp: "Джекпот Астры:",
      hubTag: "КРУТИ",
      btnSpin: "Крутить Колесо 2027",
      btnSpinning: "Крутится колесо...",
      btnSpinAgain: "Крутануть ещё раз",
      btnWheelBack: "Мои подарки",
      btnWheelBackReady: "Назад",
      btnWrOpen: "Открыть приз",
      btnJpDm: "Написать @ndiid за джекпотом",
      wrVoicePlaying: "Дед Мороз поздравляет...",
      wrVoiceReplay: "Повторить озвучку Деда Мороза",
      wrVoiceMuted: "Нажми, чтобы включить озвучку",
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
      giftH2Multi: "Твои подарки",
      giftSrcMain: "Новогодняя раздача",
      giftSrcWheel: "Колесо 2027",
      giftSrcBonus: "Бонус · Замена",
      giftMiniOpen: "Открыть",
      giftMiniCopy: "Копировать",
      giftNote: "Откройте ссылку выше и нажмите «Получить проверенный аккаунт» — система проверит аккаунт в реальном времени (Live QC) и мгновенно выдаст почту + ссылку Webmail для кода OTP. Для входа из РФ используйте VPN (США/Сингапур).",
      btnOpen: "Открыть подарок",
      btnCopy: "Скопировать",
      btnReplay: "Послушать ещё",
      btnPackStickers: "Новогодние стикеры",
      btnPackEmojis: "Новогодние эмодзи",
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
      marquee: ["С Новым 2027", "Колесо 2027", "Джекпот Астры", "Шампанское", "Куранты", "Новогодние", "Дед Мороз Live"],
      footer: "от ndiid",
      catches: [
        "Отлично! +1 к новогоднему настроению 2027!",
        "Поймал! Ещё чуть-чуть и подарок твой!",
        "Супер! Все три подарка собраны!",
      ],
      enCaps: null,
    },
    en: {
      sgEyebrow: "HOLIDAY MODE · 2027",
      sgTitle: "Turn on sound before the check or Wheel!",
      sgSub: "Turn up your phone volume — stylized holiday voiceovers, 12 unique character voices in the 2027 Wheel, and festive chimes await.",
      sgSubWheel: "Turn on sound before spinning — 12 festive slices, 12 distinct stylized character voices, and 20 holiday wishes await!",
      sgTip1: "12 Unique Voices",
      sgTip2: "12 Slices · 20 Wishes",
      sgBtn: "Sound is On · Continue",
      sgSkip: "Continue muted",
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
      btnWheel1: "New Year Wheel · 12 Slices",
      btnMyGift: "My Gifts",
      btnRetry: "Try again",
      lblIssued: "Total gifts:",
      lblRemain: "Left:",
      lblSpins: "Total spins:",
      lblMyGifts: "Your gifts:",
      lblMySpins: "Your spins:",
      wEyebrow: "EVENT · WHEEL 2027",
      wChip: "Jackpot: Astra GPT (3d)",
      wTitle: "New Year Wheel",
      wSub: "12 slices, 12 distinct voices & 20 stylized AI wishes — spin for a rare gift account or the Jackpot!",
      wVerifyLocked: "Accounts locked without captcha · Verify now →",
      wVerifyOk: "Verified · Rare Accounts & Jackpot active!",
      wsTotal: "Total Spins",
      wsMine: "Your Spins",
      wsIssued: "Total Gifts",
      wsMyGifts: "Your Gifts",
      wsOddsAcc: "Gift chance:",
      wsOddsJp: "Astra Jackpot:",
      hubTag: "SPIN",
      btnSpin: "Spin Wheel 2027",
      btnSpinning: "Spinning wheel...",
      btnSpinAgain: "Spin Again",
      btnWheelBack: "My Gifts",
      btnWheelBackReady: "Back",
      btnWrOpen: "Open Prize",
      btnJpDm: "Message @ndiid for Jackpot",
      wrVoicePlaying: "Santa is speaking...",
      wrVoiceReplay: "Replay Santa's Voice",
      wrVoiceMuted: "Tap to play voiceover",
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
      giftH2Multi: "Your Gifts",
      giftSrcMain: "Holiday Drop",
      giftSrcWheel: "Wheel 2027",
      giftSrcBonus: "Bonus Gift",
      giftMiniOpen: "Open",
      giftMiniCopy: "Copy",
      giftNote: "Open the link above and click «Get Verified Account» — the system runs Live QC in real time and instantly provides the email + Webmail link for the OTP code. From Russia, use VPN (US/Singapore).",
      btnOpen: "Open Gift",
      btnCopy: "Copy Link",
      btnReplay: "Listen Again",
      btnPackStickers: "New Year Stickers",
      btnPackEmojis: "New Year Emojis",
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
      marquee: ["Happy 2027", "Wheel 2027", "Astra Jackpot", "Champagne", "Midnight", "Holiday Pack", "Santa Live"],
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

  let wheelItemsRef = null;

  function syncGiftChanceUI() {
    const pct = Math.max(0, Math.min(100, Number(state.giftChancePct ?? 35)));
    const step = Math.max(0, Number(state.giftChanceDailyStepPct ?? 8));
    const accEl = document.getElementById("ws-odds-acc");
    if (accEl) accEl.textContent = pct + "%";
    const growEl = document.getElementById("ws-odds-grow");
    if (growEl) {
      if (pct < 100 && step > 0) {
        growEl.textContent = state.lang === "en" ? "(+" + step + "%/day)" : "(+" + step + "%/день)";
        growEl.classList.remove("hidden");
      } else {
        growEl.textContent = "";
        growEl.classList.add("hidden");
      }
    }
    if (wheelItemsRef && wheelItemsRef[6]) {
      const wantSub = pct + "%";
      const changed = wheelItemsRef[6].sub !== wantSub;
      wheelItemsRef[6].sub = wantSub;
      wheelItemsRef[6].subEn = wantSub;
      if (wheelItemsRef[6].variants && wheelItemsRef[6].variants[0]) {
        wheelItemsRef[6].variants[0].ru.badge = "Шанс " + pct + "%";
        wheelItemsRef[6].variants[0].en.badge = pct + "% Odds";
      }
      if (changed && typeof scheduleBakeWheel === "function") {
        scheduleBakeWheel(true);
      }
    }
  }

  function syncMuteButtons() {
    const bm = document.getElementById("btn-mute");
    if (bm) bm.classList.toggle("off", state.muted);
    const onEl = document.getElementById("ico-sound-on");
    const offEl = document.getElementById("ico-sound-off");
    if (onEl) onEl.classList.toggle("hidden", state.muted);
    if (offEl) offEl.classList.toggle("hidden", !state.muted);
  }

  function applyLang(lang) {
    state.lang = lang === "en" ? "en" : "ru";
    document.documentElement.lang = state.lang;
    const d = I18N[state.lang];
    // Sync both Sound-Gate and main RU/EN toggle pills
    ["btn-ru", "sg-ru"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute("aria-pressed", state.lang === "ru" ? "true" : "false");
    });
    ["btn-en", "sg-en"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute("aria-pressed", state.lang === "en" ? "true" : "false");
    });

    setElText("sg-eyebrow", d.sgEyebrow);
    setElText("sg-title", d.sgTitle);
    setElText("sg-sub", startOnWheel ? d.sgSubWheel : d.sgSub);
    setElText("sg-tip-1", d.sgTip1);
    setElText("sg-tip-2", d.sgTip2);
    setElText("sg-btn-txt", d.sgBtn);
    setElText("btn-enter-muted", d.sgSkip);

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
    ["lbl-st-issued", "lbl-g-issued"].forEach((id) => setElText(id, d.lblIssued));
    setElText("lbl-st-remain", d.lblRemain);
    setElText("lbl-g-spins", d.lblSpins);
    setElText("lbl-g-my-gifts", d.lblMyGifts);
    setElText("lbl-g-my-spins", d.lblMySpins);
    setElText("w-eyebrow", d.wEyebrow);
    setElText("w-chip-txt", d.wChip);
    setElText("w-title-txt", d.wTitle);
    setElText("w-sub", d.wSub);
    setElText("lbl-ws-total", d.wsTotal);
    setElText("lbl-ws-mine", d.wsMine);
    setElText("lbl-ws-issued", d.wsIssued);
    setElText("lbl-ws-my-gifts", d.wsMyGifts);
    setElText("lbl-ws-odds-acc", d.wsOddsAcc);
    setElText("lbl-ws-odds-jp", d.wsOddsJp);
    syncGiftChanceUI();
    setElText("hub-tag", d.hubTag);
    if (!state.wheelSpinning) setElText("btn-spin-txt", state.wheelLastIndex >= 0 ? d.btnSpinAgain : d.btnSpin);
    else setElText("btn-spin-txt", d.btnSpinning);
    setElText("txt-wheel-back", d.btnWheelBack);
    setElText("wr-acc-note", d.giftNote);
    setElText("txt-wr-open", d.btnWrOpen);
    setElText("txt-jp-dm", d.btnJpDm);
    if (wrVoiceTxt) {
      wrVoiceTxt.textContent = wrVoiceBar && wrVoiceBar.classList.contains("speaking")
        ? d.wrVoicePlaying
        : (state.muted ? d.wrVoiceMuted : d.wrVoiceReplay);
    }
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
    setElText("txt-pack-stickers", d.btnPackStickers);
    setElText("txt-pack-emojis", d.btnPackEmojis);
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
    if (typeof scheduleBakeWheel === "function") scheduleBakeWheel(true);
    if (typeof updateWheelVerifyPill === "function") updateWheelVerifyPill();
    if (typeof syncUserGiftsUI === "function") syncUserGiftsUI();
    if (state.gifts && state.gifts.length && views.gift && !views.gift.classList.contains("hidden") && typeof renderGiftList === "function") {
      renderGiftList();
    }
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
    if (gs.userSpins != null) {
      ["ws-mine", "g-my-spins"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(gs.userSpins);
      });
    }
    if (gs.userGiftsCount != null) {
      ["ws-my-gifts", "g-my-gifts"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(gs.userGiftsCount);
      });
    }
    if (gs.giftChancePct != null) state.giftChancePct = Number(gs.giftChancePct);
    if (gs.giftChanceDailyStepPct != null) state.giftChanceDailyStepPct = Number(gs.giftChanceDailyStepPct);
    if (gs.giftChancePct != null || gs.giftChanceDailyStepPct != null) syncGiftChanceUI();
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

  // ---------- JUICY FESTIVE NEW YEAR 2027 ASMR ACOUSTIC FOLEY + MOBILE-BULLETPROOF VOICE ENGINE ----------
  const HolidayAudio = (() => {
    let ctx = null;
    let masterComp = null;
    let dryBus = null;
    let wetBus = null;
    let whiteBuf = null;
    let pinkBuf = null;
    let activeVoices = 0;
    let activeVoiceSrc = null;
    let voicePlayToken = 0;
    const voiceMediaCache = new Map(); // url -> Promise<{ ab: ArrayBuffer, blobUrl: string } | null>
    const decodedBufCache = new Map(); // url -> AudioBuffer
    const MAX_VOICES = 14;

    function jitter(span) {
      return 1 + (Math.random() * 2 - 1) * (span || 0.06);
    }

    function setVoiceUi(isSpeaking) {
      if (!wrVoiceBar || !wrVoiceTxt) return;
      wrVoiceBar.classList.toggle("speaking", Boolean(isSpeaking));
      wrVoiceTxt.textContent = isSpeaking
        ? tr("wrVoicePlaying")
        : (state.muted ? tr("wrVoiceMuted") : tr("wrVoiceReplay"));
    }

    function ensure(ignoreMute) {
      if (state.muted && !ignoreMute) return null;
      forcePlaybackAudioSession();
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

          // Zero-FFT <1ms winter-hall stereo echo bus (no heavy ConvolverNode FFT init or mobile audio-thread spike!)
          const dL = ctx.createDelay(0.2);
          const dR = ctx.createDelay(0.2);
          dL.delayTime.value = 0.048;
          dR.delayTime.value = 0.079;
          const lpL = ctx.createBiquadFilter();
          const lpR = ctx.createBiquadFilter();
          lpL.type = "lowpass"; lpL.frequency.value = 3400;
          lpR.type = "lowpass"; lpR.frequency.value = 2900;
          const fbL = ctx.createGain();
          const fbR = ctx.createGain();
          fbL.gain.value = 0.28;
          fbR.gain.value = 0.26;
          wetBus = ctx.createGain();
          wetBus.gain.value = 0.24;
          wetBus.connect(dL);
          wetBus.connect(dR);
          dL.connect(lpL); lpL.connect(comp); lpL.connect(fbL); fbL.connect(dR);
          dR.connect(lpR); lpR.connect(comp); lpR.connect(fbR); fbR.connect(dL);

          // Lightweight 0.45s white + pink noise buffers (instant <1ms mobile init!)
          const sr = ctx.sampleRate;
          const nLen = Math.floor(sr * 0.45);
          whiteBuf = ctx.createBuffer(1, nLen, sr);
          pinkBuf = ctx.createBuffer(1, nLen, sr);
          const wd = whiteBuf.getChannelData(0);
          const pd = pinkBuf.getChannelData(0);
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
          for (let i = 0; i < nLen; i++) {
            const w = Math.random() * 2 - 1;
            wd[i] = w;
            b0 = 0.997 * b0 + w * 0.029;
            b1 = 0.985 * b1 + w * 0.032;
            b2 = 0.950 * b2 + w * 0.048;
            b3 = 0.850 * b3 + w * 0.095;
            pd[i] = (b0 + b1 + b2 + b3 + w * 0.14) * 0.45;
          }
        }
        if (ctx.state === "suspended" || ctx.state === "interrupted") {
          ctx.resume().catch(() => {});
        }
        return ctx;
      } catch {
        return null;
      }
    }

    // Synchronously bless <audio> element inside a mobile tap gesture so iOS WKWebView & Android WebView
    // allow instant speech playback 4 seconds later AND bypass iOS hardware Silent Switch!
    function primeHtmlAudioElement(el, guardTok) {
      if (!el) return;
      try {
        el.muted = false;
        el.volume = 1;
        if (!el.src || el.src === location.href || el.paused) {
          const prevSrc = el.getAttribute("data-real-src") || "";
          el.src = SILENT_WAV;
          const pr = el.play();
          if (pr && typeof pr.then === "function") {
            pr.then(() => {
              if (guardTok !== undefined && guardTok !== voicePlayToken) return;
              try {
                el.pause();
                el.currentTime = 0;
                if (prevSrc && !el.src.startsWith("blob:")) el.src = prevSrc;
              } catch {}
            }).catch(() => {});
          }
        }
      } catch {}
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

    function champagnePop(c, delay) {
      const t0 = c.currentTime + (delay || 0);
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
      noiseBurst(c, whiteBuf, t0 + 0.025, 0.48, 5200, 0.9, 0.085, "highpass", 0.65);
      for (let i = 0; i < 8; i++) {
        const bt = t0 + 0.05 + i * 0.045 + Math.random() * 0.03;
        noiseBurst(c, whiteBuf, bt, 0.015, 3400 + Math.random() * 4400, 5.5, 0.09, "bandpass", 0.4);
      }
    }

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

    if (wheelAudio) {
      wheelAudio.addEventListener("ended", () => setVoiceUi(false));
      wheelAudio.addEventListener("pause", () => {
        if (wheelAudio.ended || wheelAudio.currentTime === 0) setVoiceUi(false);
      });
    }

    const LYDIAN = [523.25, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, 1046.5];

    return {
      unlock() {
        const c = ensure(true);
        if (c) {
          try {
            const b = c.createBuffer(1, 1, c.sampleRate);
            const s = c.createBufferSource();
            s.buffer = b;
            s.connect(c.destination);
            s.start(0);
          } catch {}
        }
      },
      primeWheelVoiceSync() {
        forcePlaybackAudioSession();
        this.unlock();
        const tok = ++voicePlayToken;
        primeHtmlAudioElement(wheelAudio, tok);
      },
      unlockAllMobileSync() {
        forcePlaybackAudioSession();
        this.unlock();
        const tok = ++voicePlayToken;
        primeHtmlAudioElement(wheelAudio, tok);
        primeHtmlAudioElement(failAudio, tok);
        if (greetAudio && greetAudio.paused && !greetAudio.getAttribute("data-real-src")) {
          primeHtmlAudioElement(greetAudio, tok);
        }
        window.__mobileAudioUnlocked = true;
      },
      gateChime() {
        const c = ensure();
        if (!c) return;
        sleighShake(c, 0.36, 0.13, 0, 7);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          bellNote(c, f, 0.62, 0.12 - i * 0.01, i * 0.055, true);
        });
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
        const speed = 1 - Math.min(1, u);
        const woodFreq = 500 + speed * 260;
        const snapHz = 1850 + speed * 1050;
        const vol = 0.15 + (1 - speed) * 0.07;
        woodTap(c, woodFreq, 0.042, vol, 0, snapHz);

        // Sparkling golden glockenspiel ping whenever Jackpot (0) or Rare Account (6) passes the pin!
        if (sectorIdx === 0) {
          bellNote(c, 2093.0, 0.19, 0.11, 0, true);
        } else if (sectorIdx === 6) {
          bellNote(c, 1567.98, 0.16, 0.085, 0, true);
        } else if (speed > 0.35 && Math.random() < 0.42) {
          noiseBurst(c, whiteBuf, c.currentTime, 0.032, 6800 * jitter(0.1), 5.0, 0.055, "bandpass", 0.5);
        }
      },
      wheelWin(isBig) {
        const c = ensure();
        if (!c) return;
        if (isBig) {
          champagnePop(c, 0);
          sleighShake(c, 0.50, 0.13, 0.03, 8);
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
            bellNote(c, f, 0.72, 0.09, 0.04 + i * 0.045, true);
          });
          fireworkBurst(c, 0.14);
        } else {
          sleighShake(c, 0.28, 0.10, 0, 5);
          [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
            bellNote(c, f, 0.48, 0.075, i * 0.042, true);
          });
          fireworkBurst(c, 0.10);
        }
      },
      stopVoice() {
        voicePlayToken++;
        try { if (activeVoiceSrc) { activeVoiceSrc.stop(); activeVoiceSrc.disconnect(); } } catch {}
        activeVoiceSrc = null;
        if (wheelAudio) {
          try { wheelAudio.pause(); wheelAudio.currentTime = 0; } catch {}
        }
        setVoiceUi(false);
      },
      prefetchVoice(url) {
        if (!url || voiceMediaCache.has(url)) return;
        const p = fetch(url, { cache: "force-cache" })
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((ab) => {
            if (!ab || ab.byteLength < 1024) {
              voiceMediaCache.delete(url);
              return null;
            }
            const blobUrl = URL.createObjectURL(new Blob([ab], { type: "audio/mpeg" }));
            return { ab, blobUrl };
          })
          .catch(() => {
            voiceMediaCache.delete(url);
            return null;
          });
        voiceMediaCache.set(url, p);
      },
      async playVoiceUrl(url, forceUnmute) {
        if (!url) return;
        if (forceUnmute && state.muted) {
          state.muted = false;
          syncMuteButtons();
        }
        if (state.muted) {
          setVoiceUi(false);
          return;
        }
        forcePlaybackAudioSession();
        this.stopVoice();
        const myTok = ++voicePlayToken;
        state.lastWheelVoiceUrl = url;
        window.__wheelVoicePlayed = (window.__wheelVoicePlayed || 0) + 1;
        window.__lastWheelVoiceUrl = url;

        if (!voiceMediaCache.has(url)) this.prefetchVoice(url);
        let mediaEntry = null;
        try { mediaEntry = await voiceMediaCache.get(url); } catch {}
        if (myTok !== voicePlayToken || state.muted) return;

        // LAYER 1 (PRIMARY FOR MOBILE PHONES): Already-blessed <audio id="wheel-audio"> with Blob ObjectURL!
        // Plays loud & clear on iOS EVEN WITH HARDWARE SILENT SWITCH ON + zero Android AudioContext glitches!
        if (wheelAudio) {
          try {
            wheelAudio.src = (mediaEntry && mediaEntry.blobUrl) ? mediaEntry.blobUrl : url;
            wheelAudio.muted = false;
            wheelAudio.volume = 1;
            wheelAudio.currentTime = 0;
            const pr = wheelAudio.play();
            if (pr && typeof pr.then === "function") await pr;
            if (myTok !== voicePlayToken || state.muted) {
              try { wheelAudio.pause(); } catch {}
              return;
            }
            window.__wheelVoiceEngine = "html_audio";
            setVoiceUi(true);
            return;
          } catch {}
        }

        // LAYER 2 (AUTOMATIC FALLBACK): Web Audio AudioContext decodeAudioData + BufferSource
        try {
          const c = ensure();
          if (c && masterComp && mediaEntry && mediaEntry.ab) {
            if (c.state !== "running") {
              try { await c.resume(); } catch {}
            }
            let buf = decodedBufCache.get(url);
            if (!buf) {
              buf = await c.decodeAudioData(mediaEntry.ab.slice(0));
              decodedBufCache.set(url, buf);
            }
            if (myTok !== voicePlayToken || state.muted) return;
            const src = c.createBufferSource();
            src.buffer = buf;
            const vg = c.createGain();
            vg.gain.value = 1.42;
            src.connect(vg);
            vg.connect(masterComp);
            activeVoiceSrc = src;
            window.__wheelVoiceEngine = "webaudio";
            setVoiceUi(true);
            src.onended = () => {
              if (activeVoiceSrc === src) {
                activeVoiceSrc = null;
                setVoiceUi(false);
              }
            };
            src.start(0);
            return;
          }
        } catch {}
        setVoiceUi(false);
      },
    };
  })();

  // ---------- MANDATORY SOUND-GATE HANDLERS (BEFORE BOT CAPTCHA OR WHEEL!) ----------
  function dismissSoundGate(withSound) {
    if (withSound) {
      state.muted = false;
      state.soundUnlocked = true;
      syncMuteButtons();
      HolidayAudio.unlockAllMobileSync();
      haptic("notify", "success");
      HolidayAudio.gateChime();
    } else {
      state.muted = true;
      state.soundUnlocked = false;
      syncMuteButtons();
      haptic("impact", "light");
    }
    if (soundGate) {
      soundGate.classList.add("closing");
      setTimeout(() => {
        soundGate.classList.add("hidden");
        if (views.wheel.classList.contains("hidden")) {
          bgVideo.muted = true;
          bgVideo.play().catch(() => {});
        }
      }, 230);
    }
  }

  document.getElementById("btn-enable-sound")?.addEventListener("click", () => dismissSoundGate(true));
  document.getElementById("btn-enter-muted")?.addEventListener("click", () => dismissSoundGate(false));
  document.getElementById("sg-ru")?.addEventListener("click", () => setVideoMode("ru"));
  document.getElementById("sg-en")?.addEventListener("click", () => setVideoMode("en"));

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
      failAudio.muted = false;
      failAudio.volume = 1;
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

  // Zero-jank lazy cryptographic PoW (runs ONLY during active Captcha in tiny non-blocking slices!)
  let powRunning = false;
  window.__powRuns = 0;
  async function solvePoW(salt, difficulty) {
    if (state.powSolved || powRunning) return;
    powRunning = true;
    window.__powRuns++;
    const prefix = "0".repeat(difficulty);
    const enc = new TextEncoder();
    let nonce = 0;
    try {
      while (!state.powSolved && state.session && state.session.powSalt === salt) {
        const end = nonce + 48;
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
        await new Promise((r) => setTimeout(r, 12));
      }
    } finally {
      powRunning = false;
    }
  }

  document.addEventListener("pointermove", () => { state.pointerEvents++; }, { passive: true });
  document.addEventListener("pointerdown", () => {
    state.pointerEvents += 2;
    forcePlaybackAudioSession();
  }, { passive: true });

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
    bgVideo.muted = true;
    bgVideo.play().catch(() => {});
  });

  // Nightward RU/EN full language + video switcher
  const btnRu = document.getElementById("btn-ru");
  const btnEn = document.getElementById("btn-en");
  function ensureBgVideoSrc(src, shouldPlay) {
    if (!bgVideo) return;
    bgVideo.muted = true;
    bgVideo.defaultMuted = true;
    if (bgVideo.getAttribute("data-src") !== src) {
      bgVideo.setAttribute("data-src", src);
      bgVideo.src = src;
    }
    if (shouldPlay && soundGate && soundGate.classList.contains("hidden")) {
      bgVideo.play().catch(() => {});
    } else if (!shouldPlay) {
      try { bgVideo.pause(); } catch {}
    }
  }

  function setVideoMode(mode) {
    haptic("impact", "light");
    if (state.soundUnlocked) HolidayAudio.click();
    applyLang(mode);
    const src = mode === "ru"
      ? CDN + "/media/video/seedance_antiutopia_ru.mp4"
      : CDN + "/media/video/seedance_dystopia_en.mp4";
    const onWheel = !views.wheel.classList.contains("hidden");
    ensureBgVideoSrc(src, !onWheel);
  }
  btnRu.addEventListener("click", () => setVideoMode("ru"));
  btnEn.addEventListener("click", () => setVideoMode("en"));

  document.getElementById("btn-mute").addEventListener("click", () => {
    state.muted = !state.muted;
    syncMuteButtons();
    greetAudio.muted = state.muted;
    failAudio.muted = state.muted;
    emptyAudio.muted = state.muted;
    if (wheelAudio) wheelAudio.muted = state.muted;
    if (state.muted) HolidayAudio.stopVoice();
    else HolidayAudio.unlock();
  });

  function resumeBgVideoIfAllowed() {
    if (!bgVideo) return;
    if (soundGate && !soundGate.classList.contains("hidden")) return;
    if (!views.wheel.classList.contains("hidden")) return;
    const src = state.lang === "en"
      ? CDN + "/media/video/seedance_dystopia_en.mp4"
      : CDN + "/media/video/seedance_antiutopia_ru.mp4";
    ensureBgVideoSrc(src, true);
  }

  function showEmptyScreen(res) {
    state.contactUrl = res.contactUrl || "https://t.me/ndiid";
    if (res.emptyBannerUrl) document.getElementById("empty-banner").src = res.emptyBannerUrl;
    if (res.emptyVoiceUrl) emptyAudio.src = res.emptyVoiceUrl;
    ensureBgVideoSrc(res.fallbackVideoUrl || (CDN + "/media/video/seedance_antiutopia_ru.mp4"), true);
    showView("empty");
  }

  document.getElementById("empty-voice-bar").addEventListener("click", () => {
    haptic("impact", "light");
    forcePlaybackAudioSession();
    const hint = document.getElementById("empty-voice-hint");
    if (emptyAudio.paused) {
      emptyAudio.muted = false;
      emptyAudio.volume = 1;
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
    btnStartTxt.textContent = tr("readyPrep");
    ensureBgVideoSrc(CDN + "/media/video/seedance_antiutopia_ru.mp4", false);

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

      if (res.gifts || res.claim || res.existingClaim || (res.wheelState && res.wheelState.gifts)) {
        syncUserGifts(res.gifts || (res.wheelState && res.wheelState.gifts), res.claim || res.existingClaim);
      }
      if (res.wheelState) updateWheelCounters(res.wheelState);
      if (res.giveawayStats) updateGiveawayStats(res.giveawayStats);

      if (!initialTabHandled && startOnGifts && state.gifts.length > 0) {
        initialTabHandled = true;
        state.prevView = "gift";
        renderGift(res.claim || state.gifts[0]);
        return;
      }

      if (res.status === "already_claimed" && (res.claim || state.gifts.length > 0)) {
        state.claim = res.claim || state.claim;
        state.prevView = "gift";
        if (!initialTabHandled && startOnWheel) {
          initialTabHandled = true;
          openWheelView(true);
        } else {
          initialTabHandled = true;
          renderGift(res.claim || state.gifts[0]);
        }
        return;
      }
      if (res.status === "empty") {
        state.prevView = state.gifts.length > 0 ? "gift" : "empty";
        showEmptyScreen(res);
        syncUserGiftsUI();
        if (!initialTabHandled && startOnWheel) {
          initialTabHandled = true;
          openWheelView(true);
        } else {
          initialTabHandled = true;
        }
        return;
      }

      state.session = res;
      state.isReplay = Boolean(res.isReplay);
      if (res.existingClaim) state.claim = res.existingClaim;
      state.prevView = state.gifts.length > 0 || state.claim ? "gift" : "ready";
      state.durationSec = res.durationSec || 25;
      state.powSolved = false;
      state.powNonce = null;

      const vidUrl = state.lang === "en"
        ? CDN + "/media/video/seedance_dystopia_en.mp4"
        : CDN + "/media/video/seedance_antiutopia_ru.mp4";
      ensureBgVideoSrc(vidUrl, !startOnWheel);
      greetAudio.setAttribute("data-real-src", res.scenario.audioUrl);
      greetAudio.src = res.scenario.audioUrl;

      syncUserGiftsUI();

      btnStart.disabled = false;
      applyLang(state.lang);
      if (!initialTabHandled && startOnWheel) {
        initialTabHandled = true;
        openWheelView(true);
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
    HolidayAudio.click();
    if (state.gifts.length > 0 || state.claim) renderGift(state.claim || state.gifts[0]);
  });

  document.getElementById("btn-empty-my-gifts")?.addEventListener("click", () => {
    haptic("impact", "light");
    HolidayAudio.click();
    emptyAudio.pause();
    if (state.gifts.length > 0 || state.claim) renderGift(state.claim || state.gifts[0]);
  });

  document.getElementById("ws-my-gifts-btn")?.addEventListener("click", () => {
    if (!state.gifts.length && !state.claim) return;
    haptic("impact", "light");
    HolidayAudio.click();
    HolidayAudio.stopVoice();
    renderGift(state.claim || state.gifts[0]);
    resumeBgVideoIfAllowed();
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
    forcePlaybackAudioSession();
    HolidayAudio.unlock();
    HolidayAudio.startMagic();
    resetCaptchaRun();
    state.running = true;
    state.startedAtMs = Date.now();
    showView("captcha");
    updateStepsUI();
    // Start gentle non-blocking PoW ONLY inside the 25s Captcha (zero startup or Wheel lag!)
    solvePoW(state.session.powSalt, state.session.powDifficulty);
    api("/api/captcha/begin", { nonce: state.session.nonce }).catch(() => {});
    bgVideo.muted = true;
    bgVideo.defaultMuted = true;
    bgVideo.currentTime = 0;
    bgVideo.play().catch(() => {});
    const realAudio = greetAudio.getAttribute("data-real-src") || state.session.scenario.audioUrl;
    if (greetAudio.src !== realAudio) greetAudio.src = realAudio;
    greetAudio.currentTime = 0;
    greetAudio.volume = 1;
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

  // Phase 1: Hold Snow Crystal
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

  // Phase 2: Festive Gift Catcher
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
    const rw = Math.max(240, rect.width || 300);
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

  // Phase 3: Gift Gate
  const sliderTrack = document.getElementById("slider-track");
  const sliderFill = document.getElementById("slider-fill");
  const sliderThumb = document.getElementById("slider-thumb");
  let sliding = false, slideStartX = 0, slideMoved = false, lastSlideStep = -1;

  function setSliderPx(px, maxPx) {
    const clamped = Math.max(0, Math.min(maxPx, px));
    sliderThumb.style.left = (4 + clamped) + "px";
    sliderFill.style.width = (54 + clamped) + "px";
    return clamped / Math.max(1, maxPx);
  }

  function finishSlider() {
    sliding = false;
    const maxPx = Math.max(1, sliderTrack.clientWidth - 54);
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
    const maxPx = sliderTrack.clientWidth - 54;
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
      if (res.status === "ok" && (res.claim || (res.gifts && res.gifts.length))) {
        syncUserGifts(res.gifts, res.claim);
        state.running = false;
        spawnFireworks();
        HolidayAudio.giftUnlock();
        setTimeout(() => renderGift(res.claim || state.gifts[0]), 360);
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

  function giftSourceText(source) {
    if (source === "wheel") return tr("giftSrcWheel");
    if (source === "bonus") return tr("giftSrcBonus");
    return tr("giftSrcMain");
  }

  function syncUserGifts(list, fallbackClaim) {
    const out = [];
    const seen = new Set();
    const push = (it) => {
      if (!it || !it.link) return;
      const clean = String(it.link).trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      out.push({
        id: it.id || ("g_" + (out.length + 1)),
        source: it.source || "main",
        link: clean,
        receivedAt: it.receivedAt || it.claimedAt || it.wonAt || "",
        wonAtSpin: it.wonAtSpin,
      });
    };
    if (Array.isArray(list)) list.forEach(push);
    if (fallbackClaim && fallbackClaim.link) {
      push({ id: "main", source: "main", link: fallbackClaim.link, receivedAt: fallbackClaim.claimedAt });
    }
    if (out.length > 0) {
      state.gifts = out;
      if (!state.claim) state.claim = { link: out[0].link };
    }
    syncUserGiftsUI();
  }

  function syncUserGiftsUI() {
    const cnt = state.gifts.length || (state.claim ? 1 : 0);
    const lbl = cnt > 0 ? tr("btnMyGift") + " (" + cnt + ")" : tr("btnMyGift");
    const btnMy = document.getElementById("btn-my-gift");
    if (btnMy) btnMy.classList.toggle("hidden", cnt === 0);
    setElText("txt-my-gift", lbl);
    const btnEmpMy = document.getElementById("btn-empty-my-gifts");
    if (btnEmpMy) btnEmpMy.classList.toggle("hidden", cnt === 0);
    setElText("txt-emp-my-gifts", lbl);
    setElText("txt-wheel-back", cnt > 0 ? (tr("btnWheelBack") + " (" + cnt + ")") : tr("btnWheelBackReady"));
    const wsBtn = document.getElementById("ws-my-gifts-btn");
    if (wsBtn) wsBtn.classList.toggle("has-gifts", cnt > 0);
    ["ws-my-gifts", "g-my-gifts"].forEach((id) => {
      const el = document.getElementById(id);
      if (el && cnt > 0) el.textContent = String(cnt);
    });
  }

  async function copyGiftLink(link, idx) {
    haptic("impact", "light");
    HolidayAudio.click();
    const st = document.getElementById("gift-status");
    if (st) st.classList.remove("hidden");
    try {
      await navigator.clipboard.writeText(link);
      if (st) {
        st.className = "meme-toast good";
        st.textContent = idx != null && state.gifts.length > 1
          ? (state.lang === "en" ? "Gift #" + (idx + 1) + " copied!" : "Подарок #" + (idx + 1) + " скопирован!")
          : tr("toastCopied");
      }
    } catch {
      if (st) {
        st.className = "meme-toast";
        st.textContent = tr("toastSelectLink");
      }
    }
  }

  function openGiftLink(link) {
    if (!link) return;
    haptic("impact", "light");
    HolidayAudio.click();
    if (tg && tg.openLink) tg.openLink(link);
    else window.open(link, "_blank", "noopener");
  }

  function renderGiftList() {
    const items = state.gifts.length
      ? state.gifts
      : (state.claim && state.claim.link ? [{ id: "main", source: "main", link: state.claim.link }] : []);
    const listEl = document.getElementById("gifts-list");
    const singleBox = document.getElementById("gift-link");
    const btnOpen = document.getElementById("btn-open");
    const btnCopy = document.getElementById("btn-copy");
    const multi = items.length > 1;
    setElText("gift-h2", multi ? (tr("giftH2Multi") + " (" + items.length + ")") : tr("giftH2"));

    if (listEl) {
      listEl.innerHTML = "";
      items.forEach((g, idx) => {
        const card = document.createElement("div");
        card.className = "gift-item-card" + (g.source === "wheel" ? " wheel" : "");

        const head = document.createElement("div");
        head.className = "gift-item-head";
        const title = document.createElement("span");
        title.className = "gift-item-title";
        const ico = document.createElement("img");
        ico.className = "ico xs";
        ico.alt = "";
        ico.src = g.source === "wheel" ? ICO.wheel : (g.source === "bonus" ? ICO.star : ICO.gift);
        const tSpan = document.createElement("span");
        tSpan.textContent = (state.lang === "en" ? "Gift #" : "Подарок #") + (idx + 1);
        title.appendChild(ico);
        title.appendChild(tSpan);

        const tag = document.createElement("span");
        tag.className = "gift-item-tag";
        tag.textContent = giftSourceText(g.source);

        head.appendChild(title);
        head.appendChild(tag);
        card.appendChild(head);

        const box = document.createElement("div");
        box.className = "link-box";
        box.textContent = g.link;
        card.appendChild(box);

        if (multi) {
          const acts = document.createElement("div");
          acts.className = "gift-item-actions";

          const bOpen = document.createElement("button");
          bOpen.type = "button";
          bOpen.className = "gift-mini-btn primary";
          bOpen.innerHTML = '<img src="' + ICO.prize_key + '" alt=""/><span>' + tr("giftMiniOpen") + "</span>";
          bOpen.addEventListener("click", () => openGiftLink(g.link));

          const bCopy = document.createElement("button");
          bCopy.type = "button";
          bCopy.className = "gift-mini-btn";
          bCopy.innerHTML = '<img src="' + ICO.scroll + '" alt=""/><span>' + tr("giftMiniCopy") + "</span>";
          bCopy.addEventListener("click", () => copyGiftLink(g.link, idx));

          acts.appendChild(bOpen);
          acts.appendChild(bCopy);
          card.appendChild(acts);
        }

        listEl.appendChild(card);
      });
    }
    if (singleBox) {
      singleBox.textContent = items[0] ? items[0].link : "";
      singleBox.classList.add("hidden");
    }
    if (btnOpen) btnOpen.classList.toggle("hidden", multi);
    if (btnCopy) btnCopy.classList.toggle("hidden", multi);
  }

  function renderGift(claim) {
    if (claim && claim.link) {
      state.claim = claim;
      if (!state.gifts.some((g) => g.link === claim.link)) {
        syncUserGifts(state.gifts, claim);
      }
    }
    state.captchaVerified = true;
    if (typeof updateWheelVerifyPill === "function") updateWheelVerifyPill();
    greetAudio.pause();
    renderGiftList();
    syncUserGiftsUI();
    document.getElementById("st-1").className = "card on";
    document.getElementById("st-2").className = "card on";
    document.getElementById("st-3").className = "card on";
    showView("gift");
  }

  document.getElementById("btn-open").addEventListener("click", () => {
    const link = (state.gifts[0] && state.gifts[0].link) || (state.claim && state.claim.link);
    if (link) openGiftLink(link);
  });

  document.getElementById("btn-copy").addEventListener("click", async () => {
    const link = (state.gifts[0] && state.gifts[0].link) || (state.claim && state.claim.link);
    if (link) await copyGiftLink(link, 0);
  });

  document.getElementById("btn-pack-stickers")?.addEventListener("click", () => {
    haptic("impact", "light");
    HolidayAudio.click();
    if (tg && tg.openTelegramLink) tg.openTelegramLink(PACKS.st);
    else window.open(PACKS.st, "_blank", "noopener");
  });

  document.getElementById("btn-pack-emojis")?.addEventListener("click", () => {
    haptic("impact", "light");
    HolidayAudio.click();
    if (tg && tg.openTelegramLink) tg.openTelegramLink(PACKS.em);
    else window.open(PACKS.em, "_blank", "noopener");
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

  // ---------- GRAND 12-SECTOR ILLUSTRATED NEW YEAR 2027 WHEEL (22 UNIQUE BILINGUAL VOICES = 44 MP3s!) ----------
  const WHEEL_ITEMS = [
    {
      label: "ДЖЕКПОТ", sub: "GPT Астры", labelEn: "JACKPOT", subEn: "Astra GPT",
      ico: "crown", bg1: "#fff7c2", bg2: "#d8af38", fg: "#141123", jackpot: true,
      variants: [{
        ru: { badge: "Гарантия 3 дня", title: "АБСОЛЮТНО НЕВОЗМОЖНЫЙ ДЖЕКПОТ!", text: "Вам выпал абсолютно невозможный джекпот — один из GPT-аккаунтов Астры (гарантия 3 дня)! Напишите мне: @ndiid — такое реально почти невозможно!" },
        en: { badge: "3-Day Guarantee", title: "THE IMPOSSIBLE JACKPOT!", text: "You just hit the impossible jackpot — an Astra GPT account (3-day guarantee)! Message @ndiid right now — this almost never drops!" },
      }],
    },
    {
      label: "0 галлюц.", sub: "ИИ-2027", labelEn: "0 Halluc.", subEn: "AI-2027",
      ico: "brain", bg1: "#2c1e5a", bg2: "#130d2a", fg: "#f6f5fc",
      variants: [
        {
          ru: { badge: "ИИ-Пожелание · #1/20", title: "Ноль галлюцинаций в 2027!", text: "Пусть в 2027-м ни одна нейросеть не галлюцинирует на твоих задачах, промпты заходят с первого раза, а контекстное окно в жизни никогда не переполняется!" },
          en: { badge: "AI Wish · #1/20", title: "Zero Hallucinations in 2027!", text: "May no AI model ever hallucinate on your work in 2027, every prompt land on the first shot, and your life context window never overflow!" },
        },
        {
          ru: { badge: "ИИ-Аудит · #2/20", title: "Бесконечное контекстное окно!", text: "Дед Мороз проверил твои нейросети: в 2027-м только точные ответы, ноль выдумок и бесконечная память на все твои большие проекты!" },
          en: { badge: "AI Audit · #2/20", title: "Infinite Context Window!", text: "Santa audited your neural nets: 2027 brings razor-sharp answers, zero hallucinations, and infinite memory for every big project!" },
        },
      ],
    },
    {
      label: "Токены ∞", sub: "Удача", labelEn: "Tokens ∞", subEn: "Luck",
      ico: "champagne", bg1: "#641533", bg2: "#2c0a1b", fg: "#f8ec9e",
      variants: [
        {
          ru: { badge: "Новогодний буст · #3/20", title: "Безлимит токенов на удачу!", text: "Желаю в 2027-м безлимитных токенов на удачу, ноль лимитов на доход и чтобы твой личный FPS не падал даже утром 1 января!" },
          en: { badge: "Holiday Boost · #3/20", title: "Unlimited Luck Tokens!", text: "Wishing you unlimited luck tokens in 2027, zero cap on income, and smooth 120 FPS even on January 1st morning!" },
        },
        {
          ru: { badge: "Тариф Чудес · #4/20", title: "Безлимит на чудеса 2027!", text: "Включаю безлимитный тариф на чудеса: пусть в новом году бюджет не кончается, а смелые идеи выстреливают залпом как новогодний салют!" },
          en: { badge: "Miracle Plan · #4/20", title: "Unlimited 2027 Miracles!", text: "Activating unlimited holiday miracles: may your budget stay sky-high and every bright idea launch like midnight fireworks!" },
        },
      ],
    },
    {
      label: "Без багов", sub: "Деплой", labelEn: "Zero Bugs", subEn: "Deploy",
      ico: "bell", bg1: "#144637", bg2: "#09211b", fg: "#a8ffd5",
      variants: [
        {
          ru: { badge: "Магия Деда Мороза · #5/20", title: "Сборка с первого раза!", text: "Пусть в новом году всё собирается с первого тыка, деплой в пятницу вечером проходит идеально, а единственным красным цветом будут гирлянды на ёлке!" },
          en: { badge: "Santa's Magic · #5/20", title: "Green Builds First Try!", text: "May every Friday deploy ship smoothly in 2027, and may the only red lights all year be festive garlands on your tree!" },
        },
        {
          ru: { badge: "Северный Полюс · #6/20", title: "Все баги в отпуске!", text: "Хо-хо-хо! Все баги официально уехали в отпуск на Северный полюс! В 2027-м — только зелёные тесты, чистые логи и лёгкие релизы!" },
          en: { badge: "North Pole · #6/20", title: "Every Bug Sent on Vacation!", text: "Ho-ho-ho! All bugs were officially banished to the North Pole! 2027 brings green checks, clean logs, and effortless launches!" },
        },
      ],
    },
    {
      label: "Кэш x10", sub: "Профит", labelEn: "Cash x10", subEn: "Profit",
      ico: "star", bg1: "#19356b", bg2: "#0b1634", fg: "#f8ec9e",
      variants: [
        {
          ru: { badge: "Золотой буст · #7/20", title: "Множитель x10 на доход!", text: "Ого, новогодний множитель x10 в 2027-м! Пусть монеты и крутые проекты сыпятся чаще, чем снежинки за окном!" },
          en: { badge: "Golden Boost · #7/20", title: "10x Income Multiplier!", text: "Whoa, a 10x multiplier on your 2027 income! May wins and awesome projects fall faster than winter snowflakes outside!" },
        },
        {
          ru: { badge: "Алгоритм Успеха · #8/20", title: "Дед Мороз обновил твой профит!", text: "Финансовый алгоритм 2027 обновлён: меньше суеты, больше крупных сделок и только приятные уведомления о поступлениях!" },
          en: { badge: "Wealth Patch · #8/20", title: "Santa Patched Your Profit!", text: "Your 2027 wealth algorithm is upgraded: zero burnout, bigger deals, and only happy balance notifications all year!" },
        },
      ],
    },
    {
      label: "Свой ИИ", sub: "Агент", labelEn: "Own AI", subEn: "Agent",
      ico: "reindeer", bg1: "#4d1d5d", bg2: "#1f0c2d", fg: "#f6f5fc",
      variants: [
        {
          ru: { badge: "Автопилот · #9/20", title: "Агенты делают всю рутину!", text: "Пусть в 2027-м твои ИИ-агенты сами разгребают всю скучную рутину, пока ты спокойно пьёшь горячее какао под новогодней ёлкой!" },
          en: { badge: "Autopilot · #9/20", title: "Agents Crush Every Chore!", text: "May your AI agents crush every boring task in 2027 while you sip warm hot cocoa right beside the Christmas tree!" },
        },
        {
          ru: { badge: "Кибер-Эльф · #10/20", title: "Личный кибер-эльф на весь год!", text: "Выдаю личного кибер-эльфа на весь 2027-й: задачи закрываются сами, дедлайны тают как снег, а свободного времени становится вдвое больше!" },
          en: { badge: "Cyber-Elf · #10/20", title: "Personal Cyber-Elf Unlocked!", text: "Issuing your personal cyber-elf for 2027: tasks finish themselves, deadlines melt like snow, and your free time doubles!" },
        },
      ],
    },
    {
      label: "АККАУНТ", sub: "35%", labelEn: "ACCOUNT", subEn: "35%",
      ico: "prize_key", bg1: "#d5d1ff", bg2: "#7a6fe0", fg: "#141123", special: true,
      variants: [{
        ru: { badge: "Шанс 35%", title: "ОГО! ТЫ ВЫБИЛ РЕДКИЙ АККАУНТ!", text: "Невероятное везение — тебе выпал один из редких подарочных аккаунтов Колеса 2027! Ссылка уже здесь и продублирована в чат." },
        en: { badge: "35% Odds", title: "WHOA! YOU WON A RARE ACCOUNT!", text: "Unbelievable luck — you won one of the rare 2027 Wheel gift accounts! Your link is ready below and mirrored in chat." },
      }],
    },
    {
      label: "+999 промпт", sub: "Магия", labelEn: "+999 Prompt", subEn: "Magic",
      ico: "wand", bg1: "#331c5c", bg2: "#150d2c", fg: "#f8ec9e",
      variants: [
        {
          ru: { badge: "ИИ-Прогноз · #11/20", title: "+999 к силе промптов!", text: "Нейросеть Деда Мороза прогнала твой 2027-й через 1000 итераций и вынесла вердикт: в этом году у тебя всё получится с запасом и без откатов!" },
          en: { badge: "2027 Forecast · #11/20", title: "+999 to Prompt Power!", text: "Santa's neural network ran 1,000 simulations of your 2027 and ruled: pure wins, zero rollbacks, maximum luck!" },
        },
        {
          ru: { badge: "Мастер Слова · #12/20", title: "Понимание с полуслова!", text: "Легендарный бафф речи 2027: тебя понимают с первого слова и нейросети, и люди, и даже самая упрямая техника!" },
          en: { badge: "Word Mastery · #12/20", title: "Understood on Word One!", text: "Legendary 2027 prompt mastery: AIs, teammates, and even stubborn gadgets understand you on the very first word!" },
        },
      ],
    },
    {
      label: "Нет 429!", sub: "VIP-2027", labelEn: "No 429!", subEn: "VIP-2027",
      ico: "shield", bg1: "#5e142f", bg2: "#280917", fg: "#f6f5fc",
      variants: [
        {
          ru: { badge: "VIP Пропуск · #13/20", title: "Иммунитет к ошибке 429!", text: "Выдаю официальный новогодний бафф 2027: никаких лимитов, никаких «попробуйте позже» — все нужные двери открываются с первой попытки!" },
          en: { badge: "VIP Pass · #13/20", title: "Total 429 Rate-Limit Immunity!", text: "Official 2027 holiday buff unlocked: zero rate limits, zero 'try again later' — every door opens on your first knock!" },
        },
        {
          ru: { badge: "Fast-Pass · #14/20", title: "Без очередей и лагов весь 2027!", text: "Никаких очередей, зависаний и ожиданий! Дед Мороз выписал тебе VIP-пропуск по зелёному коридору на весь 2027 год!" },
          en: { badge: "Fast-Pass · #14/20", title: "Zero Queues & Lag in 2027!", text: "Zero queues, zero lag, zero cooldowns! Santa just stamped your VIP green-lane pass for all of 2027!" },
        },
      ],
    },
    {
      label: "Мандарин", sub: "Редкий", labelEn: "Tangerine", subEn: "Rare",
      ico: "tangerine", bg1: "#144439", bg2: "#09201c", fg: "#f8ec9e",
      variants: [
        {
          ru: { badge: "Редкий дроп · #15/20", title: "Поймал Нейро-Мандарин!", text: "Редкий мандарин заряжает на весь 2027-й: нервы как титан, сон как у кота у тёплой батареи, а любые идеи приносят реальный кэш!" },
          en: { badge: "Rare Drop · #15/20", title: "Caught a Neuro-Tangerine!", text: "This rare tangerine buffs your whole 2027: titanium nerves, cozy cat-level sleep, and real wins from every idea!" },
        },
        {
          ru: { badge: "Зимний Артефакт · #16/20", title: "Тёплый вайб и свои люди!", text: "Сочный зимний артефакт: аромат мандаринов, уютный плед, самые верные люди рядом и сотни поводов искренне улыбнуться в 2027-м!" },
          en: { badge: "Winter Relic · #16/20", title: "Cozy Vibes & Favorite People!", text: "Juicy winter artifact unlocked: fresh tangerines, warm blankets, favorite people nearby, and endless reasons to smile in 2027!" },
        },
      ],
    },
    {
      label: "Сон 10/10", sub: "Релакс", labelEn: "Sleep 10/10", subEn: "Chill",
      ico: "snowman", bg1: "#193a5d", bg2: "#0a1a30", fg: "#d6f2ff",
      variants: [
        {
          ru: { badge: "Указ Деда Мороза · #17/20", title: "Высыпаешься за 6 как за 12!", text: "Официальный указ на 2027-й: шесть часов сна восстанавливают как двенадцать, голова всегда свежая, а будильник уважает твой покой!" },
          en: { badge: "Santa's Decree · #17/20", title: "6 Hours Feel Like 12!", text: "Official Santa decree for 2027: six hours of sleep refreshes you like twelve, and your alarm clock respects your peace!" },
        },
        {
          ru: { badge: "Новогодний Дзен · #18/20", title: "Идеальный дзен и вкусный кофе!", text: "Желаю спокойных утр с идеальным кофе без спешки, лёгких дней в потоке и тихой гордости за каждый вечер в 2027-м!" },
          en: { badge: "Holiday Zen · #18/20", title: "Pure Zen & Great Coffee!", text: "Wishing you slow cozy mornings with great coffee, effortless flow days, and calm proud evenings every single week!" },
        },
      ],
    },
    {
      label: "Удача x27", sub: "Чудо", labelEn: "Luck x27", subEn: "Magic",
      ico: "fireworks", bg1: "#551b46", bg2: "#240b22", fg: "#f8ec9e",
      variants: [
        {
          ru: { badge: "Главный Герой · #19/20", title: "Режим Главного Героя 2027!", text: "Включаю режим главного героя 2027: шанс на счастливую случайность, крутое знакомство и неожиданный прорыв выкручен на максимум!" },
          en: { badge: "Main Character · #19/20", title: "2027 Main-Character Mode!", text: "Main-character luck activated for 2027: your odds for lucky breakthroughs and awesome encounters are maxed out!" },
        },
        {
          ru: { badge: "Новогоднее Чудо · #20/20", title: "Мечты сбываются легко!", text: "Пусть в новом году самые смелые мечты складываются так красиво и легко, будто сам Дед Мороз подкрутил тебе удачу на 100%!" },
          en: { badge: "Holiday Miracle · #20/20", title: "Dreams Land Effortlessly!", text: "May your wildest dreams come together so smoothly in 2027, it feels like Santa rigged the universe in your favor!" },
        },
      ],
    },
  ];
  window.__WHEEL_COUNT__ = WHEEL_ITEMS.length;
  wheelItemsRef = WHEEL_ITEMS;

  function wheelVoiceUrl(idx, variantIdx, lang) {
    const s = Math.max(0, Math.min(WHEEL_ITEMS.length - 1, Number(idx) || 0));
    const item = WHEEL_ITEMS[s] || WHEEL_ITEMS[1];
    const v = Math.max(0, Math.min(item.variants.length - 1, Number(variantIdx) || 0));
    const pad = String(s).padStart(2, "0");
    const vVer = s === 6 ? "v14" : VOICE_VER;
    return CDN + "/media/" + vVer + "/wheel_s" + pad + "_v" + v + "_" + (lang === "en" ? "en" : "ru") + ".mp3";
  }

  function updateWheelVerifyPill() {
    const pill = document.getElementById("wheel-verify-pill");
    const txt = document.getElementById("wvp-txt");
    const ico = document.getElementById("wvp-ico");
    if (!pill || !txt) return;
    pill.classList.toggle("verified", Boolean(state.captchaVerified));
    txt.textContent = state.captchaVerified ? tr("wVerifyOk") : tr("wVerifyLocked");
    if (ico) ico.src = state.captchaVerified ? ICO.ok : ICO.shield;
  }

  document.getElementById("wheel-verify-pill")?.addEventListener("click", () => {
    if (state.captchaVerified) return;
    haptic("impact", "light");
    HolidayAudio.click();
    HolidayAudio.stopVoice();
    showView("ready");
    resumeBgVideoIfAllowed();
  });

  function renderWheelResultText(res) {
    const it = WHEEL_ITEMS[res.sectorIndex] || WHEEL_ITEMS[1];
    const vIdx = Math.max(0, Math.min(it.variants.length - 1, Number(res.variantIndex || 0)));
    const pair = it.variants[vIdx] || it.variants[0];
    const loc = pair[state.lang] || pair.ru;
    document.getElementById("wr-badge").textContent = state.lang === "en" ? loc.badge : (res.badge || loc.badge);
    document.getElementById("wr-title").textContent = state.lang === "en" ? loc.title : (res.title || loc.title);
    document.getElementById("wr-text").textContent = state.lang === "en" ? loc.text : (res.text || loc.text);
    state.lastWheelVoiceUrl = wheelVoiceUrl(res.sectorIndex, vIdx, state.lang);
  }

  const LOCAL_FALLBACK_WISHES = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11];

  function updateWheelCounters(ws) {
    if (!ws) return;
    if (ws.totalSpins != null) {
      const wt = document.getElementById("ws-total");
      if (wt) wt.textContent = String(ws.totalSpins);
      const gs = document.getElementById("g-spins");
      if (gs) gs.textContent = String(ws.totalSpins);
    }
    if (ws.userSpins != null) {
      ["ws-mine", "g-my-spins"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(ws.userSpins);
      });
    }
    if (ws.userGiftsCount != null) {
      ["ws-my-gifts", "g-my-gifts"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(ws.userGiftsCount);
      });
    }
    if (ws.issuedTotal != null) updateGiveawayStats({ issuedTotal: ws.issuedTotal });
    if (typeof ws.captchaVerified === "boolean") {
      state.captchaVerified = ws.captchaVerified;
      updateWheelVerifyPill();
    }
    if (ws.giftChancePct != null) state.giftChancePct = Number(ws.giftChancePct);
    if (ws.giftChanceDailyStepPct != null) state.giftChanceDailyStepPct = Number(ws.giftChanceDailyStepPct);
    if (ws.giftChancePct != null || ws.giftChanceDailyStepPct != null) syncGiftChanceUI();
  }

  let wheelWonUrl = "";
  document.getElementById("btn-wr-open").addEventListener("click", () => {
    if (!wheelWonUrl) return;
    haptic("impact", "light");
    HolidayAudio.click();
    if (tg && tg.openLink) tg.openLink(wheelWonUrl);
    else window.open(wheelWonUrl, "_blank", "noopener");
  });

  if (wrVoiceBar) {
    wrVoiceBar.addEventListener("click", () => {
      haptic("impact", "light");
      if (!state.lastWheelRes) return;
      const url = wheelVoiceUrl(state.lastWheelRes.sectorIndex, state.lastWheelRes.variantIndex || 0, state.lang);
      HolidayAudio.playVoiceUrl(url, true);
    });
  }

  const wheelCanvas = document.getElementById("wheel-canvas");
  const wctx = wheelCanvas.getContext("2d", { alpha: true });
  const wheelPin = document.getElementById("wheel-pin");
  const wheelRes = document.getElementById("wheel-result");
  const btnSpin = document.getElementById("btn-spin");
  const btnSpinTxt = document.getElementById("btn-spin-txt");
  let ledPhase = 0;

  // ---------- 60 FPS OFFSCREEN PRE-BAKED WHEEL ENGINE (ZERO PER-FRAME GRADIENTS OR CLIPS!) ----------
  const W_SIZE = 600, W_CX = 300, W_CY = 300, W_R = 264;
  const bezelCanvases = [document.createElement("canvas"), document.createElement("canvas")];
  const discCanvas = document.createElement("canvas");
  const glossCanvas = document.createElement("canvas");
  [bezelCanvases[0], bezelCanvases[1], discCanvas, glossCanvas].forEach((c) => {
    c.width = W_SIZE;
    c.height = W_SIZE;
  });

  function bakeWheelBezelsAndGloss() {
    for (let phase = 0; phase < 2; phase++) {
      const c = bezelCanvases[phase].getContext("2d");
      c.clearRect(0, 0, W_SIZE, W_SIZE);
      const rimGrad = c.createRadialGradient(W_CX, W_CY, W_R - 4, W_CX, W_CY, W_R + 34);
      rimGrad.addColorStop(0, "#190f32");
      rimGrad.addColorStop(0.26, "#0f3023");
      rimGrad.addColorStop(0.66, "#2c112f");
      rimGrad.addColorStop(0.86, "#f8ec9e");
      rimGrad.addColorStop(0.95, "#cfa742");
      rimGrad.addColorStop(1, "#fff6be");
      c.beginPath();
      c.arc(W_CX, W_CY, W_R + 32, 0, Math.PI * 2);
      c.fillStyle = rimGrad;
      c.fill();

      c.beginPath();
      c.arc(W_CX, W_CY, W_R + 4, 0, Math.PI * 2);
      c.lineWidth = 3.6;
      c.strokeStyle = "#f8ec9e";
      c.stroke();

      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const bx = W_CX + Math.cos(a) * (W_R + 17);
        const by = W_CY + Math.sin(a) * (W_R + 17);
        const lit = (i + phase) % 2 === 0;
        const col = i % 4 === 0 ? "#fff3a8" : i % 4 === 1 ? "#ff3b62" : i % 4 === 2 ? "#5ef2a8" : "#b8b3ff";
        if (lit) {
          c.beginPath();
          c.arc(bx, by, 9, 0, Math.PI * 2);
          c.fillStyle = col;
          c.globalAlpha = 0.28;
          c.fill();
        }
        c.beginPath();
        c.arc(bx, by, lit ? 4.8 : 3.0, 0, Math.PI * 2);
        c.fillStyle = col;
        c.globalAlpha = lit ? 1 : 0.34;
        c.fill();
        c.globalAlpha = 1;
      }
    }

    const gctx = glossCanvas.getContext("2d");
    gctx.clearRect(0, 0, W_SIZE, W_SIZE);
    const gloss = gctx.createRadialGradient(W_CX, W_CY - 100, 20, W_CX, W_CY, W_R);
    gloss.addColorStop(0, "rgba(255,255,255,0.11)");
    gloss.addColorStop(0.55, "rgba(255,255,255,0.02)");
    gloss.addColorStop(1, "rgba(0,0,0,0.13)");
    gctx.beginPath();
    gctx.arc(W_CX, W_CY, W_R - 2, 0, Math.PI * 2);
    gctx.fillStyle = gloss;
    gctx.fill();
  }

  function bakeWheelDisc() {
    const c = discCanvas.getContext("2d");
    const n = WHEEL_ITEMS.length;
    const arc = (Math.PI * 2) / n;
    c.clearRect(0, 0, W_SIZE, W_SIZE);
    c.save();
    c.translate(W_CX, W_CY);
    c.rotate(-Math.PI / 2);

    for (let i = 0; i < n; i++) {
      const it = WHEEL_ITEMS[i];
      const isWinner = !state.wheelSpinning && state.wheelWinnerIndex === i;
      const a0 = i * arc - arc / 2;
      const a1 = a0 + arc;
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, W_R - 2, a0, a1);
      c.closePath();

      const sg = c.createRadialGradient(0, 0, 42, 0, 0, W_R);
      sg.addColorStop(0, it.bg1);
      sg.addColorStop(1, it.bg2);
      c.fillStyle = sg;
      c.fill();

      c.save();
      c.clip();
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, W_R - 2, a0 + arc * 0.2, a1 - arc * 0.2);
      c.closePath();
      c.fillStyle = isWinner
        ? "rgba(255,246,184,0.24)"
        : (it.jackpot ? "rgba(255,255,255,0.24)" : "rgba(248,236,158,0.06)");
      c.fill();
      c.fillStyle = it.jackpot ? "rgba(255,255,255,0.7)" : "rgba(248,236,158,0.36)";
      const mid = i * arc;
      for (const [rr, da, sz] of [[112, -0.14, 1.8], [160, 0.14, 2.1], [232, -0.16, 1.9], [236, 0.16, 1.7]]) {
        c.beginPath();
        c.arc(Math.cos(mid + da) * rr, Math.sin(mid + da) * rr, sz, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();

      c.lineWidth = isWinner ? 4.2 : ((it.jackpot || it.special) ? 3.2 : 1.7);
      c.strokeStyle = isWinner
        ? "#fff7b8"
        : (it.jackpot ? "#ff3259" : it.special ? "#fff3aa" : "rgba(248,236,158,0.6)");
      c.stroke();

      c.save();
      c.rotate(i * arc);
      const spImg = SPRITES[it.ico];
      const icoX = W_R - 38;
      c.beginPath();
      c.arc(icoX, 0, 21, 0, Math.PI * 2);
      c.fillStyle = it.jackpot ? "rgba(20,17,35,0.24)" : "rgba(248,236,158,0.13)";
      c.fill();
      c.lineWidth = 1.4;
      c.strokeStyle = it.jackpot ? "rgba(255,50,89,0.8)" : "rgba(248,236,158,0.48)";
      c.stroke();

      if (spImg && spImg.complete && spImg.naturalWidth > 0) {
        c.save();
        c.translate(icoX, 0);
        c.rotate(Math.PI / 2);
        c.drawImage(spImg, -18, -18, 36, 36);
        c.restore();
      }

      const lblMain = state.lang === "en" ? it.labelEn : it.label;
      const lblSub = state.lang === "en" ? it.subEn : it.sub;
      c.textAlign = "right";
      c.fillStyle = it.fg;
      c.font = (it.jackpot || it.special) ? "800 13px Inter, sans-serif" : "700 12px Inter, sans-serif";
      c.fillText(lblMain, W_R - 66, -2);
      c.font = (it.jackpot || it.special) ? "700 10px Inter, sans-serif" : "600 9.5px Inter, sans-serif";
      c.globalAlpha = (it.jackpot || it.special) ? 0.92 : 0.78;
      c.fillText(lblSub, W_R - 66, 11);
      c.globalAlpha = 1;
      c.restore();
    }

    for (let i = 0; i < n; i++) {
      const a = i * arc - arc / 2;
      const px = Math.cos(a) * (W_R - 5);
      const py = Math.sin(a) * (W_R - 5);
      c.beginPath();
      c.arc(px, py, 5.2, 0, Math.PI * 2);
      c.fillStyle = "#fff5b8";
      c.fill();
      c.lineWidth = 1.6;
      c.strokeStyle = "#9b721e";
      c.stroke();
    }
    c.restore();
    window.__wheelBaked = true;
  }

  bakeWheelBezelsAndGloss();
  bakeWheelDisc();

  let wheelDrawTotalMs = 0;
  let wheelDrawCount = 0;

  // ULTRA-FAST 0.3ms PER-FRAME WHEEL RENDERER (ONLY 3 GPU BLITS — ZERO ALLOCATIONS!)
  function drawWheel(angleRad) {
    if (!wctx) return;
    const t0 = performance.now();
    wctx.clearRect(0, 0, W_SIZE, W_SIZE);
    wctx.drawImage(bezelCanvases[ledPhase & 1], 0, 0);
    wctx.save();
    wctx.translate(W_CX, W_CY);
    wctx.rotate(angleRad);
    wctx.drawImage(discCanvas, -W_CX, -W_CY);
    wctx.restore();
    wctx.drawImage(glossCanvas, 0, 0);
    wheelDrawTotalMs += performance.now() - t0;
    wheelDrawCount++;
    if (wheelDrawCount % 10 === 0) {
      window.__wheelAvgDrawMs = Number((wheelDrawTotalMs / wheelDrawCount).toFixed(3));
    }
  }

  function openWheelView(silent) {
    if (!silent) {
      haptic("impact", "light");
      HolidayAudio.click();
    }
    // Pause background video while looking at Wheel to free phone H.264 decoder!
    if (bgVideo) try { bgVideo.pause(); } catch {}
    showView("wheel");
    drawWheel(state.wheelAngle);
  }

  document.getElementById("btn-open-wheel-1").addEventListener("click", () => openWheelView(false));
  document.getElementById("btn-open-wheel-2").addEventListener("click", () => {
    state.prevView = "gift";
    openWheelView(false);
  });
  document.getElementById("btn-wheel-back").addEventListener("click", () => {
    haptic("impact", "light");
    HolidayAudio.click();
    HolidayAudio.stopVoice();
    if (state.gifts.length > 0 || state.claim) renderGift(state.claim || state.gifts[0]);
    else if (state.prevView === "empty") showView("empty");
    else showView("ready");
    resumeBgVideoIfAllowed();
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
    const vIdx = Math.floor(Math.random() * it.variants.length);
    const pair = it.variants[vIdx] || it.variants[0];
    const loc = pair[state.lang] || pair.ru;
    const curTotal = parseInt(document.getElementById("ws-total").textContent || "0", 10) || 0;
    const curMine = parseInt(document.getElementById("ws-mine").textContent || "0", 10) || 0;
    return {
      sectorIndex: idx,
      variantIndex: vIdx,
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
    state.wheelWinnerIndex = -1;
    bakeWheelDisc();
    if (wheelStageEl) wheelStageEl.classList.remove("win-glow");
    btnSpin.disabled = true;
    btnSpinTxt.textContent = tr("btnSpinning");
    wheelRes.classList.add("hidden");
    HolidayAudio.stopVoice();
    // CRITICAL MOBILE FIX: Re-bless <audio id="wheel-audio"> & AudioContext SYNCHRONOUSLY inside spin tap!
    HolidayAudio.primeWheelVoiceSync();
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

    // Fetch server outcome IN PARALLEL while wheel is ALREADY spinning at 0ms!
    api("/api/wheel/spin", { lastIndex: state.wheelLastIndex, lastVariant: state.wheelLastVariant }, 3000)
      .then((r) => {
        if (r && r.ok) outcome = r;
      })
      .catch(() => {})
      .finally(() => {
        if (!outcome) outcome = pickLocalWheelOutcome();
        apiDone = true;
        // Prefetch MP3 as Blob ObjectURL during the 3.4s deceleration -> 0ms start on mobile!
        HolidayAudio.prefetchVoice(wheelVoiceUrl(outcome.sectorIndex, outcome.variantIndex || 0, state.lang));
      });

    let finished = false;
    let watchdogTimer = 0;

    function finishSpin() {
      if (finished) return;
      finished = true;
      if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = 0; }
      try {
        const res = outcome || pickLocalWheelOutcome();
        if (!decelStarted || performance.now() - decelT0 < decelDurMs - 60) {
          state.wheelAngle = ((-res.sectorIndex * arc) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        }
        const vIdx = Number(res.variantIndex || 0);
        state.lastWheelRes = res;
        state.wheelSpinning = false;
        state.wheelLastIndex = res.sectorIndex;
        state.wheelLastVariant = vIdx;
        state.wheelWinnerIndex = res.sectorIndex;
        markWishCollected(res.sectorIndex, vIdx);
        btnSpin.disabled = false;
        btnSpinTxt.textContent = tr("btnSpinAgain");
        updateWheelCounters(res);
        const isBig = Boolean(res.isJackpot || res.wonLink);
        wheelRes.className = "wheel-res" + (res.isJackpot ? " jackpot" : res.wonLink ? " special" : "");
        if (wheelStageEl) wheelStageEl.classList.add("win-glow");
        const item = WHEEL_ITEMS[res.sectorIndex] || WHEEL_ITEMS[1];
        const wrIco = document.getElementById("wr-ico");
        if (wrIco && ICO[item.ico]) wrIco.src = ICO[item.ico];
        renderWheelResultText(res);
        bakeWheelDisc();
        drawWheel(state.wheelAngle);
        const accBox = document.getElementById("wr-account-box");
        if (res.gifts && res.gifts.length) {
          syncUserGifts(res.gifts, state.claim);
        }
        if (res.wonLink) {
          wheelWonUrl = res.wonLink;
          if (!state.gifts.some((g) => g.link === res.wonLink)) {
            syncUserGifts([...state.gifts, { id: "wheel", source: "wheel", link: res.wonLink }], state.claim);
          }
          document.getElementById("wr-account-link").textContent = res.wonLink;
          accBox.classList.remove("hidden");
        } else {
          accBox.classList.add("hidden");
        }
        document.getElementById("wr-jackpot-cta").classList.toggle("hidden", !res.isJackpot);
        wheelRes.classList.remove("hidden");
        haptic("notify", "success");
        HolidayAudio.wheelWin(isBig);
        const vUrl = wheelVoiceUrl(res.sectorIndex, vIdx, state.lang);
        // Play stylized Ded Moroz / Santa voiceover right on top of the fading chime!
        HolidayAudio.playVoiceUrl(vUrl, false);
        spawnFireworks();
      } catch {
        state.wheelSpinning = false;
        btnSpin.disabled = false;
        btnSpinTxt.textContent = tr("btnSpinAgain");
      }
    }

    function animWheel(now) {
      if (finished) return;
      const dtSec = Math.min(0.06, Math.max(0.001, (now - prevT) / 1000));
      prevT = now;

      if (!decelStarted) {
        state.wheelAngle += 14.5 * dtSec;
        const elapsedLaunch = now - spinStartT;
        if ((apiDone && elapsedLaunch >= 450) || elapsedLaunch >= 3200) {
          if (!outcome) outcome = pickLocalWheelOutcome();
          decelStarted = true;
          decelT0 = now;
          decelStartAngle = state.wheelAngle;

          const targetMod = ((-outcome.sectorIndex * arc) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          let jitter = (Math.random() - 0.5) * arc * 0.36;
          if (outcome.sectorIndex === 1) jitter = arc * 0.28;
          if (outcome.sectorIndex === 11) jitter = -arc * 0.28;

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
    watchdogTimer = setTimeout(() => {
      if (!finished) finishSpin();
    }, 5600);
    requestAnimationFrame(animWheel);
  }

  btnSpin.addEventListener("click", spinWheel);
  document.getElementById("wheel-hub").addEventListener("click", spinWheel);
  drawWheel(0);

  // Lightweight 30 FPS Capped-DPR Snow + Fireworks Loop (auto-pauses when hidden or spinning!)
  const fx = document.getElementById("fx-canvas");
  const fctx = fx.getContext("2d");
  let W = 0, H = 0, flakes = [], sparks = [];

  function resizeFx() {
    const r = nwStage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    W = Math.max(280, r.width);
    H = Math.max(460, r.height);
    fx.width = Math.round(W * dpr);
    fx.height = Math.round(H * dpr);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!flakes.length) {
      for (let i = 0; i < 24; i++) {
        const col = i % 4 === 0 ? "248,236,158" : i % 6 === 0 ? "255,71,108" : "246,245,252";
        const a = (0.24 + Math.random() * 0.46).toFixed(2);
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.2 + Math.random() * 2.0,
          vy: 0.7 + Math.random() * 1.1,
          vx: (Math.random() - 0.5) * 0.45,
          fill: "rgba(" + col + "," + a + ")",
        });
      }
    }
  }

  function spawnFireworks() {
    for (let b = 0; b < 3; b++) {
      const bx = W * (0.25 + b * 0.25);
      const by = H * (0.25 + (b % 2) * 0.14);
      for (let i = 0; i < 24; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.4 + Math.random() * 5.0;
        sparks.push({
          x: bx, y: by,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.1,
          life: 1,
          r: 2 + Math.random() * 2.2,
          color: i % 3 === 0 ? "#f8ec9e" : i % 3 === 1 ? "#ff476c" : "#a9a5f3",
        });
      }
    }
  }

  let lastFxFrame = performance.now();
  let lastIdleLed = lastFxFrame;
  function fxLoop(now) {
    requestAnimationFrame(fxLoop);
    if (document.hidden) return;
    if (soundGate && !soundGate.classList.contains("hidden")) return;

    if (!state.wheelSpinning && !views.wheel.classList.contains("hidden") && now - lastIdleLed > 480) {
      lastIdleLed = now;
      ledPhase = (ledPhase + 1) % 2;
      drawWheel(state.wheelAngle);
    }

    // Throttle snow to 30 FPS & pause snow during active 60 FPS wheel spin unless fireworks are popping!
    if (state.wheelSpinning && sparks.length === 0) return;
    if (now - lastFxFrame < 33) return;
    lastFxFrame = now;

    fctx.clearRect(0, 0, W, H);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy; f.x += f.vx;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      if (f.x < -4) f.x = W + 4;
      if (f.x > W + 4) f.x = -4;
      fctx.beginPath();
      fctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      fctx.fillStyle = f.fill;
      fctx.fill();
    }
    if (sparks.length) {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vy += 0.12; s.life -= 0.032;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        fctx.globalAlpha = s.life;
        fctx.fillStyle = s.color;
        fctx.beginPath();
        fctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        fctx.fill();
      }
      fctx.globalAlpha = 1;
    }
  }

  window.addEventListener("resize", resizeFx);
  resizeFx();
  applyLang("ru");
  requestAnimationFrame(fxLoop);
  if (startOnWheel) openWheelView(true);
  initSession();
})();
