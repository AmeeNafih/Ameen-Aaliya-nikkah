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
  groomParents: "Son of\nAbdul Nafi Padippurackal & Hasina Nafi",
  brideParents: "Daughter of\nRifai Vettikkal & Nusaifa Rifai",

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

  // Site, RSVP & Sharing
  siteUrl: "https://ameen-aaliya-nikkah.vercel.app/",
  // International format without '+' or spaces (e.g. "919020646620")
  whatsappNumber: "919020646620",
  shareTitle: "Ameen & Aaliya | Nikah Invitation",
  shareText:
    "In the name of Allah, Ameen & Aaliya warmly invite you to our Nikah on Thursday, 28 January 2027 at 11:30 AM IST at Muhyidheen Juma Masjid, Erattupetta.",

  // Background Music (soft, loopable track supplied at assets/music.mp3)
  audio: {
    enabled: true,
    src: "assets/music.mp3",
    volume: 0.3,
    fadeInMs: 2000,
    fadeOutMs: 450,
  },

  // Experience Toggles
  enableLoader: true,
  loaderAutoOpenDelay: 0, // 0 = wait for "Open Invitation" tap so music starts on user gesture
};

let musicController = null;

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchDevice =
    window.matchMedia("(hover: none), (pointer: coarse)").matches ||
    "ontouchstart" in window;

  bindConfigToDOM();
  applyPersonalisedGreeting();
  setupCalendarActions();
  setupCountdown();
  setupRsvpAndShare();

  if (CONFIG.audio && CONFIG.audio.enabled) {
    musicController = setupBackgroundMusic();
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
   1b. PERSONALISED GUEST GREETING (?to=Name)
   ========================================================================== */
function applyPersonalisedGreeting() {
  const greetingEl = document.getElementById("hero-greeting");
  if (!greetingEl) return;

  const rawTo = new URLSearchParams(window.location.search).get("to");
  if (!rawTo) {
    greetingEl.hidden = true;
    return;
  }

  // Strip angle brackets/control chars, normalize whitespace, limit to 40 chars
  const sanitized = rawTo
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);

  if (!sanitized) {
    greetingEl.hidden = true;
    return;
  }

  greetingEl.textContent = `Dear ${sanitized},`;
  greetingEl.hidden = false;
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

  // Google Calendar link (IST / Asia/Kolkata)
  const gcalBtn = document.getElementById("gcal-btn");
  if (gcalBtn) {
    const endHour = String(11 + CONFIG.eventDurationHours).padStart(2, "0");
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: CONFIG.eventTitle,
      dates: `20270128T113000/20270128T${endHour}3000`,
      ctz: "Asia/Kolkata",
      location: CONFIG.venueAddress,
      details: `Nikah of ${CONFIG.groomFullName} & ${CONFIG.brideFullName} on ${CONFIG.dateDisplay} at ${CONFIG.timeDisplay} IST.`,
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
    gridEl.classList.add("is-ready");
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
    const openFallback = () => {
      if (musicController) musicController.startFromGesture();
      loader.classList.add("is-done");
      document.body.classList.remove("is-locked");
    };
    if (openBtn) openBtn.addEventListener("click", openFallback);
    loader.addEventListener("click", openFallback);
    if (CONFIG.loaderAutoOpenDelay > 0) {
      setTimeout(openFallback, CONFIG.loaderAutoOpenDelay);
    }
    return;
  }

  // Initial Hero states (only hidden once GSAP is guaranteed loaded)
  gsap.set(".hero__bismillah", { opacity: 0, y: 18 });
  gsap.set(heroCharTargets, { yPercent: 115, opacity: 0 });
  gsap.set(".hero__amp", { scale: 0.7, opacity: 0 });
  gsap.set(".hero__greeting, .hero__subtitle, .hero__date", { opacity: 0, y: 14 });
  gsap.set(".hero__scroll", { opacity: 0 });
  gsap.set(".hero-arch-star", { scale: 0, opacity: 0, transformOrigin: "center" });

  let loaderOpened = false;
  document.body.classList.add("is-locked");

  function openInvitation(isUserGesture = false) {
    if (loaderOpened) return;
    loaderOpened = true;

    // Trigger music synchronously inside the "Open Invitation" tap gesture (iOS Safari / Android Chrome)
    if (isUserGesture && musicController) {
      musicController.startFromGesture();
    }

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
        ".hero__greeting, .hero__subtitle, .hero__date",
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

  const handleOpenClick = (e) => {
    e.stopPropagation();
    openInvitation(true);
  };

  if (openBtn) {
    openBtn.addEventListener("click", handleOpenClick);
  }
  loader.addEventListener("click", handleOpenClick);
  if (CONFIG.loaderAutoOpenDelay > 0) {
    setTimeout(() => openInvitation(false), CONFIG.loaderAutoOpenDelay);
  }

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
   7. BACKGROUND MUSIC PLAYER (USER-GESTURE START, SAFE SILENT FAILURE)
   ========================================================================== */
function setupBackgroundMusic() {
  const toggleBtn = document.getElementById("audio-toggle");
  const audioEl = document.getElementById("bg-music");
  if (!toggleBtn || !audioEl || !CONFIG.audio || !CONFIG.audio.src) {
    return null;
  }

  const SESSION_MUTE_KEY = "nikah_audio_muted";
  const targetVol = Math.min(Math.max(CONFIG.audio.volume ?? 0.3, 0), 1);
  const fadeInMs = CONFIG.audio.fadeInMs ?? 2000;
  const fadeOutMs = CONFIG.audio.fadeOutMs ?? 450;

  let manualMute = sessionStorage.getItem(SESSION_MUTE_KEY) === "true";
  let isPlaying = false;
  let audioAvailable = true;
  let fadeRaf = null;
  let audioCtx = null;
  let gainNode = null;
  let sourceConnected = false;

  audioEl.preload = "metadata";
  audioEl.loop = true;
  audioEl.volume = 0;

  function setToggleUI(playing) {
    toggleBtn.classList.toggle("is-playing", playing);
    toggleBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    toggleBtn.setAttribute(
      "aria-label",
      playing ? "Mute background music" : "Unmute background music"
    );
  }

  function disableAudioSilently() {
    audioAvailable = false;
    isPlaying = false;
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    toggleBtn.hidden = true;
  }

  // Handle missing or unreadable audio file silently without throwing
  audioEl.addEventListener("error", disableAudioSilently);
  audioEl.src = CONFIG.audio.src;
  toggleBtn.hidden = false;
  setToggleUI(false);

  // Route through Web Audio GainNode when possible so volume fades work on iOS Safari too
  function ensureAudioGraph() {
    if (sourceConnected) {
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return true;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaElementSource(audioEl);
      gainNode = audioCtx.createGain();
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
      source.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      audioEl.volume = 1;
      sourceConnected = true;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return true;
    } catch {
      return false;
    }
  }

  function getCurrentLevel() {
    if (sourceConnected && gainNode) return gainNode.gain.value;
    return audioEl.volume;
  }

  function setLevel(val) {
    const clamped = Math.min(Math.max(val, 0), 1);
    if (sourceConnected && gainNode && audioCtx) {
      gainNode.gain.setValueAtTime(clamped, audioCtx.currentTime);
    } else {
      try {
        audioEl.volume = clamped;
      } catch {
        // Ignore read-only volume errors on iOS Safari fallback
      }
    }
  }

  function rampVolume(from, to, durationMs, onDone) {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const start = performance.now();
    function step(now) {
      const progress = durationMs <= 0 ? 1 : Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 2);
      setLevel(from + (to - from) * eased);
      if (progress < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        if (onDone) onDone();
      }
    }
    fadeRaf = requestAnimationFrame(step);
  }

  function playWithFadeIn() {
    if (!audioAvailable || manualMute) return;
    ensureAudioGraph();
    setLevel(0);
    let playPromise;
    try {
      playPromise = audioEl.play();
    } catch {
      return;
    }
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          if (!audioAvailable || manualMute) {
            audioEl.pause();
            return;
          }
          isPlaying = true;
          setToggleUI(true);
          rampVolume(0, targetVol, fadeInMs);
        })
        .catch(() => {
          isPlaying = false;
          setToggleUI(false);
        });
    } else {
      isPlaying = true;
      setToggleUI(true);
      rampVolume(0, targetVol, fadeInMs);
    }
  }

  function pauseWithFadeOut(onPaused) {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const current = getCurrentLevel();
    rampVolume(current, 0, fadeOutMs, () => {
      audioEl.pause();
      isPlaying = false;
      setToggleUI(false);
      if (onPaused) onPaused();
    });
  }

  toggleBtn.addEventListener("click", () => {
    if (!audioAvailable) return;
    if (isPlaying) {
      manualMute = true;
      sessionStorage.setItem(SESSION_MUTE_KEY, "true");
      pauseWithFadeOut();
    } else {
      manualMute = false;
      sessionStorage.setItem(SESSION_MUTE_KEY, "false");
      playWithFadeIn();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!audioAvailable) return;
    if (document.hidden) {
      if (isPlaying) {
        if (fadeRaf) cancelAnimationFrame(fadeRaf);
        audioEl.pause();
        isPlaying = false;
        setToggleUI(false);
      }
    } else if (!manualMute && audioEl.dataset.started === "true") {
      playWithFadeIn();
    }
  });

  return {
    startFromGesture() {
      if (!audioAvailable) return;
      audioEl.dataset.started = "true";
      if (!manualMute) {
        playWithFadeIn();
      }
    },
  };
}

