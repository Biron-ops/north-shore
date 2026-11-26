(() => {
  const S = window.SITE || {};
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── Scroll que reproduce el video ───────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  const fondo = cine && cine.querySelector(".cine-fondo");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const fctx = fondo && fondo.getContext("2d");
    const total = S.frames.total;
    const src = (i) => S.frames.desktop.replace("{n}", String(i + 1).padStart(4, "0"));
    const cuadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let actual = 0, dibujado = -1;

    const cargar = (i) => {
      if (cuadros[i]) return cuadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(actual) === i || dibujado === -1) dibujar(i, true); };
      return (cuadros[i] = img);
    };

    cargar(0);
    if (!reducir) {
      const cola = [];
      for (const paso of [8, 4, 2, 1]) for (let i = 0; i < total; i += paso) if (!cola.includes(i)) cola.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < cola.length; n++) cargar(cola[k++]); if (k < cola.length) setTimeout(lote, 40); };
      lote();
    }

    const listo = (i) => cuadros[i] && cuadros[i].complete && cuadros[i].naturalWidth;
    const masCercano = (i) => {
      for (let d = 0; d < total; d++) {
        if (listo(i - d)) return i - d;
        if (listo(i + d)) return i + d;
      }
      return -1;
    };

    const cubrir = (c, cx, img) => {
      const cw = c.width, ch = c.height;
      const e = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * e, h = img.naturalHeight * e;
      cx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    };

    // Fundido entre cuadros vecinos: el movimiento se ve continuo aunque haya pocos cuadros
    function dibujar(pos, forzar) {
      const base = Math.floor(pos), frac = Math.round((pos - base) * 6) / 6;
      const j = masCercano(base);
      if (j < 0) return;
      const sig = j === base && frac > 0 && listo(base + 1) ? base + 1 : -1;
      const clave = j + (sig >= 0 ? frac : 0);
      if (clave === dibujado && !forzar) return;
      ctx.globalAlpha = 1;
      cubrir(canvas, ctx, cuadros[j]);
      if (sig >= 0) { ctx.globalAlpha = frac; cubrir(canvas, ctx, cuadros[sig]); ctx.globalAlpha = 1; }
      if (fctx && fondo.offsetParent !== null) cubrir(fondo, fctx, cuadros[frac > .5 && sig >= 0 ? sig : j]);
      dibujado = clave;
    }

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      if (fondo) { fondo.width = 160; fondo.height = Math.max(1, Math.round(160 * fondo.clientHeight / (fondo.clientWidth || 1))); }
      dibujado = -1;
      dibujar(actual, true);
    };

    const progreso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    const actualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };

    const cuadro = () => {
      const objetivo = progreso() * (total - 1);
      actual += (objetivo - actual) * 0.2;
      if (Math.abs(objetivo - actual) < 0.05) actual = objetivo;
      dibujar(actual);
      actualizarMomentos(actual / (total - 1));
      requestAnimationFrame(cuadro);
    };

    addEventListener("resize", ajustar);
    ajustar();
    if (reducir) actualizarMomentos(0);
    else requestAnimationFrame(cuadro);
  }

  /* ── Parallax suave en la foto del curso ─────────────────────────────── */
  const artes = reducir ? [] : [...document.querySelectorAll(".arte")];
  if (artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -50).toFixed(1)}px, 0) scale(1.08)`;
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /* ── Encabezado, botón flotante, revelar ─────────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const oscuras = [...document.querySelectorAll(".seccion--oceano")];
  const alScroll = () => {
    const pasoApertura = cine ? scrollY > cine.offsetHeight - innerHeight * 0.9 : scrollY > 40;
    const enOscura = oscuras.some((s) => { const r = s.getBoundingClientRect(); return r.top < 60 && r.bottom > 60; });
    topo.classList.toggle("rolou", pasoApertura);
    topo.classList.toggle("oscuro", pasoApertura && enOscura);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6);
  };
  addEventListener("scroll", alScroll, { passive: true });
  alScroll();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Sonido ambiente (audio del video de la tienda) ──────────────────── */
  const audio = document.querySelector(".ambiente");
  const vid = document.querySelector(".pantalla--tienda video");
  const botonesSonido = [...document.querySelectorAll("[data-sonido]")];
  const flotante = document.querySelector(".sonido");
  let elegido = localStorage.getItem("ns-sonido"); // "si" | "no" | null
  let enVista = false;

  const pintarSonido = () => {
    const on = audio && !audio.paused;
    document.body.classList.toggle("sonando", on);
    botonesSonido.forEach((b) => {
      b.setAttribute("aria-label", on ? "Silenciar sonido" : "Activar sonido");
      b.setAttribute("aria-pressed", String(on));
    });
    const t = document.querySelector(".pantalla-sonido-texto");
    if (t) t.textContent = on ? "Sonando · tocá para silenciar" : "Activá el sonido";
    const f = document.querySelector(".sonido-texto");
    if (f) f.textContent = on ? "Sonando" : "Sonido";
    const h = document.querySelector(".boton-sonido-texto");
    if (h) h.textContent = on ? "Música sonando" : "Activar música";
  };

  const fundir = (hasta, ms, fin) => {
    clearInterval(audio._fundido);
    const desde = audio.volume, t0 = Date.now();
    audio._fundido = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      audio.volume = Math.max(0, Math.min(1, desde + (hasta - desde) * k));
      if (k >= 1) { clearInterval(audio._fundido); fin && fin(); }
    }, 40);
  };

  const prender = () => {
    if (!audio || !audio.paused) return;
    audio.volume = 0;
    audio.play().then(() => { fundir(0.7, 1200); pintarSonido(); sincronizar(); }).catch(() => {});
  };
  const apagar = () => { if (audio && !audio.paused) fundir(0, 500, () => { audio.pause(); pintarSonido(); }); };

  // El video de la tienda sigue al audio para que imagen y sonido coincidan
  function sincronizar() {
    if (!vid || !enVista) return;
    if (audio && !audio.paused && Math.abs(vid.currentTime - audio.currentTime) > 0.25) {
      try { vid.currentTime = audio.currentTime % (vid.duration || 18); } catch (e) {}
    }
    if (vid.paused) vid.play().catch(() => {});
  }

  if (audio) {
    botonesSonido.forEach((b) => b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (audio.paused) { elegido = "si"; prender(); } else { elegido = "no"; apagar(); }
      localStorage.setItem("ns-sonido", elegido);
    }));
    // Los navegadores piden un toque del usuario antes de sonar: arrancamos con el primero
    const primerToque = (e) => {
      if (e && e.target && e.target.closest && e.target.closest("[data-sonido]")) return;
      if (elegido !== "no") prender();
      gestos.forEach((g) => removeEventListener(g, primerToque, true));
    };
    const gestos = ["pointerdown", "touchend", "click", "keydown"];
    gestos.forEach((g) => addEventListener(g, primerToque, true));
    if (elegido !== "no") audio.play().then(() => { audio.volume = 0; fundir(0.7, 1200); pintarSonido(); }).catch(() => {});
    if (flotante && elegido === null) flotante.classList.add("sonido-aviso");
    document.addEventListener("visibilitychange", () => { if (document.hidden && !audio.paused) audio.pause(), (audio.dataset.oculto = "1"); else if (!document.hidden && audio.dataset.oculto) { delete audio.dataset.oculto; prender(); } });
    audio.addEventListener("play", pintarSonido);
    audio.addEventListener("pause", pintarSonido);
    setInterval(sincronizar, 1000);
  }

  if (vid) {
    new IntersectionObserver(([e]) => {
      enVista = e.isIntersecting;
      if (enVista && !reducir) sincronizar(); else vid.pause();
    }, { threshold: 0.25 }).observe(vid);
  }

  // Video de la escuela: corre solo cuando está en pantalla
  const vidEscuela = document.querySelector(".pantalla:not(.pantalla--tienda) video");
  if (vidEscuela && !reducir) {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) vidEscuela.play().catch(() => {}); else vidEscuela.pause(); }, { threshold: 0.25 }).observe(vidEscuela);
  }

  /* ── WhatsApp (solo si hay número cargado en config.js) ──────────────── */
  const num = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
  if (num.length >= 10) {
    const href = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => { a.href = href; a.hidden = false; });
  }
})();
