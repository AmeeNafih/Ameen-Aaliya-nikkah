/* ==========================================================================
   EDITABLE INVITATION CONFIGURATION
   Update all event details, names, coordinates, WhatsApp number, and options here.
   ========================================================================== */
const CONFIG = {
  // Couple Details
  groomFullName: "Ameen Nafih",
  brideFullName: "Aaliya Rifai",
  groomShortName: "Ameen",
  brideShortName: "Aaliya",

  // Optional Parents' Names (leave empty "" to keep hidden)
  groomParents: "",
  brideParents: "",

  // Event Details
  eventTitle: "Nikah of Ameen & Aaliya",
  dateDisplay: "Thursday, 28 January 2027",
  dateShort: "28 . 01 . 2027",
  timeDisplay: "11:30 AM",
  eventIsoDateTime: "2027-01-28T11:30:00+05:30", // 11:30 AM IST (Asia/Kolkata)
  eventDurationHours: 2,

  // Venue & Location
  venueName: "Muhyidheen Juma Masjid",
  venueArea: "Erattupetta, Aruvithura, Kottayam, Kerala",
  venueAddress: "Muhyidheen Juma Masjid, Erattupetta, Aruvithura, Kottayam, Kerala",
  mapUrl: "https://maps.app.goo.gl/xpNLeyqKsWgZ9dVJ6",
  coordinates: {
    lat: 9.685854,
    lng: 76.7790736,
  },

  // RSVP & Sharing
  // International format without '+' or spaces (e.g. "919020646620")
  whatsappNumber: "919020646620",
  shareTitle: "Ameen & Aaliya | Nikah Invitation",
  shareText:
    "In the name of Allah, Ameen & Aaliya warmly invite you to their Nikah on Thursday, 28 January 2027 at 11:30 AM IST at Muhyidheen Juma Masjid, Erattupetta.",

  // Experience Toggles
  enableAudio: true,
  enableLoader: true,
  loaderAutoOpenDelay: 900, // ms before the sealed card gracefully opens automatically
};

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchDevice =
    window.matchMedia("(hover: none), (pointer: coarse)").matches ||
    "ontouchstart" in window;

  bindConfigToDOM();
  setupCalendarActions();
  setupCountdown();
  setupRsvpAndShare();

  if (CONFIG.enableAudio) {
    setupAmbientAudio();
  }

  if (!isTouchDevice && !prefersReducedMotion) {
    setupCustomCursor();
    setupMagneticButtons();
  }

  if (!prefersReducedMotion) {
    setupHeroParticles();
  }

  runEntranceAndAnimations(prefersReducedMotion);
});

/* ==========================================================================
   1. CONFIG DOM BINDING
   ========================================================================== */
