(function () {
  "use strict";

  // Keep SVG displacement refraction disabled on touch devices for smooth 60fps scrolling.
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const s = document.createElement("script");
    s.src = "./assets/refraction.js?v=20261230a";
    s.defer = true;
    document.body.appendChild(s);
  }

  const DEFAULT_ROOM = {
    name: "Blox Fruits — Private Server",
    hasCustomName: true,
    placeId: "2753915549",
    accessCode: "abc08ec5-e319-4784-bc91-55515786f9a4",
    linkCode: "",
    code: "",
    type: "Server",
    follow: ""
  };

  const DIGITS_RE = /^\d+$/;
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const SAFE_TOKEN_RE = /^[A-Za-z0-9_-]+$/;
  const ALLOWED_PROTOCOLS = new Set([
    "http:",
    "https:",
    "roblox:",
    "robloxmobile:",
    "robloxglobal:",
    "robloxvng:"
  ]);

  const PLAY_STORE_URLS = {
    vng: "https://play.google.com/store/apps/details?id=com.roblox.client.vnggames",
    global: "https://play.google.com/store/apps/details?id=com.roblox.client"
  };

  const RESOLVE_TIMEOUT_MS = 4500;
  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isInApp = /Zalo|FBAN|FBAV|Messenger|Instagram|Line|TikTok|BytedanceWebview/i.test(ua);

  const elRoomTitle = document.getElementById("roomTitle");
  const elModePill = document.getElementById("modePill");
  const elStatusDot = document.getElementById("statusDot");
  const elInAppWarn = document.getElementById("inAppWarn");
  const elBtnAuto = document.getElementById("btnAuto");
  const elAndroidBtnRow = document.getElementById("androidBtnRow");
  const elPlatformNote = document.getElementById("platformNote");
  const elBtnVng = document.getElementById("btnVng");
  const elBtnGlobal = document.getElementById("btnGlobal");
  const elBtnCopyDeep = document.getElementById("btnCopyDeep");
  const elMetaInfo = document.getElementById("metaInfo");
  const elToast = document.getElementById("toast");

  const elGenDetails = document.getElementById("genDetails");
  const elGenSummary = document.getElementById("genSummary");
  const elGenCollapse = document.getElementById("genCollapse");
  const elGenChevText = document.getElementById("genChevText");
  const elInRaw = document.getElementById("inRaw");
  const elInPlace = document.getElementById("inPlace");
  const elInName = document.getElementById("inName");
  const elInCode = document.getElementById("inCode");
  const elInFollow = document.getElementById("inFollow");
  const elBtnGen = document.getElementById("btnGen");
  const elOutBox = document.getElementById("outBox");

  const elCounterImg = document.getElementById("visitorCounter");
  const elCounterBox = document.getElementById("counterBox");
  const elCounterHairline = document.getElementById("counterHairline");

  const elQrModal = document.getElementById("qrModal");
  const elBtnVietQR = document.getElementById("btnVietQR");
  const elBtnCloseQR = document.getElementById("btnCloseQR");
  const elBtnCloseQR2 = document.getElementById("btnCloseQR2");

  let toastTimer = null;

  if (isInApp) {
    elInAppWarn.style.display = "block";
  }

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.remove("show"), 2000);
  }

  function refreshRefraction() {
    if (window.LiquidGlassRefraction && typeof window.LiquidGlassRefraction.refresh === "function") {
      requestAnimationFrame(() => window.LiquidGlassRefraction.refresh());
    }
  }

  function renderMeta(lines, isError) {
    const nodes = lines.map((line) => {
      const div = document.createElement("div");
      div.textContent = line;
      return div;
    });
    elMetaInfo.classList.toggle("is-error", Boolean(isError));
    elMetaInfo.replaceChildren(...nodes);
  }

  function setJoinControlsEnabled(enabled) {
    [elBtnAuto, elBtnVng, elBtnGlobal].forEach((btn) => {
      if (enabled) {
        btn.removeAttribute("aria-disabled");
        btn.removeAttribute("tabindex");
      } else {
        btn.removeAttribute("href");
        btn.setAttribute("aria-disabled", "true");
        btn.setAttribute("tabindex", "-1");
      }
    });
    elBtnCopyDeep.disabled = !enabled;
  }

  async function copyTextWithFallback(text, successMsg, fallbackEl) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      } catch {}
    }

    if (fallbackEl) {
      try {
        const range = document.createRange();
        range.selectNodeContents(fallbackEl);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } catch {}
    }

    window.prompt("Copy link bên dưới:", text);
  }

  function getActiveConfig() {
    const p = new URLSearchParams(window.location.search);
    const read = (key) => (p.get(key) || "").trim();

    const placeId = read("placeId");
    const accessCode = read("accessCode");
    const linkCode = read("linkCode");
    const code = read("code");
    const follow = read("follow");
    const hasParams = Boolean(placeId || accessCode || linkCode || code || follow);

    if (!hasParams) {
      return { ...DEFAULT_ROOM };
    }

    const name = read("name").slice(0, 120);
    const type = read("type") || "Server";

    return {
      name,
      hasCustomName: Boolean(name),
      placeId,
      accessCode,
      linkCode,
      code,
      type,
      follow
    };
  }

  function buildPathAndMeta(cfg) {
    if (cfg.code) {
      const shareType = cfg.type || "Server";
      if (!SAFE_TOKEN_RE.test(cfg.code)) {
        return {
          valid: false,
          modeLabel: "Không hợp lệ",
          fallbackTitle: "Mã chia sẻ không hợp lệ",
          path: "",
          meta: [`Share Code không hợp lệ: ${cfg.code}`]
        };
      }
      if (!SAFE_TOKEN_RE.test(shareType)) {
        return {
          valid: false,
          modeLabel: "Không hợp lệ",
          fallbackTitle: "Loại link không hợp lệ",
          path: "",
          meta: [`Type không hợp lệ: ${shareType}`]
        };
      }
      return {
        valid: true,
        modeLabel: "Link mời phòng",
        fallbackTitle: "Phòng VIP Roblox (sẵn sàng vào)",
        path: `navigation/share_links?code=${encodeURIComponent(cfg.code)}&type=${encodeURIComponent(shareType)}`,
        meta: [`Mã chia sẻ: ${cfg.code}`, ...(shareType !== "Server" ? [`Loại: ${shareType}`] : [])]
      };
    }

    if (cfg.follow) {
      if (!DIGITS_RE.test(cfg.follow)) {
        return {
          valid: false,
          modeLabel: "Không hợp lệ",
          fallbackTitle: "User ID không hợp lệ",
          path: "",
          meta: [`User ID không hợp lệ: ${cfg.follow}`]
        };
      }
      return {
        valid: true,
        modeLabel: "Join bạn bè",
        fallbackTitle: "Vào phòng theo bạn bè",
        path: `experiences/start?followUserId=${encodeURIComponent(cfg.follow)}`,
        meta: [`User ID: ${cfg.follow}`]
      };
    }

    if (cfg.placeId && !DIGITS_RE.test(cfg.placeId)) {
      return {
        valid: false,
        modeLabel: "Không hợp lệ",
        fallbackTitle: "Place ID không hợp lệ",
        path: "",
        meta: [`Place ID không hợp lệ: ${cfg.placeId}`]
      };
    }

    if (cfg.placeId && cfg.accessCode) {
      if (!UUID_RE.test(cfg.accessCode)) {
        return {
          valid: false,
          modeLabel: "Không hợp lệ",
          fallbackTitle: "Access Code không hợp lệ",
          path: "",
          meta: [`Place ID: ${cfg.placeId}`, `Access Code không hợp lệ: ${cfg.accessCode}`]
        };
      }
      return {
        valid: true,
        modeLabel: "Phòng riêng",
        fallbackTitle: "Phòng VIP Roblox",
        path: `experiences/start?placeId=${encodeURIComponent(cfg.placeId)}&accessCode=${encodeURIComponent(cfg.accessCode)}`,
        meta: [`Place ID: ${cfg.placeId}`, `Access Code: ${cfg.accessCode}`]
      };
    }

    if (cfg.placeId && cfg.linkCode) {
      if (!SAFE_TOKEN_RE.test(cfg.linkCode)) {
        return {
          valid: false,
          modeLabel: "Không hợp lệ",
          fallbackTitle: "Link Code không hợp lệ",
          path: "",
          meta: [`Place ID: ${cfg.placeId}`, `Link Code không hợp lệ: ${cfg.linkCode}`]
        };
      }
      return {
        valid: true,
        modeLabel: "Phòng riêng",
        fallbackTitle: "Phòng VIP Roblox",
        path: `experiences/start?placeId=${encodeURIComponent(cfg.placeId)}&linkCode=${encodeURIComponent(cfg.linkCode)}`,
        meta: [`Place ID: ${cfg.placeId}`, `Link Code: ${cfg.linkCode}`]
      };
    }

    if (cfg.placeId) {
      return {
        valid: true,
        modeLabel: "Trải nghiệm",
        fallbackTitle: "Game Roblox",
        path: `experiences/start?placeId=${encodeURIComponent(cfg.placeId)}`,
        meta: [`Place ID: ${cfg.placeId}`]
      };
    }

    return {
      valid: false,
      modeLabel: "Thiếu Place ID",
      fallbackTitle: "Thiếu Place ID cho mã phòng",
      path: "",
      meta: [
        cfg.accessCode
          ? `Access Code cần đi kèm Place ID: ${cfg.accessCode}`
          : `Link Code cần đi kèm Place ID: ${cfg.linkCode}`
      ]
    };
  }

  async function fetchJsonWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function autoResolveTitle(cfg) {
    if (cfg.hasCustomName) return;

    if (cfg.follow) {
      if (!DIGITS_RE.test(cfg.follow)) return;
      const u = await fetchJsonWithTimeout(
        `https://users.roproxy.com/v1/users/${encodeURIComponent(cfg.follow)}`,
        RESOLVE_TIMEOUT_MS
      );
      if (u && typeof u.displayName === "string" && u.displayName.trim()) {
        const handle = typeof u.name === "string" && u.name.trim() ? ` (@${u.name.trim()})` : "";
        const title = `Join theo ${u.displayName.trim()}${handle}`;
        elRoomTitle.textContent = title;
        document.title = `${title} — Roblox Quick Join`;
      }
      return;
    }

    if (cfg.placeId && DIGITS_RE.test(cfg.placeId)) {
      const d1 = await fetchJsonWithTimeout(
        `https://apis.roproxy.com/universes/v1/places/${encodeURIComponent(cfg.placeId)}/universe`,
        RESOLVE_TIMEOUT_MS
      );
      const universeId = d1 && d1.universeId !== undefined && d1.universeId !== null ? String(d1.universeId) : "";
      if (!DIGITS_RE.test(universeId)) return;

      const d2 = await fetchJsonWithTimeout(
        `https://games.roproxy.com/v1/games?universeIds=${encodeURIComponent(universeId)}`,
        RESOLVE_TIMEOUT_MS
      );
      const game = d2 && Array.isArray(d2.data) ? d2.data[0] : null;
      if (game && typeof game.name === "string" && game.name.trim()) {
        const suffix = (cfg.accessCode || cfg.linkCode) ? " — Private Server" : "";
        const title = `${game.name.trim()}${suffix}`;
        elRoomTitle.textContent = title;
        document.title = `${title} — Roblox Quick Join`;
      }
    }
  }

  function makeUrls(path) {
    const autoUrl = `roblox://${path}`;
    if (isAndroid) {
      const vngFallback = encodeURIComponent(PLAY_STORE_URLS.vng);
      const globalFallback = encodeURIComponent(PLAY_STORE_URLS.global);
      return {
        autoUrl,
        vngUrl: `intent://${path}#Intent;scheme=roblox;package=com.roblox.client.vnggames;S.browser_fallback_url=${vngFallback};end`,
        globalUrl: `intent://${path}#Intent;scheme=roblox;package=com.roblox.client;S.browser_fallback_url=${globalFallback};end`
      };
    }
    // Non-Android (iOS / PC): robloxvng:// and robloxglobal:// are not reliable/standard,
    // so only expose the unified roblox:// action.
    return { autoUrl, vngUrl: "", globalUrl: "" };
  }

  // Initial room setup
  const cfg = getActiveConfig();
  const room = buildPathAndMeta(cfg);
  const initialTitle = room.valid ? (cfg.name || room.fallbackTitle) : room.fallbackTitle;

  elRoomTitle.textContent = initialTitle;
  document.title = `${initialTitle} — Roblox Quick Join`;
  elModePill.textContent = room.modeLabel;
  elStatusDot.classList.toggle("is-error", !room.valid);
  renderMeta(room.meta, !room.valid);

  let activeAutoUrl = "";

  if (room.valid) {
    const urls = makeUrls(room.path);
    activeAutoUrl = urls.autoUrl;
    elBtnAuto.href = urls.autoUrl;
    setJoinControlsEnabled(true);

    if (isAndroid) {
      elBtnVng.href = urls.vngUrl;
      elBtnGlobal.href = urls.globalUrl;
      elAndroidBtnRow.hidden = false;
      elPlatformNote.hidden = true;
    } else {
      elAndroidBtnRow.hidden = true;
      elPlatformNote.hidden = false;
    }

    autoResolveTitle(cfg);
  } else {
    setJoinControlsEnabled(false);
    elAndroidBtnRow.hidden = !isAndroid;
    elPlatformNote.hidden = true;
  }

  elBtnCopyDeep.addEventListener("click", () => {
    if (!activeAutoUrl) return;
    copyTextWithFallback(activeAutoUrl, "Đã copy deep link", null);
  });

  // Visitor counter graceful fallback if blocked or unreachable
  function hideCounter() {
    elCounterBox.hidden = true;
    elCounterHairline.hidden = true;
  }
  elCounterImg.addEventListener("error", hideCounter);
  if (elCounterImg.complete && elCounterImg.naturalWidth === 0) {
    hideCounter();
  }

  // VietQR modal with scroll lock & keyboard focus management
  let lastFocusedEl = null;

  function getFocusableInModal() {
    return Array.from(
      elQrModal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
  }

  function openQR() {
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : elBtnVietQR;
    elQrModal.classList.add("open");
    elQrModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    void elQrModal.offsetWidth;
    elBtnCloseQR.focus();
  }

  function closeQR() {
    if (!elQrModal.classList.contains("open")) return;
    elQrModal.classList.remove("open");
    elQrModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    } else {
      elBtnVietQR.focus();
    }
    lastFocusedEl = null;
  }

  elBtnVietQR.addEventListener("click", openQR);
  elBtnCloseQR.addEventListener("click", closeQR);
  elBtnCloseQR2.addEventListener("click", closeQR);
  elQrModal.addEventListener("click", (e) => {
    if (e.target === elQrModal) closeQR();
  });

  document.addEventListener("keydown", (e) => {
    if (!elQrModal.classList.contains("open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeQR();
      return;
    }
    if (e.key === "Tab") {
      const focusables = getFocusableInModal();
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !elQrModal.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !elQrModal.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Generator drawer smooth expand/collapse animation + refraction refresh
  elGenDetails.classList.add("js-ready");
  let drawerTimer = null;
  let drawerExpanded = elGenDetails.open;
  let drawerExpectedOpen = elGenDetails.open;
  const reducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");

  function syncDrawerLabel(isOpen) {
    elGenChevText.textContent = isOpen ? "Thu gọn" : "Mở rộng";
  }

  function finishDrawerAnimation(shouldStayOpen) {
    drawerTimer = null;
    if (!shouldStayOpen) {
      drawerExpectedOpen = false;
      elGenDetails.open = false;
    }
    elGenDetails.classList.remove("is-animating");
    refreshRefraction();
  }

  function setDrawerOpen(nextOpen) {
    clearTimeout(drawerTimer);
    drawerExpanded = nextOpen;
    syncDrawerLabel(nextOpen);

    if (reducedMotionMq.matches) {
      drawerExpectedOpen = nextOpen;
      elGenDetails.open = nextOpen;
      elGenDetails.classList.toggle("is-open", nextOpen);
      elGenDetails.classList.remove("is-animating");
      refreshRefraction();
      return;
    }

    elGenDetails.classList.add("is-animating");

    if (nextOpen) {
      drawerExpectedOpen = true;
      if (!elGenDetails.open) {
        elGenDetails.open = true;
      }
      // Force initial 0fr layout before adding .is-open so the transition runs cleanly
      void elGenCollapse.offsetHeight;
      elGenDetails.classList.add("is-open");
      drawerTimer = setTimeout(() => finishDrawerAnimation(true), 320);
    } else {
      elGenDetails.classList.remove("is-open");
      drawerTimer = setTimeout(() => finishDrawerAnimation(false), 320);
    }
  }

  if (drawerExpanded) {
    elGenDetails.classList.add("is-open");
    syncDrawerLabel(true);
  }

  elGenSummary.addEventListener("click", (e) => {
    e.preventDefault();
    setDrawerOpen(!drawerExpanded);
  });

  // Fallback when <details>.open is toggled externally (e.g. find-in-page or scripts).
  // Native 'toggle' fires asynchronously, so compare against drawerExpectedOpen.
  elGenDetails.addEventListener("toggle", () => {
    if (elGenDetails.open === drawerExpectedOpen) return;
    clearTimeout(drawerTimer);
    drawerExpanded = elGenDetails.open;
    drawerExpectedOpen = elGenDetails.open;
    elGenDetails.classList.toggle("is-open", drawerExpanded);
    elGenDetails.classList.remove("is-animating");
    syncDrawerLabel(drawerExpanded);
    refreshRefraction();
  });

  // Explicit generator state so manual edits never keep stale /share or follow values
  const genState = {
    isShareLink: false,
    shareType: "Server"
  };

  function resetGenState() {
    genState.isShareLink = false;
    genState.shareType = "Server";
  }

  function parseRawRobloxUrl(raw) {
    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw);
    const candidate = hasScheme ? raw : `https://${raw}`;
    let parsed;
    try {
      parsed = new URL(candidate);
    } catch {
      return null;
    }
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed;
  }

  elInRaw.addEventListener("input", () => {
    const raw = elInRaw.value.trim();
    if (!raw) {
      elInPlace.value = "";
      elInCode.value = "";
      elInFollow.value = "";
      resetGenState();
      return;
    }

    const u = parseRawRobloxUrl(raw);
    if (!u) return;

    const q = u.searchParams;
    const pathMatch = u.pathname.match(/\/games\/(\d+)/);
    const placeId = (q.get("placeId") || (pathMatch ? pathMatch[1] : "")).trim();
    const accessCode = (q.get("accessCode") || "").trim();
    const linkCode = (q.get("privateServerLinkCode") || q.get("linkCode") || "").trim();
    const shareCode = (q.get("code") || "").trim();
    const follow = (q.get("followUserId") || q.get("follow") || "").trim();
    const rawType = (q.get("type") || "").trim();
    const isSharePath = /\/share(_links)?(\/|$)/i.test(u.pathname);

    resetGenState();

    if (follow) {
      elInFollow.value = follow;
      elInPlace.value = "";
      elInCode.value = "";
      return;
    }

    if (isSharePath && shareCode) {
      elInPlace.value = "";
      elInCode.value = shareCode;
      elInFollow.value = "";
      genState.isShareLink = true;
      genState.shareType = rawType && SAFE_TOKEN_RE.test(rawType) ? rawType : "Server";
      return;
    }

    elInPlace.value = placeId;
    elInCode.value = accessCode || linkCode || shareCode;
    elInFollow.value = "";
  });

  elInPlace.addEventListener("input", () => {
    if (elInPlace.value.trim()) {
      elInFollow.value = "";
      resetGenState();
    }
  });

  elInCode.addEventListener("input", () => {
    const val = elInCode.value.trim();
    if (val) {
      elInFollow.value = "";
      if (UUID_RE.test(val)) {
        resetGenState();
      }
    } else {
      resetGenState();
    }
  });

  elInFollow.addEventListener("input", () => {
    if (elInFollow.value.trim()) {
      elInPlace.value = "";
      elInCode.value = "";
      resetGenState();
    }
  });

  elBtnGen.addEventListener("click", () => {
    const placeId = elInPlace.value.trim();
    const codeVal = elInCode.value.trim();
    const follow = elInFollow.value.trim();
    const name = elInName.value.trim().slice(0, 120);
    const isUuid = UUID_RE.test(codeVal);

    const out = new URL(window.location.href);
    out.search = "";
    out.hash = "";

    if (follow) {
      if (!DIGITS_RE.test(follow)) {
        showToast("User ID chỉ được chứa chữ số");
        return;
      }
      out.searchParams.set("follow", follow);
    } else if (isUuid && !placeId) {
      showToast("Access Code (UUID) bắt buộc phải có Place ID");
      return;
    } else if (codeVal && (genState.isShareLink || (!placeId && !isUuid))) {
      if (!SAFE_TOKEN_RE.test(codeVal)) {
        showToast("Share Code không hợp lệ");
        return;
      }
      out.searchParams.set("code", codeVal);
      out.searchParams.set("type", genState.shareType || "Server");
    } else if (placeId && codeVal) {
      if (!DIGITS_RE.test(placeId)) {
        showToast("Place ID chỉ được chứa chữ số");
        return;
      }
      if (!isUuid && !SAFE_TOKEN_RE.test(codeVal)) {
        showToast("Mã phòng không hợp lệ");
        return;
      }
      out.searchParams.set("placeId", placeId);
      out.searchParams.set(isUuid ? "accessCode" : "linkCode", codeVal);
    } else if (placeId) {
      if (!DIGITS_RE.test(placeId)) {
        showToast("Place ID chỉ được chứa chữ số");
        return;
      }
      out.searchParams.set("placeId", placeId);
    } else {
      showToast("Nhập Place ID, Share Code hoặc User ID trước");
      return;
    }

    if (name) {
      out.searchParams.set("name", name);
    }

    const finalUrl = out.toString();
    elOutBox.textContent = finalUrl;
    elOutBox.style.display = "block";
    refreshRefraction();

    copyTextWithFallback(finalUrl, "Đã tạo và copy link share", elOutBox);
  });
})();
