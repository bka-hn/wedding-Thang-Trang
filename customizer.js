(function () {
  // 1. Safe stubs & tracker shield so 0 errors and 0 external tracker calls happen on GitHub Pages
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.fbq = window.fbq || function () {};
  window.ttq = window.ttq || { track: function () {}, page: function () {}, load: function () {}, identify: function () {} };
  window.clarity = window.clarity || function () {};
  window.grecaptcha = window.grecaptcha || { ready: function (cb) { if (typeof cb === "function") cb(); }, execute: function () { return Promise.resolve("static-ok"); }, render: function () { return 0; }, reset: function () {} };
  window.turnstile = window.turnstile || { render: function () { return "static"; }, reset: function () {}, remove: function () {} };

  var BLOCKED_HOSTS = /(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|googleads\.g\.doubleclick\.net|connect\.facebook\.net|facebook\.com\/tr|analytics\.tiktok\.com|clarity\.ms|sentry\.io|vercel-insights\.com|hotjar\.com|openfpcdn\.io|(?:^|\/)G-[A-Z0-9]{8,})/i;

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    var origBeacon = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) {
      try { if (typeof url === "string" && BLOCKED_HOSTS.test(url)) return true; } catch (e) {}
      return origBeacon(url, data);
    };
  }

  try {
    var origCreateEl = document.createElement.bind(document);
    document.createElement = function (tag, opts) {
      var el = origCreateEl(tag, opts);
      if (String(tag).toLowerCase() === "script") {
        var origSetAttr = el.setAttribute.bind(el);
        el.setAttribute = function (k, v) {
          if (String(k).toLowerCase() === "src" && typeof v === "string" && BLOCKED_HOSTS.test(v)) return;
          return origSetAttr(k, v);
        };
        try {
          var desc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src");
          if (desc && desc.set) {
            Object.defineProperty(el, "src", {
              get: function () { return desc.get.call(this); },
              set: function (v) { if (typeof v === "string" && BLOCKED_HOSTS.test(v)) return; desc.set.call(this, v); },
              configurable: true
            });
          }
        } catch (e) {}
      }
      return el;
    };
  } catch (e) {}

  // 2. LocalStorage-backed static API responder (+ optional Webhook forwarding for real RSVPs & Wishes)
  var LS_LIKES = "wedding_thang_trang_likes_v1";
  var LS_WISHES = "wedding_thang_trang_wishes_v1";
  var LS_RSVPS = "wedding_thang_trang_rsvps_v1";

  function readLs(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function writeLs(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function jsonResponse(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    }));
  }

  function forwardWebhook(type, payload) {
    try {
      var cfg = window.WEDDING_CONFIG || {};
      if (!cfg.webhookUrl || !/^https?:\/\//i.test(cfg.webhookUrl)) return;
      origFetch(cfg.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ type: type, timestamp: new Date().toISOString(), data: payload })
      }).catch(function () {});
    } catch (e) {}
  }

  function handleStaticApi(url, method, bodyText) {
    var m = (method || "GET").toUpperCase();
    var body = {};
    try { if (bodyText) body = JSON.parse(bodyText); } catch (e) {}

    if (/\/api\/auth\/session/i.test(url)) return jsonResponse({});
    if (/\/api\/auth\/csrf/i.test(url)) return jsonResponse({ csrfToken: "static-csrf" });
    if (/\/api\/auth\//i.test(url)) return jsonResponse({ ok: true });

    if (/\/_api\/gifts\/animated-gift/i.test(url)) {
      return jsonResponse({
        success: true,
        gifts: [{
          id: "0e916cc4-b6a1-49fe-a781-02578a51b5b5",
          code: "biubiu",
          title: "Bắn tim",
          type: "animated",
          price: 0,
          bgKey: "gifts/bg/biubiu.png",
          binKey: "gifts/bin/biubiu.bin",
          thumbKey: "gifts/thumb/biubiu.png"
        }]
      });
    }
    if (/\/_api\/(?:showcase\/)?gifts\/received\//i.test(url)) {
      return jsonResponse({ success: true, gifts: [] });
    }
    if (/\/_api\/pages\/[^/]+\/likes/i.test(url)) {
      var likes = Number(readLs(LS_LIKES, 128)) || 128;
      if (m === "POST") { likes += 1; writeLs(LS_LIKES, likes); }
      return jsonResponse({ success: true, likes: likes });
    }
    if (/\/_api\/(?:templates|pages)\/[^/]+\/views/i.test(url)) {
      return jsonResponse({ success: true, views: 1 });
    }
    if (/\/_api\/(?:showcase\/)?messages/i.test(url)) {
      var list = readLs(LS_WISHES, []);
      if (m === "POST") {
        var item = {
          id: "w_" + Date.now(),
          senderName: String(body.senderName || body.name || "Khách mời").slice(0, 80),
          content: String(body.content || body.message || "").slice(0, 500),
          createdAt: new Date().toISOString()
        };
        list.unshift(item);
        writeLs(LS_WISHES, list.slice(0, 100));
        forwardWebhook("wish", item);
        return jsonResponse({ success: true, message: item, data: item });
      }
      return jsonResponse({ success: true, messages: list });
    }
    if (/\/_api\/(?:pages|guests)\/.*\/rsvp/i.test(url)) {
      var rsvps = readLs(LS_RSVPS, []);
      var rec = Object.assign({ id: "r_" + Date.now(), createdAt: new Date().toISOString() }, body);
      rsvps.unshift(rec);
      writeLs(LS_RSVPS, rsvps.slice(0, 200));
      forwardWebhook("rsvp", rec);
      return jsonResponse({ success: true, rsvp: rec });
    }
    return jsonResponse({ success: true });
  }

  var origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = function (input, init) {
      try {
        var url = typeof input === "string" ? input : (input && input.url ? input.url : "");
        if (BLOCKED_HOSTS.test(url)) return jsonResponse({});
        if (/(\/_api\/|\/api\/auth\/)/.test(url)) {
          var method = (init && init.method) || (input && input.method) || "GET";
          var bodyStr = (init && typeof init.body === "string") ? init.body : "";
          return handleStaticApi(url, method, bodyStr);
        }
      } catch (e) {}
      return origFetch.call(this, input, init);
    };
  }

  var origXhrOpen = XMLHttpRequest.prototype.open;
  var origXhrSend = XMLHttpRequest.prototype.send;
  var origXhrSetHeader = XMLHttpRequest.prototype.setRequestHeader;
  var origXhrGetHeader = XMLHttpRequest.prototype.getResponseHeader;
  var origXhrGetAllHeaders = XMLHttpRequest.prototype.getAllResponseHeaders;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__clMethod = method;
    this.__clUrl = typeof url === "string" ? url : "";
    if (BLOCKED_HOSTS.test(this.__clUrl) || /(\/_api\/|\/api\/auth\/)/.test(this.__clUrl)) {
      this.__clStaticIntercept = true;
      return;
    }
    this.__clStaticIntercept = false;
    return origXhrOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
    if (this.__clStaticIntercept) return;
    return origXhrSetHeader.apply(this, arguments);
  };
  XMLHttpRequest.prototype.getResponseHeader = function (k) {
    if (this.__clStaticIntercept) {
      return String(k || "").toLowerCase() === "content-type" ? "application/json; charset=utf-8" : null;
    }
    return origXhrGetHeader.apply(this, arguments);
  };
  XMLHttpRequest.prototype.getAllResponseHeaders = function () {
    if (this.__clStaticIntercept) return "content-type: application/json; charset=utf-8\r\n";
    return origXhrGetAllHeaders.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function (body) {
    if (this.__clStaticIntercept) {
      var self = this;
      handleStaticApi(self.__clUrl, self.__clMethod, typeof body === "string" ? body : "").then(function (resp) {
        return resp.text();
      }).then(function (txt) {
        try {
          Object.defineProperty(self, "readyState", { value: 4, configurable: true });
          Object.defineProperty(self, "status", { value: 200, configurable: true });
          Object.defineProperty(self, "statusText", { value: "OK", configurable: true });
          Object.defineProperty(self, "responseText", { value: txt, configurable: true });
          Object.defineProperty(self, "response", { value: txt, configurable: true });
        } catch (e) {}
        if (typeof self.onreadystatechange === "function") self.onreadystatechange();
        if (typeof self.onload === "function") self.onload();
        if (typeof self.onloadend === "function") self.onloadend();
      });
      return;
    }
    return origXhrSend.apply(this, arguments);
  };

  window.alert = function (msg) { try { console.info("[Wedding Info]:", msg); } catch (e) {} };

  // 3. Premium styling: hide CineLove watermark & top-left edit buttons, show real guest wishes in #blessing-box, add smooth petals, heart-burst effect & sleek phone FAB!
  var CUSTOM_CSS = [
    ".snowflakes{display:none!important;visibility:hidden!important;opacity:0!important}",
    ".watermark,.toolbar-toggle-button,.fixed.top-2.left-2{display:none!important;visibility:hidden!important;pointer-events:none!important}",
    "@keyframes w-fall-a{0%{transform:translate3d(0,-10vh,0) rotate(0deg);opacity:0}10%{opacity:.95}50%{transform:translate3d(26px,50vh,0) rotate(175deg);opacity:.9}90%{opacity:.85}100%{transform:translate3d(-18px,108vh,0) rotate(355deg);opacity:0}}",
    "@keyframes w-fall-b{0%{transform:translate3d(0,-10vh,0) rotate(0deg);opacity:0}10%{opacity:.95}50%{transform:translate3d(-24px,48vh,0) rotate(-165deg);opacity:.9}90%{opacity:.85}100%{transform:translate3d(20px,108vh,0) rotate(-345deg);opacity:0}}",
    "@keyframes w-heart-fly{0%{transform:translate3d(0,0,0) scale(.4) rotate(0deg);opacity:1}20%{transform:translate3d(var(--dx1),var(--dy1),0) scale(1.15) rotate(var(--rot));opacity:1}100%{transform:translate3d(var(--dx2),var(--dy2),0) scale(.85) rotate(var(--rot2));opacity:0}}",
    ".w-heart-burst{position:fixed;inset:0;pointer-events:none;z-index:9999999;overflow:hidden}",
    ".w-heart-p{position:fixed;bottom:56px;will-change:transform,opacity;animation:w-heart-fly 2.2s cubic-bezier(.16,.84,.44,1) forwards;user-select:none;filter:drop-shadow(0 3px 6px rgba(225,29,72,.35))}",
    ".w-snow-layer{position:fixed;inset:0;pointer-events:none;z-index:9990;overflow:hidden}",
    ".w-snow-item{position:absolute;top:-34px;will-change:transform,opacity;animation-name:w-fall-a;animation-timing-function:linear;animation-iteration-count:infinite;user-select:none}",
    ".w-snow-item.alt{animation-name:w-fall-b}",
    ".w-contact-bar{position:fixed;right:12px;bottom:76px;z-index:9992;display:flex;flex-direction:column;align-items:flex-end;gap:7px;font-family:'Quicksand',system-ui,sans-serif}",
    ".w-contact-menu{display:none;flex-direction:column;gap:7px;align-items:flex-end;margin-bottom:2px}",
    ".w-contact-bar.open .w-contact-menu{display:flex}",
    ".w-contact-fab{width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(138,13,13,.92);color:#fff;font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.24);backdrop-filter:blur(6px);transition:transform .16s ease}",
    ".w-contact-fab:hover{transform:scale(1.06)}",
    ".w-contact-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 13px;border-radius:999px;background:rgba(138,13,13,.94);color:#fff;font-size:12px;font-weight:700;text-decoration:none;box-shadow:0 6px 18px rgba(0,0,0,.24);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.28);white-space:nowrap}",
    ".w-contact-btn.bride{background:rgba(190,24,93,.94)}",
    "@media(max-width:520px){.w-contact-bar{right:10px;bottom:72px}}",
    "[data-node-id='o06UC0RYvH'],[data-node-id='Cwh7NCugke'],[data-node-id='o06UC0RYvH'] *,[data-node-id='Cwh7NCugke'] *{font-family:'Quicksand',sans-serif!important;font-weight:700!important;font-synthesis:none!important;-webkit-font-smoothing:antialiased!important;line-height:1.55!important}",
    ".w-qr-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;align-items:stretch!important;gap:10px!important}",
    ".w-qr-col{display:flex!important;flex-direction:column!important;height:100%!important;min-width:0!important}",
    ".w-qr-card{display:flex!important;flex-direction:column!important;align-items:center!important;height:100%!important;width:100%!important;min-width:0!important}",
    ".w-qr-head{width:100%!important;min-height:22px!important;display:flex!important;align-items:center!important;justify-content:center!important;text-align:center!important;white-space:nowrap!important;font-family:'Quicksand',system-ui,sans-serif!important;font-weight:700!important;font-size:12.5px!important;line-height:1.25!important;color:#44403c!important;margin-bottom:6px!important}",
    ".w-qr-box{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:space-between!important;flex:1 1 auto!important;width:100%!important;padding:12px 8px 11px!important;box-sizing:border-box!important;border-radius:14px!important}",
    ".w-qr-imgwrap{width:112px!important;height:112px!important;background:#fff!important;border-radius:10px!important;padding:4px!important;border:1px solid #e7e5e4!important;box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;margin-bottom:8px!important}",
    ".w-qr-imgwrap img{width:100%!important;height:100%!important;object-fit:contain!important}",
    ".w-qr-meta{display:flex!important;flex-direction:column!important;align-items:center!important;width:100%!important;gap:2px!important}",
    ".w-qr-name{display:block!important;white-space:nowrap!important;font-family:'Quicksand',system-ui,sans-serif!important;font-size:11px!important;font-weight:700!important;line-height:1.3!important;letter-spacing:-0.15px!important;color:#292524!important;margin:0!important}",
    ".w-qr-bank{display:block!important;white-space:nowrap!important;font-family:'Quicksand',system-ui,sans-serif!important;font-size:11px!important;font-weight:500!important;line-height:1.3!important;color:#78716c!important;margin:0!important}",
    ".w-qr-acc{display:block!important;white-space:nowrap!important;font-size:11.5px!important;font-weight:600!important;color:#44403c!important;margin-top:1px!important}",
    ".w-qr-copy{margin-top:8px!important;padding:4px 12px!important;font-size:11.5px!important;font-weight:600!important}",
    "@media(max-width:374px){.w-qr-name{font-size:10px!important}.w-qr-head{font-size:11.5px!important}.w-qr-imgwrap{width:98px!important;height:98px!important}}"
  ].join("");

  var PETAL_SVG_1 = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 2C15 5 20 8.5 19.5 14.5C19 19 15.5 22 12 22C8.5 22 5 19 4.5 14.5C4 8.5 9 5 12 2Z" fill="#ffb3c6"/><path d="M12 4C13.5 7 15 11 12 20C9 11 10.5 7 12 4Z" fill="#ff758f" fill-opacity="0.45"/></svg>';
  var PETAL_SVG_2 = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2C16 4 21 9 18 16C16 20 12 22 10 21C6 19 4 14 6 9C8 5 10 3 12 2Z" fill="#ffc2d4"/></svg>';

  function ensureStyle() {
    if (!document.head || document.getElementById("w-custom-style")) return;
    var st = document.createElement("style");
    st.id = "w-custom-style";
    st.textContent = CUSTOM_CSS;
    document.head.appendChild(st);
  }

  // Joyful heart-shooting fountain whenever guest clicks "Bắn tim"!
  function shootHeartsBurst() {
    if (!document.body) return;
    ensureStyle();
    var layer = document.getElementById("w-heart-burst");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "w-heart-burst";
      layer.className = "w-heart-burst";
      document.body.appendChild(layer);
    }
    var icons = ["❤️", "💖", "💗", "💘", "💕", "🥰", "🌸", "✨"];
    for (var i = 0; i < 22; i++) {
      var sp = document.createElement("span");
      sp.className = "w-heart-p";
      sp.textContent = icons[i % icons.length];
      var startX = 12 + Math.random() * 76;
      var dx1 = ((Math.random() - 0.5) * 90).toFixed(0) + "px";
      var dy1 = (-120 - Math.random() * 140).toFixed(0) + "px";
      var dx2 = ((Math.random() - 0.5) * 160).toFixed(0) + "px";
      var dy2 = (-420 - Math.random() * 340).toFixed(0) + "px";
      var rot = ((Math.random() - 0.5) * 40).toFixed(0) + "deg";
      var rot2 = ((Math.random() - 0.5) * 90).toFixed(0) + "deg";
      sp.style.left = startX.toFixed(1) + "%";
      sp.style.fontSize = (18 + Math.round(Math.random() * 18)) + "px";
      sp.style.animationDelay = (i * 0.045).toFixed(2) + "s";
      sp.style.setProperty("--dx1", dx1);
      sp.style.setProperty("--dy1", dy1);
      sp.style.setProperty("--dx2", dx2);
      sp.style.setProperty("--dy2", dy2);
      sp.style.setProperty("--rot", rot);
      sp.style.setProperty("--rot2", rot2);
      layer.appendChild(sp);
      setTimeout((function (node) { return function () { if (node && node.parentNode) node.parentNode.removeChild(node); }; })(sp), 2900);
    }
  }
  window.addEventListener("w-shoot-hearts", shootHeartsBurst);

  // Redirect the bottom-toolbar gift-box icon to open the couple's REAL VietQR modal (OCB & Techcombank) instead of CineLove's paid virtual gift drawer
  document.addEventListener("click", function (ev) {
    var giftBtn = ev.target && ev.target.closest && ev.target.closest("#cinelove-gift-button");
    if (!giftBtn) return;
    var qrNode = document.querySelector('[data-node-id="xFiKdlWhK2"]');
    if (!qrNode) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    var target = qrNode.querySelector("img") || qrNode.querySelector('[style*="cursor"]') || qrNode;
    if (target && typeof target.click === "function") target.click();
  }, true);

  function mountFallingEffect() {
    if (!document.body) return;
    var cfg = window.WEDDING_CONFIG || {};
    var eff = cfg.fallingEffect || "flowers";
    var host = document.getElementById("w-snow-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "w-snow-host";
      document.body.appendChild(host);
    }
    if (host.getAttribute("data-eff") === eff) return;
    host.setAttribute("data-eff", eff);
    if (!eff || eff === "none") { host.innerHTML = ""; return; }
    var sets = {
      hearts: ["❤️", "💖", "💗", "💕"],
      flowers: [PETAL_SVG_1, PETAL_SVG_2, "🌸", PETAL_SVG_1, "🌺"],
      snowflakes: ["❄️", "❅", "❆"],
      stars: ["⭐", "✨", "🌟"],
      mix: ["❤️", PETAL_SVG_1, "🌸", "💕"]
    };
    var pool = sets[eff] || sets.flowers;
    var count = eff === "flowers" ? 16 : 12;
    var html = "";
    for (var i = 0; i < count; i++) {
      var sym = pool[i % pool.length];
      var leftPct = ((i * (94 / count) + 3) % 95).toFixed(1);
      var dur = (7 + (i % 5) * 1.8).toFixed(1);
      var delay = (-((i * 1.15) % 7.5)).toFixed(1);
      var size = (14 + (i % 4) * 4);
      var cls = (i % 2 === 1) ? "w-snow-item alt" : "w-snow-item";
      html += '<span class="' + cls + '" style="left:' + leftPct + '%;font-size:' + size + 'px;animation-duration:' + dur + 's;animation-delay:' + delay + 's">' + sym + '</span>';
    }
    host.innerHTML = '<div class="w-snow-layer" aria-hidden="true">' + html + '</div>';
  }

  function mountContactBar() {
    if (!document.body || document.getElementById("w-contact-bar")) return;
    var cfg = window.WEDDING_CONFIG || {};
    var p = cfg.phones;
    if (!p || (!p.groomNumber && !p.brideNumber)) return;
    var bar = document.createElement("div");
    bar.id = "w-contact-bar";
    bar.className = "w-contact-bar";
    var menuHtml = "";
    if (p.groomNumber) {
      var gClean = String(p.groomNumber).replace(/\s+/g, "");
      menuHtml += '<a class="w-contact-btn" href="tel:' + gClean + '">📞 ' + (p.groomLabel || "Chú rể") + ' · ' + p.groomNumber + '</a>';
    }
    if (p.brideNumber) {
      var bClean = String(p.brideNumber).replace(/\s+/g, "");
      menuHtml += '<a class="w-contact-btn bride" href="tel:' + bClean + '">📞 ' + (p.brideLabel || "Cô dâu") + ' · ' + p.brideNumber + '</a>';
    }
    bar.innerHTML =
      '<div class="w-contact-menu">' + menuHtml + '</div>' +
      '<button type="button" class="w-contact-fab" id="w-contact-toggle" aria-label="Gọi điện liên hệ" title="Liên hệ Chú rể & Cô dâu">📞</button>';
    document.body.appendChild(bar);
    var toggle = document.getElementById("w-contact-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        bar.classList.toggle("open");
      });
    }
  }

  // Smooth auto-scroll on the ACTUAL inner Craft.js scroll container (stops immediately on user touch/wheel/click)
  var scrollRaf = null;
  var scrollStopped = false;
  function getScrollContainer() {
    var inner = document.querySelector('[class*="customScroll"]');
    if (inner && inner.scrollHeight > inner.clientHeight + 200) return inner;
    return document.scrollingElement || document.documentElement;
  }
  function startAutoScroll() {
    var cfg = window.WEDDING_CONFIG || {};
    if (!cfg.autoScroll || scrollStopped || scrollRaf) return;
    var sc = getScrollContainer();
    var last = 0;
    function step(ts) {
      if (scrollStopped) { scrollRaf = null; return; }
      if (last) {
        var dt = Math.min(ts - last, 50);
        sc.scrollTop += dt * 0.036;
        if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 6) {
          scrollRaf = null;
          return;
        }
      }
      last = ts;
      scrollRaf = requestAnimationFrame(step);
    }
    scrollRaf = requestAnimationFrame(step);
  }
  ["wheel", "touchstart", "mousedown", "keydown"].forEach(function (ev) {
    window.addEventListener(ev, function () {
      scrollStopped = true;
      if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = null; }
    }, { passive: true });
  });

  // 4. Patch exact Craft.js nodes post-hydration (preserving typography, layout & responsive remounts!)
  function setNodeText(nodeId, value, isHtml) {
    if (!value) return;
    var root = document.querySelector('[data-node-id="' + nodeId + '"]');
    if (!root) return;
    var target = root.querySelector('[data-w-leaf="1"]');
    if (!target) {
      var walker = root.querySelectorAll("a,p,h1,h2,h3,span,div");
      for (var i = walker.length - 1; i >= 0; i--) {
        var el = walker[i];
        var hasText = false;
        for (var k = 0; k < el.childNodes.length; k++) {
          if (el.childNodes[k].nodeType === 3 && el.childNodes[k].nodeValue.trim()) { hasText = true; break; }
        }
        if (hasText) {
          if (el.tagName === "DIV" && el.parentElement && root.contains(el.parentElement)) {
            var pHas = false;
            for (var m = 0; m < el.parentElement.childNodes.length; m++) {
              if (el.parentElement.childNodes[m].nodeType === 3 && el.parentElement.childNodes[m].nodeValue.trim()) { pHas = true; break; }
            }
            if (pHas) el = el.parentElement;
          }
          target = el;
          target.setAttribute("data-w-leaf", "1");
          break;
        }
      }
    }
    if (!target) return;
    if (isHtml) {
      if (target.innerHTML !== value) target.innerHTML = value;
    } else {
      if (target.textContent !== value) target.textContent = value;
    }
  }

  function setNodeLink(nodeId, href) {
    if (!href) return;
    var root = document.querySelector('[data-node-id="' + nodeId + '"]');
    if (!root) return;
    var a = root.querySelector("a[href]") || root.closest("a[href]");
    if (a) a.setAttribute("href", href);
    root.dataset.clMapUrl = href;
    if (!root.dataset.clMapBound) {
      root.dataset.clMapBound = "1";
      root.style.cursor = "pointer";
      root.addEventListener("click", function (ev) {
        if (!root.querySelector("a[href]")) {
          ev.preventDefault();
          ev.stopPropagation();
          window.open(root.dataset.clMapUrl, "_blank", "noopener");
        }
      }, true);
    }
  }

  function patchCalendar() {
    var cfg = window.WEDDING_CONFIG || {};
    var m = String(cfg.weddingDateIso || "2026-12-27").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return;
    var year = parseInt(m[1], 10);
    var month = parseInt(m[2], 10);
    var day1 = parseInt(m[3], 10);
    var m2 = String(cfg.secondaryDateIso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    var day2 = (m2 && parseInt(m2[1], 10) === year && parseInt(m2[2], 10) === month) ? parseInt(m2[3], 10) : null;

    document.querySelectorAll(".calendar.componentBOX .template-no-style").forEach(function (grid) {
      var sig = year + "-" + month + "-" + day1 + "-" + (day2 || "");
      if (grid.getAttribute("data-w-cal") === sig) return;
      grid.setAttribute("data-w-cal", sig);
      var firstDow = new Date(year, month - 1, 1).getDay();
      var emptyCount = (firstDow + 6) % 7; // Mon=0..Sun=6
      var daysInMonth = new Date(year, month, 0).getDate();
      var html = "";
      for (var e = 0; e < emptyCount; e++) html += '<div class="empty"><div></div></div>';
      for (var d = 1; d <= daysInMonth; d++) {
        if (d === day1 || d === day2) {
          html += '<div><img class="heart-date" src="./_cdn/assets/assets/plugins/calen_heart_1.png" alt="Ngày sự kiện"/><div class="colorF">' + d + '</div></div>';
        } else {
          html += '<div><div>' + d + '</div></div>';
        }
      }
      grid.innerHTML = html;
    });
  }

  var cdTimer = null;
  function updateCountdownNow() {
    var cfg = window.WEDDING_CONFIG || {};
    var targetMs = Date.parse(cfg.countdownTargetIso || "2026-12-27T09:00:00+07:00");
    if (isNaN(targetMs)) return;
    var diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
    var d = Math.floor(diff / 86400);
    var h = Math.floor((diff % 86400) / 3600);
    var m = Math.floor((diff % 3600) / 60);
    var s = diff % 60;
    var vals = [String(d), String(h).padStart(2, "0"), String(m).padStart(2, "0"), String(s).padStart(2, "0")];
    document.querySelectorAll(".countdown.componentBOX").forEach(function (cd) {
      var cols = cd.children;
      if (cols.length >= 4) {
        for (var i = 0; i < 4; i++) {
          var numEl = cols[i].children[0];
          if (numEl && numEl.textContent !== vals[i]) numEl.textContent = vals[i];
        }
      }
    });
  }
  function startCountdown() {
    if (cdTimer) return;
    updateCountdownNow();
    cdTimer = setInterval(updateCountdownNow, 250);
  }

  function applyConfig() {
    var cfg = window.WEDDING_CONFIG;
    if (!cfg) return;
    ensureStyle();
    mountFallingEffect();
    mountContactBar();

    if (cfg.pageTitle && document.title !== cfg.pageTitle) document.title = cfg.pageTitle;

    setNodeText("3W_JLuREJ8", cfg.groomShort, false);
    setNodeText("OqH_eITLxf", cfg.brideShort, false);
    setNodeText("mlD0QDAQYC", cfg.groomFull, false);
    setNodeText("2vbfsqIXvs", cfg.brideFull, false);
    setNodeText("FjkY1Loh-Z", cfg.coupleDisplay, false);

    if (cfg.groomParents) {
      if (cfg.groomParents.father || cfg.groomParents.mother) {
        setNodeText("o06UC0RYvH", (cfg.groomParents.father || "") + "<div>" + (cfg.groomParents.mother || "") + "</div>", true);
      }
      if (cfg.groomParents.address) setNodeText("uQefaXj6Yk", cfg.groomParents.address, false);
    }
    if (cfg.brideParents) {
      if (cfg.brideParents.father || cfg.brideParents.mother) {
        setNodeText("Cwh7NCugke", (cfg.brideParents.father || "") + "<div>" + (cfg.brideParents.mother || "") + "</div>", true);
      }
      if (cfg.brideParents.address) setNodeText("vFfnp4lZos", cfg.brideParents.address, false);
    }

    setNodeText("vmkKYVicxS", cfg.coverPartyTime, false);
    setNodeText("eJW1DNy0gL", cfg.coverPartyDate, false);
    setNodeText("vnwy9HHTuK", cfg.coverCeremonyTime, false);
    setNodeText("aZXGL2huI2", cfg.coverCeremonyDate, false);
    setNodeText("d-ZlFW6oWj", cfg.calendarMonthTitle, false);

    var ev = cfg.events || {};
    if (ev.groomParty) {
      setNodeText("CgRpDZ66qX", ev.groomParty.time, false);
      setNodeText("hIOm5gzbRS", ev.groomParty.date, false);
      setNodeText("t0X7EJkGaO", ev.groomParty.lunarDate, false);
      setNodeText("YdS9XHN3GD", ev.groomParty.venue, false);
      setNodeText("Zx3akeOzzV", ev.groomParty.address, false);
      setNodeLink("4WfRT_ygLS", ev.groomParty.mapUrl);
    }
    if (ev.brideParty) {
      setNodeText("y2E_gpsdqY", ev.brideParty.time, false);
      setNodeText("-dE5-XiLTg", ev.brideParty.date, false);
      setNodeText("WXUR7hz3JS", ev.brideParty.lunarDate, false);
      setNodeText("p_HRSMXAgM", ev.brideParty.venue, false);
      setNodeText("p-CgYpZyGu", ev.brideParty.address, false);
      setNodeLink("ffhTLj2vsA", ev.brideParty.mapUrl);
    }
    if (ev.vuQuy) {
      setNodeText("-oDsT-4U9P", ev.vuQuy.time, false);
      setNodeText("htdC7YYpVX", ev.vuQuy.day, false);
      setNodeText("etetaMfrSG", ev.vuQuy.month, false);
      setNodeText("26cHb_nQyS", ev.vuQuy.year, false);
      setNodeText("tpsQT2riiq", ev.vuQuy.lunarDate, false);
      setNodeText("ScsVAX_WGX", ev.vuQuy.venue, false);
      setNodeLink("8A6z2O4ZXB", ev.vuQuy.mapUrl);
    }
    if (ev.thanhHon) {
      setNodeText("3ppIbNjcrY", ev.thanhHon.time, false);
      setNodeText("drv8DF_MKc", ev.thanhHon.day, false);
      setNodeText("SMN8PbTXP_", ev.thanhHon.month, false);
      setNodeText("7DW_8VXbpC", ev.thanhHon.year, false);
      setNodeText("798a4DSTft", ev.thanhHon.lunarDate, false);
      setNodeText("5H1N5bi_Nu", ev.thanhHon.venue, false);
      setNodeLink("oubOrReWeS", ev.thanhHon.mapUrl);
    }

    if (cfg.invitationQuote) setNodeText("iQQnyYK8s6", cfg.invitationQuote, true);
    if (cfg.closingQuote) setNodeText("xw9IMghgc8", cfg.closingQuote, true);

    patchCalendar();
    startCountdown();

    // Fix small Vietnamese typo in original template RSVP label ("khách mới" -> "khách mời")
    document.querySelectorAll(".rsvp-form label").forEach(function (lb) {
      if (lb.textContent && lb.textContent.indexOf("khách mới") >= 0) {
        lb.textContent = lb.textContent.replace(/khách mới/g, "khách mời");
      }
    });

    // Expose accessible role/label on the bottom-bar gift button so screen readers & tests can activate it directly
    var gb = document.getElementById("cinelove-gift-button");
    if (gb && !gb.getAttribute("role")) {
      gb.setAttribute("role", "button");
      gb.setAttribute("tabindex", "0");
      gb.setAttribute("aria-label", "Hộp mừng cưới");
    }

    // Hide any CineLove branding or template preview CTA ("Chỉnh sửa mẫu này")
    document.querySelectorAll('a[href*="cinelove.me"], a[href*="/editor-template/"], button, a').forEach(function (el) {
      if (el.closest("#w-contact-bar")) return;
      var href = el.getAttribute("href") || "";
      var t = (el.textContent || "").trim();
      if (href.indexOf("cinelove.me") >= 0 || href.indexOf("/editor-template/") >= 0 || /^(chỉnh sửa mẫu này|dùng mẫu này|tạo thiệp giống mẫu này)$/i.test(t)) {
        el.style.display = "none";
      }
    });
  }

  function showGuestBadge() {
    var cfg = window.WEDDING_CONFIG || {};
    if (cfg.showGuestGreetingBadge === false) return;
    if (document.getElementById("wedding-guest-badge")) return;
    var params = new URLSearchParams(window.location.search);
    var guest = (params.get("guest") || params.get("khach") || params.get("to") || "").trim();
    if (!guest) return;
    var badge = document.createElement("div");
    badge.id = "wedding-guest-badge";
    badge.style.cssText = "position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:9999;background:rgba(138,13,13,0.92);color:#fff;padding:8px 18px;border-radius:999px;font-family:'Quicksand',system-ui,sans-serif;font-size:13.5px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,0.22);backdrop-filter:blur(6px);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis;letter-spacing:0.2px;border:1px solid rgba(255,255,255,0.25)";
    badge.textContent = "Trân trọng kính mời: " + guest;
    document.body.appendChild(badge);
  }

  function eagerImg(img) {
    try {
      if (img && img.tagName === "IMG" && img.getAttribute("loading") === "lazy") {
        img.setAttribute("loading", "eager");
      }
    } catch (e) {}
  }

  // Capture RSVP form submission even in standalone mode
  document.addEventListener("submit", function (ev) {
    try {
      var form = ev.target;
      if (!form || !form.closest || !form.closest(".rsvp-form")) return;
      var nameInp = form.querySelector('input[name="rsvp-name"]');
      var name = nameInp ? nameInp.value.trim() : "";
      if (!name) return;
      var attendInp = form.querySelector('input[name="rsvp-attendance"]:checked');
      var countSel = form.querySelector("#rsvp-attendee-count");
      var sideInp = form.querySelector('input[name="rsvp-guest-side"]:checked');
      var rec = {
        id: "r_" + Date.now(),
        name: name,
        willAttend: attendInp ? attendInp.value === "yes" : true,
        attendeeCount: countSel ? Number(countSel.value || 1) : 1,
        guestSide: sideInp ? sideInp.value : "groom",
        createdAt: new Date().toISOString()
      };
      var rsvps = readLs(LS_RSVPS, []);
      rsvps.unshift(rec);
      writeLs(LS_RSVPS, rsvps.slice(0, 200));
      forwardWebhook("rsvp", rec);
    } catch (e) {}
  }, true);

  function bootAfterHydration() {
    document.querySelectorAll("img").forEach(eagerImg);
    var reTimer = null;
    function triggerApply(delay) {
      if (reTimer) clearTimeout(reTimer);
      reTimer = setTimeout(function () {
        reTimer = null;
        applyConfig();
        showGuestBadge();
      }, delay || 140);
    }

    // Wait for window load + small settle so React 19 finishes hydrating cleanly (0 #418 errors on both slow 4G and desktop!)
    setTimeout(function () { applyConfig(); showGuestBadge(); }, 250);
    setTimeout(function () { applyConfig(); showGuestBadge(); startAutoScroll(); }, 1100);
    setTimeout(function () { applyConfig(); }, 2400);

    // Re-apply cleanly if viewport switches mobile <-> desktop
    window.addEventListener("resize", function () { triggerApply(180); });

    if (typeof MutationObserver === "function" && document.body) {
      new MutationObserver(function (muts) {
        var needApply = false;
        for (var i = 0; i < muts.length; i++) {
          var t = muts[i].target;
          if (t && t.closest && (t.closest("#w-snow-host") || t.closest("#w-contact-bar") || t.closest(".calendar.componentBOX") || t.closest(".countdown.componentBOX"))) continue;
          var nodes = muts[i].addedNodes;
          for (var j = 0; j < nodes.length; j++) {
            var n = nodes[j];
            if (n && n.nodeType === 1) {
              needApply = true;
              if (n.tagName === "IMG") eagerImg(n);
              else if (n.querySelectorAll) n.querySelectorAll("img").forEach(eagerImg);
            }
          }
        }
        if (needApply) triggerApply(140);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "complete") bootAfterHydration();
  else window.addEventListener("load", bootAfterHydration, { once: true });
})();