function bindConfigToDOM() {
  const bindings = {
    groomFullName: CONFIG.groomFullName,
    brideFullName: CONFIG.brideFullName,
    groomShortName: CONFIG.groomShortName,
    brideShortName: CONFIG.brideShortName,
    coupleShort: `${CONFIG.groomShortName} & ${CONFIG.brideShortName}`,
    dateDisplay: CONFIG.dateDisplay,
    dateShort: CONFIG.dateShort,
    timeDisplay: CONFIG.timeDisplay,
    venueName: CONFIG.venueName,
    venueArea: CONFIG.venueArea,
    venueAddress: CONFIG.venueAddress,
  };

  document.querySelectorAll("[data-bind]").forEach((el) => {
    const key = el.getAttribute("data-bind");
    if (key && bindings[key] !== undefined) {
      el.textContent = bindings[key];
    }
  });

  // Update Hero H1 accessible label
  const heroTitle = document.getElementById("hero-title");
  if (heroTitle) {
    heroTitle.setAttribute("aria-label", `${CONFIG.groomShortName} & ${CONFIG.brideShortName}`);
  }

  // Optional parent names (hidden cleanly if empty)
  document.querySelectorAll("[data-bind-optional]").forEach((el) => {
    const key = el.getAttribute("data-bind-optional");
    const val = key && CONFIG[key] ? String(CONFIG[key]).trim() : "";
    if (val) {
      el.textContent = val;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  });

  // Map & Directions
  const directionsBtn = document.getElementById("directions-btn");
  if (directionsBtn) {
    directionsBtn.href = CONFIG.mapUrl;
  }

  const venueMap = document.getElementById("venue-map");
  if (venueMap) {
    const { lat, lng } = CONFIG.coordinates;
    venueMap.src = `https://maps.google.com/maps?q=${lat},${lng}&z=16&output=embed`;
    venueMap.title = `Map showing ${CONFIG.venueAddress}`;
  }
}

/* ==========================================================================
   2. CALENDAR (.ics DOWNLOAD & GOOGLE CALENDAR)
   ========================================================================== */
function formatUtcForCalendar(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function escapeIcsText(str) {
  return String(str)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

function setupCalendarActions() {
  const startDate = new Date(CONFIG.eventIsoDateTime);
  const endDate = new Date(startDate.getTime() + CONFIG.eventDurationHours * 60 * 60 * 1000);
  const startUtc = formatUtcForCalendar(startDate);
  const endUtc = formatUtcForCalendar(endDate);

  // Google Calendar link
  const gcalBtn = document.getElementById("gcal-btn");
  if (gcalBtn) {
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: CONFIG.eventTitle,
      dates: `${startUtc}/${endUtc}`,
      location: CONFIG.venueAddress,
      details: `${CONFIG.shareText}\n\nDirections: ${CONFIG.mapUrl}`,
    });
    gcalBtn.href = `https://calendar.google.com/calendar/render?${params.toString()}`;
  }

  // Downloadable .ics with 1-day-before reminder (VALARM)
  const icsBtn = document.getElementById("ics-btn");
  if (icsBtn) {
    icsBtn.addEventListener("click", () => {
      const nowUtc = formatUtcForCalendar(new Date());
      const uid = `nikah-${CONFIG.groomShortName.toLowerCase()}-${CONFIG.brideShortName.toLowerCase()}-20270128@invitation`;

      const icsLines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Ameen & Aaliya//Nikah Invitation//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${nowUtc}`,
        `DTSTART:${startUtc}`,
        `DTEND:${endUtc}`,
        `SUMMARY:${escapeIcsText(CONFIG.eventTitle)}`,
        `LOCATION:${escapeIcsText(CONFIG.venueAddress)}`,
        `GEO:${CONFIG.coordinates.lat};${CONFIG.coordinates.lng}`,
        `DESCRIPTION:${escapeIcsText(`${CONFIG.shareText} Directions: ${CONFIG.mapUrl}`)}`,
        `URL:${CONFIG.mapUrl}`,
        "STATUS:CONFIRMED",
        "BEGIN:VALARM",
        "TRIGGER:-P1D",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeIcsText(`Reminder: ${CONFIG.eventTitle} tomorrow at ${CONFIG.timeDisplay} IST`)}`,
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
      ];

      const blob = new Blob([icsLines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "nikah-ameen-aaliya.ics";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
}

/* ==========================================================================
   3. LIVE COUNTDOWN
   ========================================================================== */
function setupCountdown() {
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minutesEl = document.getElementById("cd-minutes");
  const secondsEl = document.getElementById("cd-seconds");
  const gridEl = document.getElementById("countdown-grid");
  const completedEl = document.getElementById("countdown-completed");

  if (!daysEl || !hoursEl || !minutesEl || !secondsEl || !gridEl || !completedEl) return;

  const targetTime = new Date(CONFIG.eventIsoDateTime).getTime();
  const prev = { days: "", hours: "", minutes: "", seconds: "" };

  function updateUnit(el, key, valueStr) {
    if (prev[key] !== valueStr) {
      el.textContent = valueStr;
      if (prev[key] !== "") {
        el.classList.remove("is-rolling");
        void el.offsetWidth; // trigger reflow for clean CSS animation replay
        el.classList.add("is-rolling");
      }
      prev[key] = valueStr;
    }
  }

  function tick() {
    const now = Date.now();
    const diff = targetTime - now;

    if (diff <= 0) {
      gridEl.hidden = true;
      gridEl.style.display = "none";
      completedEl.hidden = false;
      return false;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    updateUnit(daysEl, "days", String(days).padStart(2, "0"));
    updateUnit(hoursEl, "hours", String(hours).padStart(2, "0"));
    updateUnit(minutesEl, "minutes", String(minutes).padStart(2, "0"));
    updateUnit(secondsEl, "seconds", String(seconds).padStart(2, "0"));
    return true;
  }

  if (tick()) {
    const timerId = setInterval(() => {
      if (!tick()) {
        clearInterval(timerId);
      }
    }, 1000);
  }
}

/* ==========================================================================
   4. LOADER, GSAP, LENIS & SCROLL CHOREOGRAPHY
   ========================================================================== */
function splitText(element, mode = "chars") {
  if (!element || element.dataset.splitDone === "true") return [];
  const raw = element.textContent.trim();
  if (!raw) return [];

  element.setAttribute("aria-label", raw);
  element.textContent = "";
  element.dataset.splitDone = "true";

  const targets = [];
  const words = raw.split(/\s+/);

  words.forEach((word, wIdx) => {
    if (mode === "words") {
      const wrap = document.createElement("span");
      wrap.className = "split-word-wrap";
      wrap.setAttribute("aria-hidden", "true");

      const inner = document.createElement("span");
      inner.className = "split-word";
      inner.textContent = word;

      wrap.appendChild(inner);
      element.appendChild(wrap);
      targets.push(inner);
    } else {
      const wordSpan = document.createElement("span");
      wordSpan.style.display = "inline-block";
      wordSpan.style.whiteSpace = "nowrap";
      wordSpan.setAttribute("aria-hidden", "true");

      Array.from(word).forEach((char) => {
        const wrap = document.createElement("span");
        wrap.className = "split-char-wrap";

        const inner = document.createElement("span");
        inner.className = "split-char";
        inner.textContent = char;

        wrap.appendChild(inner);
        wordSpan.appendChild(wrap);
        targets.push(inner);
      });

      element.appendChild(wordSpan);
    }

    if (wIdx < words.length - 1) {
      element.appendChild(document.createTextNode(" "));
    }
  });

  return targets;
}

function prepareStrokeDraw(el) {
  if (!el || typeof el.getTotalLength !== "function") return 0;
  const len = el.getTotalLength();
  el.style.strokeDasharray = `${len}`;
  el.style.strokeDashoffset = `${len}`;
  return len;
}

function runEntranceAndAnimations(prefersReducedMotion) {
  const loader = document.getElementById("loader");
  const openBtn = document.getElementById("loader-open-btn");
  const hasGsap = typeof gsap !== "undefined";
  const hasScrollTrigger = typeof ScrollTrigger !== "undefined";

  if (hasGsap && hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  // Smooth scrolling via Lenis
  let lenis = null;
  if (!prefersReducedMotion && typeof Lenis !== "undefined") {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    if (hasGsap) {
      if (hasScrollTrigger) {
        lenis.on("scroll", ScrollTrigger.update);
      }
      gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }
  }

  // Smooth anchor scrolling
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(targetEl);
      } else {
        targetEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    });
  });

  // Skip loader & heavy animations if reduced motion or disabled
  if (prefersReducedMotion || !CONFIG.enableLoader || !loader) {
    if (loader) loader.classList.add("is-done");
    document.body.classList.remove("is-locked");
    return;
  }

  // Pre-set SVG paths for stroke-draw animations
  document.querySelectorAll(".hero-arch-path, .hero-arch-path-inner").forEach(prepareStrokeDraw);
  document.querySelectorAll(".hero__line-left, .hero__line-right").forEach(prepareStrokeDraw);
  document.querySelectorAll(".draw-on-scroll").forEach(prepareStrokeDraw);
  document.querySelectorAll(".ceremony-border-rect, .ceremony-border-inner").forEach(prepareStrokeDraw);

  // Split Hero Names for character reveal
  const heroCharTargets = [];
  document.querySelectorAll(".hero__name-line").forEach((el) => {
    heroCharTargets.push(...splitText(el, "chars"));
  });

  if (!hasGsap) {
    // Graceful no-GSAP fallback
    setTimeout(() => {
      loader.classList.add("is-done");
      document.body.classList.remove("is-locked");
    }, CONFIG.loaderAutoOpenDelay);
    return;
  }

  // Initial Hero states (only hidden once GSAP is guaranteed loaded)
  gsap.set(".hero__bismillah", { opacity: 0, y: 18 });
  gsap.set(heroCharTargets, { yPercent: 115, opacity: 0 });
  gsap.set(".hero__amp", { scale: 0.7, opacity: 0 });
  gsap.set(".hero__subtitle, .hero__date", { opacity: 0, y: 14 });
  gsap.set(".hero__scroll", { opacity: 0 });
  gsap.set(".hero-arch-star", { scale: 0, opacity: 0, transformOrigin: "center" });

  let loaderOpened = false;
  document.body.classList.add("is-locked");

  function openInvitation() {
    if (loaderOpened) return;
    loaderOpened = true;

    const tl = gsap.timeline();

    // 1. Wax seal unlocks and panels part vertically
    tl.to(".loader__seal-btn", {
      scale: 0.72,
      rotation: -18,
      opacity: 0,
      duration: 0.45,
      ease: "power2.in",
    })
      .to(
        ".loader__seam",
        {
          scaleX: 0,
          opacity: 0,
          duration: 0.35,
          ease: "power2.out",
        },
        "<"
      )
      .to(
        ".loader__panel--top",
        {
          yPercent: -102,
          duration: 0.9,
          ease: "power3.inOut",
        },
        "-=0.12"
      )
      .to(
        ".loader__panel--bottom",
        {
          yPercent: 102,
          duration: 0.9,
          ease: "power3.inOut",
          onComplete: () => {
            loader.classList.add("is-done");
            document.body.classList.remove("is-locked");
            if (hasScrollTrigger) ScrollTrigger.refresh();
          },
        },
        "<"
      )
      // 2. Hero Entrance Sequence
      .to(
        ".hero-arch-path, .hero-arch-path-inner",
        {
          strokeDashoffset: 0,
          duration: 1.4,
          stagger: 0.15,
          ease: "power2.out",
        },
        "-=0.5"
      )
      .to(
        ".hero-arch-star",
        {
          scale: 1,
          opacity: 1,
          duration: 0.6,
          ease: "back.out(1.6)",
        },
        "-=0.95"
      )
      .to(
        ".hero__bismillah",
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: "power3.out",
        },
        "-=1.05"
      )
      .to(
        heroCharTargets,
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.032,
          ease: "power3.out",
        },
        "-=0.55"
      )
      .to(
        ".hero__amp",
        {
          scale: 1,
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
        },
        "-=0.65"
      )
      .to(
        ".hero__line-left, .hero__line-right",
        {
          strokeDashoffset: 0,
          duration: 0.8,
          ease: "power2.out",
        },
        "-=0.45"
      )
      .to(
        ".hero__subtitle, .hero__date",
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: "power3.out",
        },
        "-=0.45"
      )
      .to(
        ".hero__scroll",
        {
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
        },
        "-=0.25"
      );
  }

  if (openBtn) {
    openBtn.addEventListener("click", openInvitation);
  }
  loader.addEventListener("click", openInvitation);
  setTimeout(openInvitation, CONFIG.loaderAutoOpenDelay);

  if (hasScrollTrigger) {
    setupScrollAnimations();
  }
}

function setupScrollAnimations() {
  // Split-word reveal on headings & family names
  document.querySelectorAll(".split-reveal").forEach((el) => {
    const words = splitText(el, "words");
    if (!words.length) return;

    gsap.from(words, {
      yPercent: 115,
      opacity: 0,
      duration: 0.85,
      stagger: 0.06,
      ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 86%",
        once: true,
      },
    });
  });

  // Gentle fade-up elements
  document.querySelectorAll(".reveal-fade").forEach((el) => {
    gsap.from(el, {
      y: 22,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out",
      scrollTrigger: {
        trigger: el,
        start: "top 88%",
        once: true,
      },
    });
  });

  // Arch clip-path mask reveal on Venue Map
  document.querySelectorAll(".reveal-mask").forEach((el) => {
    gsap.fromTo(
      el,
      { clipPath: "inset(14% 8% 0% 8% round 220px 220px 14px 14px)", opacity: 0.4 },
      {
        clipPath: "inset(0% 0% 0% 0% round 220px 220px 14px 14px)",
        opacity: 1,
        duration: 1.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 84%",
          once: true,
        },
      }
    );
  });

  // Ceremony Card animated SVG border & icon line-draws
  const ceremonyCard = document.getElementById("ceremony-card");
  if (ceremonyCard) {
    gsap.to(".ceremony-border-rect, .ceremony-border-inner", {
      strokeDashoffset: 0,
      duration: 1.4,
      stagger: 0.15,
      ease: "power2.out",
      scrollTrigger: {
        trigger: ceremonyCard,
        start: "top 82%",
        once: true,
      },
    });
  }

  document.querySelectorAll(".draw-on-scroll").forEach((path) => {
    gsap.to(path, {
      strokeDashoffset: 0,
      duration: 1.1,
      ease: "power2.out",
      scrollTrigger: {
        trigger: path.closest("section") || path,
        start: "top 80%",
        once: true,
      },
    });
  });

  // Subtle parallax on pattern & arch layers
  document.querySelectorAll("[data-parallax]").forEach((layer) => {
    const speed = parseFloat(layer.getAttribute("data-parallax")) || 0.1;
    gsap.to(layer, {
      yPercent: speed * 45,
      ease: "none",
      scrollTrigger: {
        trigger: layer.closest("section") || layer,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    });
  });
}

/* ==========================================================================
   5. HERO FLOATING GOLD PARTICLES (LIGHTWEIGHT CANVAS)
   ========================================================================== */
function setupHeroParticles() {
  const canvas = document.getElementById("hero-particles");
  const hero = document.getElementById("hero");
  if (!canvas || !hero) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let particles = [];
  let rafId = null;
  let isActive = true;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth;
    height = hero.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticles() {
    const count = width < 640 ? 16 : 26;
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.9,
      vy: 0.14 + Math.random() * 0.24,
      vx: (Math.random() - 0.5) * 0.14,
      alpha: 0.18 + Math.random() * 0.38,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  function draw() {
    if (!isActive) return;
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.y -= p.vy;
      p.x += p.vx + Math.sin(p.phase) * 0.08;
      p.phase += 0.015;

      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }

      const twinkle = p.alpha * (0.75 + 0.25 * Math.sin(p.phase));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(201, 169, 110, ${twinkle.toFixed(3)})`;
      ctx.fill();
    }

    rafId = requestAnimationFrame(draw);
  }

  resize();
  createParticles();
  draw();

  window.addEventListener("resize", () => {
    resize();
    createParticles();
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!isActive) {
            isActive = true;
            draw();
          }
        } else {
          isActive = false;
          if (rafId) cancelAnimationFrame(rafId);
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(hero);
  }
}

/* ==========================================================================
   6. DESKTOP CUSTOM CURSOR & MAGNETIC BUTTONS
   ========================================================================== */
function setupCustomCursor() {
  const cursor = document.getElementById("cursor");
  if (!cursor) return;

  let mouseX = -100;
  let mouseY = -100;
  let curX = -100;
  let curY = -100;

  window.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.classList.add("is-visible");
  });

  document.addEventListener("mouseleave", () => {
    cursor.classList.remove("is-visible");
  });

  document.querySelectorAll("a, button, input, select, textarea").forEach((el) => {
    el.addEventListener("mouseenter", () => cursor.classList.add("is-hover"));
    el.addEventListener("mouseleave", () => cursor.classList.remove("is-hover"));
  });

  function loop() {
    curX += (mouseX - curX) * 0.18;
    curY += (mouseY - curY) * 0.18;
    cursor.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
    requestAnimationFrame(loop);
  }
  loop();
}

