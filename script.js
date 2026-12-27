/* ==========================================
   BLITZ-GAMES - SCRIPT
   ========================================== */
(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function isReduced() {
    return prefersReduced.matches;
  }

  /* ------------------------------------------
     NAV / HEADER
     ------------------------------------------ */
  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');

  function updateHeader() {
    if (!header) return;
    if (window.scrollY > 10) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  }

  function closeMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.classList.remove('is-open');
    navMenu.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Menü öffnen');
  }

  function openMenu() {
    if (!navToggle || !navMenu) return;
    navToggle.classList.add('is-open');
    navMenu.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Menü schließen');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.contains('is-open');
      if (isOpen) closeMenu(); else openMenu();
    });

    navMenu.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', () => {
        closeMenu();
      });
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!navMenu.classList.contains('is-open')) return;
      if (header && header.contains(e.target)) return;
      closeMenu();
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navMenu.classList.contains('is-open')) {
        closeMenu();
        navToggle.focus();
      }
    });

    // Reset on resize to desktop
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (window.innerWidth > 820) {
          closeMenu();
        }
      }, 100);
    });
  }

  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  /* ------------------------------------------
     SMOOTH SCROLL WITH HEADER OFFSET
     ------------------------------------------ */
  function getHeaderOffset() {
    return header ? header.offsetHeight + 20 : 90;
  }

  function smoothScrollTo(target) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - getHeaderOffset();
    window.scrollTo({
      top: Math.max(0, top),
      behavior: isReduced() ? 'auto' : 'smooth'
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        smoothScrollTo(target);
        // Update hash without jump
        history.pushState(null, '', href);
      }
    });
  });
  /* ------------------------------------------
     HERO CANVAS (floating blocks + particles)
     ------------------------------------------ */
  const canvas = document.getElementById('hero-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let particles = [];
  let blocks = [];
  let animId = null;
  let canvasW = 0;
  let canvasH = 0;
  let dpr = 1;

  function rand(min, max) { return Math.random() * (max - min) + min; }

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const hero = canvas.parentElement;
    const rect = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasW = rect.width;
    canvasH = rect.height;
    canvas.width = Math.floor(canvasW * dpr);
    canvas.height = Math.floor(canvasH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticles() {
    particles = [];
    blocks = [];
    const area = canvasW * canvasH;
    const particleCount = Math.max(18, Math.min(46, Math.floor(area / 22000)));
    const blockCount = Math.max(6, Math.min(14, Math.floor(area / 70000)));

    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: rand(0, canvasW),
        y: rand(0, canvasH),
        r: rand(1.2, 3.2),
        vx: rand(-0.18, 0.18),
        vy: rand(-0.35, -0.08),
        alpha: rand(0.25, 0.75),
        pulse: rand(0, Math.PI * 2),
        pulseSpeed: rand(0.008, 0.02)
      });
    }

    const palette = [
      { top: '#7ecf5a', side: '#6a9a3a', bottom: '#8a5a2b' }, // grass
      { top: '#b7b7b7', side: '#8f8f8f', bottom: '#6f6f6f' }, // stone
      { top: '#d9b06a', side: '#b88746', bottom: '#8a5a2b' }, // dirt/wood
      { top: '#9fd7ff', side: '#74b7ea', bottom: '#5a98c8' }  // ice-ish
    ];

    for (let i = 0; i < blockCount; i++) {
      const size = rand(18, 44);
      const p = palette[Math.floor(rand(0, palette.length))];
      blocks.push({
        x: rand(0, canvasW),
        y: rand(0, canvasH),
        size: size,
        vy: rand(-0.22, -0.06),
        vx: rand(-0.08, 0.08),
        rot: rand(-0.18, 0.18),
        vr: rand(-0.0015, 0.0015),
        alpha: rand(0.12, 0.28),
        colors: p,
        floatPhase: rand(0, Math.PI * 2),
        floatSpeed: rand(0.004, 0.01),
        floatAmp: rand(2, 6)
      });
    }
  }

  function drawBlock(b) {
    if (!ctx) return;
    const s = b.size;
    const x = b.x;
    const y = b.y + Math.sin(b.floatPhase) * b.floatAmp;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(b.rot);
    ctx.globalAlpha = b.alpha;

    // simple isometric-like cube
    const h = s * 0.55;
    // top
    ctx.fillStyle = b.colors.top;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(s * 0.5, -h * 0.5);
    ctx.lineTo(0, 0);
    ctx.lineTo(-s * 0.5, -h * 0.5);
    ctx.closePath();
    ctx.fill();
    // left
    ctx.fillStyle = b.colors.side;
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, -h * 0.5);
    ctx.lineTo(0, 0);
    ctx.lineTo(0, s * 0.6);
    ctx.lineTo(-s * 0.5, s * 0.1);
    ctx.closePath();
    ctx.fill();
    // right
    ctx.fillStyle = b.colors.bottom;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 0.5, -h * 0.5);
    ctx.lineTo(s * 0.5, s * 0.1);
    ctx.lineTo(0, s * 0.6);
    ctx.closePath();
    ctx.fill();

    // outline
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(s * 0.5, -h * 0.5);
    ctx.lineTo(s * 0.5, s * 0.1);
    ctx.lineTo(0, s * 0.6);
    ctx.lineTo(-s * 0.5, s * 0.1);
    ctx.lineTo(-s * 0.5, -h * 0.5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, -h * 0.5);
    ctx.lineTo(0, 0);
    ctx.lineTo(s * 0.5, -h * 0.5);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, s * 0.6);
    ctx.stroke();

    ctx.restore();
  }

  function drawParticles() {
    if (!ctx) return;
    for (const p of particles) {
      const a = p.alpha * (0.7 + 0.3 * Math.sin(p.pulse));
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.fillStyle = '#FFD400';
      ctx.shadowColor = 'rgba(255, 212, 0, 0.8)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function updateParticles() {
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += p.pulseSpeed;
      if (p.y < -10) { p.y = canvasH + 10; p.x = rand(0, canvasW); }
      if (p.x < -10) p.x = canvasW + 10;
      if (p.x > canvasW + 10) p.x = -10;
    }
    for (const b of blocks) {
      b.y += b.vy;
      b.x += b.vx;
      b.rot += b.vr;
      b.floatPhase += b.floatSpeed;
      if (b.y < -80) { b.y = canvasH + 80; b.x = rand(0, canvasW); }
      if (b.x < -80) b.x = canvasW + 80;
      if (b.x > canvasW + 80) b.x = -80;
    }
  }

  function render() {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasW, canvasH);
    // subtle ground glow
    const g = ctx.createRadialGradient(canvasW * 0.5, canvasH * 0.85, 10, canvasW * 0.5, canvasH * 0.85, canvasW * 0.5);
    g.addColorStop(0, 'rgba(255, 212, 0, 0.07)');
    g.addColorStop(1, 'rgba(255, 212, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvasW, canvasH);

    for (const b of blocks) drawBlock(b);
    drawParticles();
    updateParticles();
    animId = window.requestAnimationFrame(render);
  }

  function stopCanvas() {
    if (animId !== null) {
      window.cancelAnimationFrame(animId);
      animId = null;
    }
  }

  function startCanvas() {
    if (!canvas || !ctx) return;
    stopCanvas();
    resizeCanvas();
    createParticles();
    if (isReduced()) {
      // Draw a single static frame
      ctx.clearRect(0, 0, canvasW, canvasH);
      for (const b of blocks) drawBlock(b);
      drawParticles();
      return;
    }
    render();
  }

  function handleCanvasResize() {
    if (!canvas || !ctx) return;
    const wasReduced = isReduced();
    stopCanvas();
    resizeCanvas();
    createParticles();
    if (wasReduced) {
      ctx.clearRect(0, 0, canvasW, canvasH);
      for (const b of blocks) drawBlock(b);
      drawParticles();
    } else {
      render();
    }
  }

  // Debounced resize
  let canvasResizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(canvasResizeTimer);
    canvasResizeTimer = window.setTimeout(handleCanvasResize, 150);
  });

  // Pause when tab hidden to save battery
  document.addEventListener('visibilitychange', () => {
    if (!canvas || !ctx) return;
    if (document.hidden) {
      stopCanvas();
    } else if (!isReduced()) {
      stopCanvas();
      render();
    }
  });
  /* ------------------------------------------
     SPLEEF SHOWCASE TILT
     ------------------------------------------ */
  const frame = document.getElementById('spleef-frame');
  const showcase = document.getElementById('spleef-showcase');

  function setupTilt() {
    if (!frame || !showcase) return;
    if (isReduced()) {
      frame.style.transform = 'rotate(-1.5deg)';
      return;
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) {
      frame.style.transform = 'rotate(-1.5deg)';
      return;
    }

    let raf = null;
    let targetRX = 0;
    let targetRY = 0;
    let currentRX = 0;
    let currentRY = 0;
    let hovering = false;

    function apply() {
      raf = null;
      // ease toward target
      currentRX += (targetRX - currentRX) * 0.14;
      currentRY += (targetRY - currentRY) * 0.14;
      frame.style.transform = `rotateX(${currentRX.toFixed(2)}deg) rotateY(${currentRY.toFixed(2)}deg)`;
      if (hovering || Math.abs(targetRX - currentRX) > 0.05 || Math.abs(targetRY - currentRY) > 0.05) {
        raf = window.requestAnimationFrame(apply);
      }
    }

    function requestApply() {
      if (raf === null) raf = window.requestAnimationFrame(apply);
    }

    showcase.addEventListener('pointerenter', () => {
      if (isReduced()) return;
      hovering = true;
    });

    showcase.addEventListener('pointermove', (e) => {
      if (isReduced()) return;
      const rect = showcase.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      // tilt range
      targetRY = (x - 0.5) * 10;  // left/right
      targetRX = (0.5 - y) * 8;   // up/down
      hovering = true;
      requestApply();
    });

    showcase.addEventListener('pointerleave', () => {
      hovering = false;
      targetRX = 0;
      targetRY = -1.5; // settle back to slight default yaw via rotateY? easier reset
      // animate back to base
      // We'll use a custom settle to base rotation
      const startRX = currentRX;
      const startRY = currentRY;
      const baseRX = 0;
      const baseRY = 0;
      const duration = 300;
      const start = performance.now();
      function settle(now) {
        const t = Math.min(1, (now - start) / duration);
        const ease = 1 - Math.pow(1 - t, 3);
        currentRX = startRX + (baseRX - startRX) * ease;
        currentRY = startRY + (baseRY - startRY) * ease;
        frame.style.transform = `rotateX(${currentRX.toFixed(2)}deg) rotateY(${currentRY.toFixed(2)}deg) rotate(-1.5deg)`;
        if (t < 1) {
          window.requestAnimationFrame(settle);
        } else {
          frame.style.transform = 'rotate(-1.5deg)';
          targetRX = 0; targetRY = 0; currentRX = 0; currentRY = 0;
        }
      }
      if (raf !== null) { window.cancelAnimationFrame(raf); raf = null; }
      window.requestAnimationFrame(settle);
    });
  }

  /* ------------------------------------------
     RELEASE CUTSCENE
     ------------------------------------------ */
  const CUTSCENE_DURATION = 13600;
  const CUTSCENE_FADE = 1100;
  let cutscenePlayed = false;
  let cutsceneTimers = [];

  function clearCutsceneTimers() {
    cutsceneTimers.forEach((t) => window.clearTimeout(t));
    cutsceneTimers = [];
  }

  function startCutsceneFx(canvas, duration) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    let w = 0, h = 0, raf = null, stopped = false, lastNow = performance.now();
    const start = lastNow;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const embers = Array.from({ length: 95 }, () => ({
      x: Math.random(), y: Math.random(),
      r: rand(0.7, 2.8), speed: rand(0.00005, 0.00018),
      drift: rand(-0.00007, 0.00007), phase: rand(0, Math.PI * 2),
      alpha: rand(0.18, 0.78)
    }));
    const snow = Array.from({ length: 65 }, () => ({
      x: Math.random(), y: Math.random(),
      r: rand(0.5, 1.8), fall: rand(0.00003, 0.00009),
      drift: rand(-0.00003, 0.00003), alpha: rand(0.12, 0.45)
    }));
    function makeSparks(burstMs, count) {
      return Array.from({ length: count }, () => {
        const angle = rand(-Math.PI, Math.PI);
        const speed = rand(1.5, 10.5);
        return {
          burstMs, delay: rand(0, 260),
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          size: rand(1.4, 4.2), life: rand(650, 1550), born: -1
        };
      });
    }
    const sparks = [
      ...makeSparks(760, 70),
      ...makeSparks(3700, 55),
      ...makeSparks(5440, 90)
    ];
    const impacts = [760, 1500, 3700, 5440];
    const speedLines = Array.from({ length: 48 }, (_, i) => ({
      angle: (i / 48) * Math.PI * 2 + rand(-0.05, 0.05),
      offset: rand(0.18, 0.42), len: rand(0.08, 0.28)
    }));

    function draw(now) {
      if (stopped) return;
      const t = now - start;
      const dt = Math.min(32, now - lastNow) / 16.67;
      lastNow = now;
      const fadeOut = t > duration - 1400 ? Math.max(0, (duration - t) / 1400) : 1;
      const cx = w / 2, cy = h / 2, maxDim = Math.max(w, h);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      // Impact glow core
      [760, 5440].forEach((it) => {
        const rt = t - it;
        if (rt >= 0 && rt < 720) {
          const p = rt / 720;
          const r = maxDim * (0.12 + p * 0.62);
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, `rgba(255, 240, 170, ${(1 - p) * 0.38 * fadeOut})`);
          g.addColorStop(0.45, `rgba(255, 212, 0, ${(1 - p) * 0.14 * fadeOut})`);
          g.addColorStop(1, 'rgba(255, 212, 0, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
      });

      // Expanding shockwave rings
      impacts.forEach((it, idx) => {
        const rt = t - it;
        if (rt > 0 && rt < 1600) {
          const p = rt / 1600;
          ctx.beginPath();
          ctx.arc(cx, cy, p * maxDim * 0.88, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 212, 0, ${(1 - p) * (idx === 1 || idx === 3 ? 0.42 : 0.6) * fadeOut})`;
          ctx.lineWidth = (1 - p) * 5 + 1;
          ctx.stroke();
        }
      });

      // Radial speed lines on the two big impacts
      [760, 5440].forEach((it) => {
        const rt = t - it;
        if (rt > 0 && rt < 680) {
          const p = rt / 680;
          ctx.strokeStyle = `rgba(255, 224, 100, ${(1 - p) * 0.34 * fadeOut})`;
          ctx.lineWidth = 1.4;
          speedLines.forEach((s) => {
            const r0 = (s.offset + p * 0.5) * maxDim;
            const r1 = r0 + s.len * maxDim * (1 - p * 0.4);
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(s.angle) * r0, cy + Math.sin(s.angle) * r0);
            ctx.lineTo(cx + Math.cos(s.angle) * r1, cy + Math.sin(s.angle) * r1);
            ctx.stroke();
          });
        }
      });

      // Golden embers drifting upward
      embers.forEach((d) => {
        d.y -= d.speed * dt * 16;
        d.x += (d.drift + Math.sin(t * 0.0011 + d.phase) * 0.000035) * dt * 16;
        if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); }
        if (d.x < -0.02) d.x = 1.02;
        if (d.x > 1.02) d.x = -0.02;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 222, 92, ${d.alpha * fadeOut})`;
        ctx.fill();
      });

      // Sparks burst on title impacts
      sparks.forEach((sp) => {
        const startT = sp.burstMs + sp.delay;
        if (t < startT) return;
        if (sp.born < 0) sp.born = startT;
        const age = t - sp.born;
        if (age > sp.life) return;
        const p = age / sp.life;
        const x = cx + sp.vx * age * 0.28;
        const y = cy + sp.vy * age * 0.28 + p * p * 48;
        const sz = sp.size * (1 - p * 0.5);
        ctx.fillStyle = `rgba(255, ${Math.round(212 + 36 * (1 - p))}, ${Math.round(60 + 130 * p)}, ${(1 - p) * fadeOut})`;
        ctx.fillRect(x, y, sz, sz);
      });

      // Specular light sweep over the title
      if (t > 7200 && t < 10000) {
        const sweep = (t - 7200) / 2800;
        const x = -220 + sweep * (w + 440);
        const grad = ctx.createLinearGradient(x - 160, 0, x + 160, 0);
        grad.addColorStop(0, 'rgba(255,212,0,0)');
        grad.addColorStop(0.5, `rgba(255,212,0,${0.11 * fadeOut})`);
        grad.addColorStop(1, 'rgba(255,212,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x - 160, 0, 320, h);
      }

      // Fine snow tied to the Spleef arena
      ctx.globalCompositeOperation = 'source-over';
      snow.forEach((s) => {
        s.y += s.fall * dt * 16;
        s.x += (s.drift + Math.sin(t * 0.0009 + s.x * 10) * 0.00002) * dt * 16;
        if (s.y > 1.02) { s.y = -0.02; s.x = Math.random(); }
        if (s.x < -0.02) s.x = 1.02;
        if (s.x > 1.02) s.x = -0.02;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(240, 244, 255, ${s.alpha * fadeOut})`;
        ctx.fill();
      });

      if (t < duration) raf = window.requestAnimationFrame(draw);
    }
    raf = window.requestAnimationFrame(draw);

    return () => {
      stopped = true;
      if (raf !== null) window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, w, h);
    };
  }

  function startReleaseCutscene() {
    const overlay = document.getElementById('release-cinematic');
    if (!overlay || cutscenePlayed) return;
    cutscenePlayed = true;

    const wrap = document.getElementById('countdown-wrap');
    if (wrap) wrap.hidden = true;

    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const reduced = isReduced();
    const total = reduced ? 4200 : CUTSCENE_DURATION;
    const fadeAt = total - (reduced ? 350 : CUTSCENE_FADE);
    const canvas = document.getElementById('rc-canvas');
    const stopFx = (!reduced && canvas) ? startCutsceneFx(canvas, total) : () => {};

    let finished = false;
    function cleanUp() {
      clearCutsceneTimers();
      stopFx();
      document.removeEventListener('keydown', onKey);
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
      overlay.classList.remove('is-fading');
      document.body.style.overflow = '';
    }
    function finish() {
      if (finished) return;
      finished = true;
      clearCutsceneTimers();
      stopFx();
      document.removeEventListener('keydown', onKey);
      overlay.classList.add('is-fading');
      cutsceneTimers.push(window.setTimeout(cleanUp, reduced ? 60 : 950));
    }
    function onKey(e) { if (e.key === 'Escape') finish(); }
    document.addEventListener('keydown', onKey);

    const skipBtn = document.getElementById('rc-skip');
    if (skipBtn) skipBtn.addEventListener('click', finish);

    cutsceneTimers.push(window.setTimeout(() => overlay.classList.add('is-fading'), fadeAt));
    cutsceneTimers.push(window.setTimeout(() => { if (!finished) { finished = true; cleanUp(); } }, total));
  }
  /* ------------------------------------------
     COUNTDOWN
     ------------------------------------------ */
  const targetDate = new Date(2027, 3, 18, 0, 0, 0); // 18 April 2027 local time (month is 0-based)
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMinutes = document.getElementById('cd-minutes');
  const cdSeconds = document.getElementById('cd-seconds');
  const countdownNote = document.getElementById('countdown-note');
  const countdownEl = document.getElementById('countdown');

  const lastValues = { days: null, hours: null, minutes: null, seconds: null };

  function pad2(n) { return String(n).padStart(2, '0'); }
  function padDays(n) { return String(n).padStart(3, '0'); }

  function setValue(key, el, value) {
    if (!el) return;
    const str = String(value);
    if (lastValues[key] === str) return;
    const changed = lastValues[key] !== null;
    lastValues[key] = str;
    el.textContent = str;

    if (changed && !isReduced()) {
      const card = el.closest('.flip-card');
      if (card) {
        card.classList.remove('tick');
        // force reflow to restart animation
        void card.offsetWidth;
        card.classList.add('tick');
      }
    }
  }

  function updateCountdown() {
    const now = new Date();
    let diff = targetDate - now;

    if (diff <= 0) {
      setValue('days', cdDays, '000');
      setValue('hours', cdHours, '00');
      setValue('minutes', cdMinutes, '00');
      setValue('seconds', cdSeconds, '00');
      if (countdownNote) {
        countdownNote.textContent = 'Der Server ist gestartet! Bis bald auf Blitz-Games.';
        countdownNote.classList.add('is-live');
      }
      startReleaseCutscene();
      return false; // stop
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / (24 * 3600));
    const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    setValue('days', cdDays, padDays(days));
    setValue('hours', cdHours, pad2(hours));
    setValue('minutes', cdMinutes, pad2(minutes));
    setValue('seconds', cdSeconds, pad2(seconds));
    if (countdownNote) {
      countdownNote.textContent = 'Bis zum Start von Blitz-Games.';
      countdownNote.classList.remove('is-live');
    }
    return true;
  }

  function startCountdown() {
    if (new URLSearchParams(window.location.search).get('cutscene') === '1') {
      startReleaseCutscene();
    }
    const keepGoing = updateCountdown();
    if (keepGoing) {
      setInterval(updateCountdown, 1000);
    }
  }  /* ------------------------------------------
     REVEAL ON SCROLL
     ------------------------------------------ */
  function setupReveal() {
    const items = Array.from(document.querySelectorAll('.reveal'));
    if (items.length === 0) return;

    // Assign stagger delays within groups (cards grids)
    const groups = new Map();
    items.forEach((el) => {
      const parent = el.parentElement;
      if (!parent) return;
      if (!groups.has(parent)) groups.set(parent, []);
      groups.get(parent).push(el);
    });
    groups.forEach((group) => {
      if (group.length > 1) {
        group.forEach((el, i) => {
          // don't override if already set; but we haven't set any
          el.style.setProperty('--reveal-delay', `${Math.min(i * 90, 360)}ms`);
        });
      }
    });

    if (isReduced() || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: '0px 0px -40px 0px'
    });

    items.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------
     COPY IP + SPARKS
     ------------------------------------------ */
  const copyBtn = document.getElementById('copy-ip');
  const copyFeedback = document.getElementById('copy-feedback');
  const copyBtnText = document.getElementById('copy-ip-text');
  const serverIpEl = document.getElementById('server-ip');

  function getIP() {
    if (copyBtn && copyBtn.dataset.copy) return copyBtn.dataset.copy;
    if (serverIpEl) return serverIpEl.textContent.trim();
    return 'deinserver.de';
  }

  function showCopyFeedback(msg, success) {
    if (copyFeedback) {
      copyFeedback.textContent = msg;
      copyFeedback.style.color = success ? '#7a5c00' : '#8a3a00';
    }
    if (copyBtnText) {
      copyBtnText.textContent = success ? 'Kopiert!' : 'IP kopieren';
    }
    window.clearTimeout(showCopyFeedback._timer);
    showCopyFeedback._timer = window.setTimeout(() => {
      if (copyFeedback) copyFeedback.textContent = '';
      if (copyBtnText) copyBtnText.textContent = 'IP kopieren';
    }, 2200);
  }

  function spawnSparksFromButton(btn) {
    if (!btn || isReduced()) return;
    const rect = btn.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const count = 18;

    for (let i = 0; i < count; i++) {
      const spark = document.createElement('span');
      spark.className = 'spark';
      const size = 5 + Math.random() * 7;
      spark.style.width = size + 'px';
      spark.style.height = size + 'px';
      spark.style.left = (originX - size / 2) + 'px';
      spark.style.top = (originY - size / 2) + 'px';
      // vary colors a bit
      const colors = ['#FFD400', '#FFE766', '#FFF2A8', '#FFC800'];
      spark.style.background = colors[Math.floor(Math.random() * colors.length)];
      document.body.appendChild(spark);

      const angle = rand(-Math.PI, Math.PI);
      const velocity = rand(40, 130);
      const dx = Math.cos(angle) * velocity;
      const dy = Math.sin(angle) * velocity - rand(20, 70);
      const rot = rand(-220, 220);
      const duration = rand(450, 800);

      const anim = spark.animate([
        { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * 0.7}px, ${dy * 0.5}px) scale(0.9) rotate(${rot * 0.4}deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx}px, ${dy + 60}px) scale(0.3) rotate(${rot}deg)`, opacity: 0 }
      ], {
        duration: duration,
        easing: 'cubic-bezier(0.1, 0.8, 0.2, 1)',
        fill: 'forwards'
      });
      anim.onfinish = () => spark.remove();
    }
  }

  async function copyIP() {
    const ip = getIP();
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(ip);
        ok = true;
      }
    } catch (_) {
      ok = false;
    }

    if (!ok) {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = ip;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ip.length);
      try {
        ok = document.execCommand('copy');
      } catch (_) {
        ok = false;
      }
      document.body.removeChild(ta);
    }

    if (ok) {
      spawnSparksFromButton(copyBtn);
      showCopyFeedback('IP wurde kopiert (Platzhalter).', true);
    } else {
      showCopyFeedback('Kopieren hat nicht geklappt. Bitte manuell markieren.', false);
    }
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', copyIP);
  }

  /* ------------------------------------------
     DISCORD PLACEHOLDER (no dead link)
     ------------------------------------------ */
  const discordLink = document.getElementById('discord-link');
  if (discordLink) {
    discordLink.addEventListener('click', (e) => {
      // Placeholder - prevent navigation
      const href = discordLink.getAttribute('href');
      if (!href || href === '#') {
        e.preventDefault();
        // small feedback near button
        const note = discordLink.parentElement ? discordLink.parentElement.querySelector('.copy-feedback') : null;
        if (note) {
          note.textContent = 'Der Discord-Link wird noch eingetragen.';
          window.clearTimeout(note._timer);
          note._timer = window.setTimeout(() => { note.textContent = 'Link folgt bald'; }, 2200);
        }
      }
    });
  }

  /* ------------------------------------------
     BACK TO TOP
     ------------------------------------------ */
  const backToTop = document.getElementById('back-to-top');

  function updateBackToTop() {
    if (!backToTop) return;
    if (window.scrollY > 600) {
      backToTop.classList.add('is-visible');
    } else {
      backToTop.classList.remove('is-visible');
    }
  }

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: isReduced() ? 'auto' : 'smooth' });
    });
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    updateBackToTop();
  }

  /* ------------------------------------------
     BUTTON PRESS FEEDBACK (for visual consistency)
     ------------------------------------------ */
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('pointerdown', () => btn.classList.add('is-pressed'));
    btn.addEventListener('pointerup', () => btn.classList.remove('is-pressed'));
    btn.addEventListener('pointerleave', () => btn.classList.remove('is-pressed'));
    btn.addEventListener('blur', () => btn.classList.remove('is-pressed'));
  });

  /* ------------------------------------------
     REDUCED MOTION CHANGE HANDLER
     ------------------------------------------ */
  function handleMotionPreferenceChange() {
    // Re-init canvas/tilt based on new preference
    handleCanvasResize();
    setupTilt();
    // Show reveals if reduced
    if (isReduced()) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    }
  }

  if (typeof prefersReduced.addEventListener === 'function') {
    prefersReduced.addEventListener('change', handleMotionPreferenceChange);
  } else if (typeof prefersReduced.addListener === 'function') {
    prefersReduced.addListener(handleMotionPreferenceChange);
  }

  /* ------------------------------------------
     INIT
     ------------------------------------------ */
  
  /* ------------------------------------------
     RANK COMPARE
     ------------------------------------------ */
  function setupCompare() {
    const openBtn = document.getElementById('open-compare');
    const closeBtn = document.getElementById('close-compare');
    const panel = document.getElementById('rank-compare');
    if (!openBtn || !panel) return;
    openBtn.addEventListener('click', () => {
      const isHidden = panel.hasAttribute('hidden');
      if (isHidden) {
        panel.removeAttribute('hidden');
        openBtn.querySelector('.btn-top').textContent = 'Vergleich schließen';
        panel.scrollIntoView({ behavior: isReduced() ? 'auto' : 'smooth', block: 'nearest' });
      } else {
        panel.setAttribute('hidden', '');
        openBtn.querySelector('.btn-top').textContent = 'Ränge vergleichen';
      }
    });
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        panel.setAttribute('hidden', '');
        openBtn.querySelector('.btn-top').textContent = 'Ränge vergleichen';
        openBtn.focus();
      });
    }
  }

  /* ------------------------------------------
     RANK PERKS (SLOW OPEN ON CLICK, CLOSE ON SCROLL DOWN)
     ------------------------------------------ */
  function setupRankPerks() {
    const cards = Array.from(document.querySelectorAll('.rank-showcase-card'));
    if (cards.length === 0) return;
    let openCard = null;
    let lastY = window.scrollY;
    let openedAt = 0;

    function setOpen(card, open) {
      if (open && openCard && openCard !== card) setOpen(openCard, false);
      const toggle = card.querySelector('.rsc-toggle');
      const label = toggle ? toggle.querySelector('.rsc-toggle-text') : null;
      card.classList.toggle('is-open', open);
      if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (label) label.textContent = open ? 'Vorteile schließen' : 'Vorteile anzeigen';
      openCard = open ? card : (openCard === card ? null : openCard);
      if (open) openedAt = performance.now();
    }

    cards.forEach((card) => {
      const main = card.querySelector('.rsc-main');
      const toggle = card.querySelector('.rsc-toggle');
      if (toggle) {
        toggle.addEventListener('click', (event) => {
          event.stopPropagation();
          setOpen(card, !card.classList.contains('is-open'));
        });
      }
      if (main) {
        main.addEventListener('click', (event) => {
          if (event.target.closest('.rsc-buy') || event.target.closest('.rsc-toggle')) return;
          setOpen(card, !card.classList.contains('is-open'));
        });
      }
    });

    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;
      if (openCard && delta > 12 && performance.now() - openedAt > 1200) {
        setOpen(openCard, false);
      }
    }, { passive: true });
  }

  function init() {
    startCanvas();
    setupTilt();
    startCountdown();
    setupReveal();
    setupCompare();
    setupRankPerks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();