/* ==========================================================================
   8. RSVP FORM (WHATSAPP + CLIPBOARD FALLBACK) & WEB SHARE API
   ========================================================================== */
function setupRsvpAndShare() {
  const form = document.getElementById("rsvp-form");
  const nameInput = document.getElementById("guest-name");
  const countSelect = document.getElementById("guest-count");
  const messageInput = document.getElementById("guest-message");
  const nameError = document.getElementById("guest-name-error");
  const submitBtn = document.getElementById("rsvp-submit-btn");
  const statusEl = document.getElementById("rsvp-status");
  const shareBtn = document.getElementById("share-btn");

  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  if (form && nameInput && countSelect && messageInput && statusEl) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const guestName = nameInput.value.trim();

      if (!guestName) {
        if (nameError) nameError.textContent = "Please enter your name.";
        nameInput.focus();
        return;
      }
      if (nameError) nameError.textContent = "";

      const submitLabel = submitBtn ? submitBtn.querySelector("span") : null;
      const originalLabel = submitLabel ? submitLabel.textContent : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        if (submitLabel) submitLabel.textContent = "Opening WhatsApp...";
      }

      const guestCount = countSelect.value;
      const guestMessage = messageInput.value.trim();
      const cleanPhone = String(CONFIG.whatsappNumber).replace(/\D/g, "");

      const lines = [
        "Assalamu Alaikum,",
        `RSVP for ${CONFIG.eventTitle} (${CONFIG.dateDisplay})`,
        "",
        `Name: ${guestName}`,
        `Guests: ${guestCount}`,
      ];
      if (guestMessage) {
        lines.push(`Message & Dua: ${guestMessage}`);
      }

      const plainMessage = lines.join("\n");
      const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(plainMessage)}`;

      let popup = null;
      try {
        popup = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      } catch {
        popup = null;
      }

      statusEl.innerHTML = "";
      if (popup) {
        statusEl.appendChild(
          document.createTextNode("Opening WhatsApp with your RSVP. If it didn't open, ")
        );
      } else {
        const copied = await copyToClipboard(plainMessage);
        statusEl.appendChild(
          document.createTextNode(
            copied
              ? "Popup blocked — RSVP message copied to clipboard. "
              : "Your RSVP is ready — "
          )
        );
      }

      const fallbackLink = document.createElement("a");
      fallbackLink.href = whatsappUrl;
      fallbackLink.target = "_blank";
      fallbackLink.rel = "noopener noreferrer";
      fallbackLink.textContent = "tap here to send on WhatsApp";
      statusEl.appendChild(fallbackLink);

      setTimeout(() => {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (submitLabel && originalLabel) submitLabel.textContent = originalLabel;
        }
      }, 600);
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const shareUrl = CONFIG.siteUrl || window.location.href;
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

      // WhatsApp share fallback on desktop / unsupported browsers
      const waShareText = `${CONFIG.shareText}\n\n${shareUrl}`;
      const waShareUrl = `https://wa.me/?text=${encodeURIComponent(waShareText)}`;
      window.open(waShareUrl, "_blank", "noopener,noreferrer");
      if (statusEl) {
        statusEl.textContent = "Opened WhatsApp to share this invitation.";
      }
    });
  }
}