function setupMagneticButtons() {
  document.querySelectorAll(".magnetic").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const offsetX = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
      const offsetY = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
      btn.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;
    });

    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "translate3d(0, 0, 0)";
    });
  });
}

/* ==========================================================================
   7. AMBIENT AUDIO TOGGLE (WEB AUDIO API — MUTE BY DEFAULT)
   ========================================================================== */
function setupAmbientAudio() {
  const toggleBtn = document.getElementById("audio-toggle");
  if (!toggleBtn) return;

  toggleBtn.hidden = false;
  let audioCtx = null;
  let masterGain = null;
  let isPlaying = false;

  function initAudioEngine() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    audioCtx = new AudioCtx();
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, audioCtx.currentTime);

    filter.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    // Serene warm drone chord (D3, A3, F#4)
    const freqs = [146.83, 220.0, 369.99];
    freqs.forEach((f, idx) => {
      const osc = audioCtx.createOscillator();
      const oscGain = audioCtx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(f, audioCtx.currentTime);
      oscGain.gain.setValueAtTime(idx === 0 ? 0.45 : 0.2, audioCtx.currentTime);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
    });

    return true;
  }

  toggleBtn.addEventListener("click", async () => {
    if (!audioCtx && !initAudioEngine()) return;
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    if (!isPlaying) {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.exponentialRampToValueAtTime(0.055, now + 1.1);
      isPlaying = true;
      toggleBtn.classList.add("is-playing");
      toggleBtn.setAttribute("aria-pressed", "true");
      toggleBtn.setAttribute("aria-label", "Mute ambient sound");
    } else {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      isPlaying = false;
      toggleBtn.classList.remove("is-playing");
      toggleBtn.setAttribute("aria-pressed", "false");
      toggleBtn.setAttribute("aria-label", "Unmute ambient sound");
    }
  });
}

