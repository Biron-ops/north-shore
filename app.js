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

    function dibujar(i, forzar) {
      const j = masCercano(i);
      if (j < 0 || (j === dibujado && !forzar)) return;
      cubrir(canvas, ctx, cuadros[j]);
      if (fctx && fondo.offsetParent !== null) cubrir(fondo, fctx, cuadros[j]);
      dibujado = j;
    }

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      if (fondo) { fondo.width = 160; fondo.height = Math.max(1, Math.round(160 * fondo.clientHeight / (fondo.clientWidth || 1))); }
      dibujado = -1;
      dibujar(Math.round(actual), true);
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
      dibujar(Math.round(actual));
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

  /* ── Video de la tienda: se reproduce solo cuando está en pantalla ──── */
  const vid = document.querySelector(".telefono video");
  if (vid && !reducir) {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) vid.play().catch(() => {}); else vid.pause(); }, { threshold: 0.3 }).observe(vid);
  }

  /* ── WhatsApp (solo si hay número cargado en config.js) ──────────────── */
  const num = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
  if (num.length >= 10) {
    const href = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => { a.href = href; a.hidden = false; });
  }
})();