/* ==========================================================================
   8. RSVP FORM (WHATSAPP) & WEB SHARE API
   ========================================================================== */
function setupRsvpAndShare() {
  const form = document.getElementById("rsvp-form");
  const nameInput = document.getElementById("guest-name");
  const countSelect = document.getElementById("guest-count");
  const messageInput = document.getElementById("guest-message");
  const nameError = document.getElementById("guest-name-error");
  const statusEl = document.getElementById("rsvp-status");
  const shareBtn = document.getElementById("share-btn");

  if (form && nameInput && countSelect && messageInput && statusEl) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const guestName = nameInput.value.trim();

      if (!guestName) {
        if (nameError) nameError.textContent = "Please enter your name.";
        nameInput.focus();
        return;
      }
      if (nameError) nameError.textContent = "";

      const guestCount = countSelect.value;
      const guestMessage = messageInput.value.trim();
      const cleanPhone = String(CONFIG.whatsappNumber).replace(/\D/g, "");

      const lines = [
        `Assalamu Alaikum,`,
        `RSVP for ${CONFIG.eventTitle} (${CONFIG.dateDisplay})`,
        ``,
        `Name: ${guestName}`,
        `Guests: ${guestCount}`,
      ];
      if (guestMessage) {
        lines.push(`Message & Dua: ${guestMessage}`);
      }

      const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
      const popup = window.open(whatsappUrl, "_blank", "noopener,noreferrer");

      statusEl.innerHTML = "";
      const note = document.createTextNode(
        popup
          ? "Opening WhatsApp with your RSVP. If it didn't open, "
          : "Your RSVP is ready — "
      );
      const fallbackLink = document.createElement("a");
      fallbackLink.href = whatsappUrl;
      fallbackLink.target = "_blank";
      fallbackLink.rel = "noopener noreferrer";
      fallbackLink.textContent = "tap here to send on WhatsApp";

      statusEl.appendChild(note);
      statusEl.appendChild(fallbackLink);
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const shareUrl = window.location.href;
      const shareData = {
        title: CONFIG.shareTitle,
        text: CONFIG.shareText,
        url: shareUrl,
      };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
          if (statusEl) statusEl.textContent = "Thank you for sharing the invitation.";
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
        }
      }

      // WhatsApp fallback for browsers without Web Share API
      const waShareText = `${CONFIG.shareText}\n\n${shareUrl}`;
      const waShareUrl = `https://wa.me/?text=${encodeURIComponent(waShareText)}`;
      window.open(waShareUrl, "_blank", "noopener,noreferrer");
      if (statusEl) {
        statusEl.textContent = "Opened WhatsApp to share this invitation.";
      }
    });
  }
}
