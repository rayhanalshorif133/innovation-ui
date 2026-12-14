/* ==========================================================================
   EARN Innovation Grant 2026 — Shared Portal Interactions & Accessibility
   ========================================================================== */

(function () {
  "use strict";

  // 1. Conditional Popover Polyfill (Modern Web Guidance)
  if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
    const script = document.createElement("script");
    script.src = "https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js";
    script.async = true;
    document.head.appendChild(script);
  }

  // Bengali numeral helper
  const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  window.toBanglaDigits = function (val) {
    return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
  };

  document.addEventListener("DOMContentLoaded", () => {
    initNavbar();
    initGrmDropdowns();
    initScrollToTop();
    initAccessibilityWidget();
    initScrollSpy();
    initCountdown();
    initTickerControls();
  });

  /* ------------------------------------------------------------------------
     Mobile Navbar Drawer & Sub-dropdowns
     ------------------------------------------------------------------------ */
  function initNavbar() {
    const toggleBtn = document.querySelector("[data-mobile-menu-toggle]");
    const drawer = document.getElementById("mobile-nav-drawer");
    if (!toggleBtn || !drawer) return;

    const iconOpen = toggleBtn.querySelector("[data-icon-open]");
    const iconClose = toggleBtn.querySelector("[data-icon-close]");

    const setMenuOpen = (isOpen) => {
      drawer.hidden = !isOpen;
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      if (iconOpen) iconOpen.classList.toggle("hidden", isOpen);
      if (iconClose) iconClose.classList.toggle("hidden", !isOpen);
    };

    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      setMenuOpen(drawer.hidden);
    });

    document.addEventListener("click", (e) => {
      if (!drawer.hidden && !drawer.contains(e.target) && !toggleBtn.contains(e.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !drawer.hidden) {
        setMenuOpen(false);
        toggleBtn.focus();
      }
    });

    // Close drawer on anchor click
    drawer.querySelectorAll("a[href]").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });
  }

  /* ------------------------------------------------------------------------
     GRM & Desktop Nav Dropdowns (Accessible toggle + Escape + Outside click)
     ------------------------------------------------------------------------ */
  function initGrmDropdowns() {
    const triggers = document.querySelectorAll("[data-dropdown-trigger]");
    const closeAll = (exceptId) => {
      triggers.forEach((btn) => {
        const panelId = btn.getAttribute("aria-controls");
        if (panelId === exceptId) return;
        const panel = document.getElementById(panelId);
        if (panel && !panel.hidden) {
          panel.hidden = true;
          btn.setAttribute("aria-expanded", "false");
          const chevron = btn.querySelector("[data-chevron]");
          if (chevron) chevron.classList.remove("rotate-180");
        }
      });
    };

    triggers.forEach((btn) => {
      const panelId = btn.getAttribute("aria-controls");
      const panel = document.getElementById(panelId);
      if (!panel) return;

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = panel.hidden;
        closeAll(panelId);
        panel.hidden = !willOpen;
        btn.setAttribute("aria-expanded", String(willOpen));
        const chevron = btn.querySelector("[data-chevron]");
        if (chevron) chevron.classList.toggle("rotate-180", willOpen);
      });
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest("[data-dropdown-root]")) {
        closeAll(null);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAll(null);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Scroll to Top Floating Button (>500px)
     ------------------------------------------------------------------------ */
  function initScrollToTop() {
    const btn = document.getElementById("scroll-to-top");
    if (!btn) return;

    const onScroll = () => {
      const show = window.scrollY > 500;
      btn.classList.toggle("opacity-0", !show);
      btn.classList.toggle("pointer-events-none", !show);
      btn.classList.toggle("translate-y-4", !show);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ------------------------------------------------------------------------
     Floating Accessibility Widget (Matches live EARN Portal Widget)
     ------------------------------------------------------------------------ */
  function initAccessibilityWidget() {
    const root = document.getElementById("a11y-widget");
    if (!root) return;

    const toggleBtn = root.querySelector("[data-a11y-toggle]");
    const panel = root.querySelector("[data-a11y-panel]");
    const closeBtn = root.querySelector("[data-a11y-close]");

    const STORAGE_KEY = "earn_ig_a11y_prefs";
    const defaultState = {
      fontStep: 0, // 0, 1, 2
      letterStep: 0, // 0, 1, 2
      lineStep: 0, // 0, 1, 2
      invert: false,
      monochrome: false,
      highlightLinks: false,
      bigCursor: false,
    };

    let state = { ...defaultState };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && typeof saved === "object") state = { ...defaultState, ...saved };
    } catch (_) {}

    const fontScales = [1, 1.12, 1.24];
    const letterSpacings = ["0px", "0.6px", "1.4px"];
    const lineHeights = ["", "1.75", "2.0"];

    const applyState = () => {
      const html = document.documentElement;
      html.style.setProperty("--a11y-font-scale", String(fontScales[state.fontStep] || 1));
      html.style.setProperty("--a11y-letter-spacing", letterSpacings[state.letterStep] || "0px");
      document.body.style.lineHeight = lineHeights[state.lineStep] || "";

      html.classList.toggle("a11y-invert", !!state.invert);
      html.classList.toggle("a11y-monochrome", !!state.monochrome);
      html.classList.toggle("a11y-highlight-links", !!state.highlightLinks);
      html.classList.toggle("a11y-big-cursor", !!state.bigCursor);

      // Update indicator dots / labels
      const fontLabel = root.querySelector("[data-a11y-font-val]");
      if (fontLabel) fontLabel.textContent = ["১x", "১.১২x", "১.২৪x"][state.fontStep];
      const letterLabel = root.querySelector("[data-a11y-letter-val]");
      if (letterLabel) letterLabel.textContent = ["স্বাভাবিক", "মাঝারি", "বড়"][state.letterStep];
      const lineLabel = root.querySelector("[data-a11y-line-val]");
      if (lineLabel) lineLabel.textContent = ["স্বাভাবিক", "১.৭৫x", "২.০x"][state.lineStep];

      root.querySelectorAll("[data-a11y-flag]").forEach((btn) => {
        const key = btn.getAttribute("data-a11y-flag");
        const active = !!state[key];
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("bg-[#046c4e]", active);
        btn.classList.toggle("text-white", active);
        btn.classList.toggle("border-[#046c4e]", active);
        btn.classList.toggle("bg-gray-50", !active);
        btn.classList.toggle("text-gray-700", !active);
        btn.classList.toggle("border-gray-200", !active);
      });

      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (_) {}
    };

    const setOpen = (isOpen) => {
      panel.hidden = !isOpen;
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    };

    toggleBtn.addEventListener("click", () => setOpen(panel.hidden));
    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));

    root.querySelectorAll("[data-a11y-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [prop, dir] = btn.getAttribute("data-a11y-step").split(":");
        const delta = dir === "+" ? 1 : -1;
        state[prop] = Math.max(0, Math.min(2, (state[prop] || 0) + delta));
        applyState();
      });
    });

    root.querySelectorAll("[data-a11y-flag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-a11y-flag");
        state[key] = !state[key];
        if (key === "invert" && state.invert) state.monochrome = false;
        if (key === "monochrome" && state.monochrome) state.invert = false;
        applyState();
      });
    });

    const resetBtn = root.querySelector("[data-a11y-reset]");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state = { ...defaultState };
        applyState();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        setOpen(false);
        toggleBtn.focus();
      }
    });

    applyState();
  }

  /* ------------------------------------------------------------------------
     Scrollspy Left Floating Navigation (Modern scroll-target-group + IO fallback)
     ------------------------------------------------------------------------ */
  function initScrollSpy() {
    const nav = document.querySelector(".ig-section-nav");
    const mobileFab = document.getElementById("mobile-section-fab");
    const mobileSheet = document.getElementById("mobile-section-sheet");

    if (mobileFab && mobileSheet) {
      mobileFab.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = mobileSheet.hidden;
        mobileSheet.hidden = !open;
        mobileFab.setAttribute("aria-expanded", String(open));
      });
      mobileSheet.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          mobileSheet.hidden = true;
          mobileFab.setAttribute("aria-expanded", "false");
        });
      });
      document.addEventListener("click", (e) => {
        if (!mobileSheet.hidden && !mobileSheet.contains(e.target) && !mobileFab.contains(e.target)) {
          mobileSheet.hidden = true;
          mobileFab.setAttribute("aria-expanded", "false");
        }
      });
    }

    if (!nav) return;
    const links = Array.from(nav.querySelectorAll("a[href^='#']"));
    const sections = links
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    const supportsScrollTargetGroup =
      typeof CSS !== "undefined" && CSS.supports && CSS.supports("scroll-target-group: auto");

    if (supportsScrollTargetGroup) {
      const syncAriaCurrent = () => {
        const current = nav.querySelector("a:target-current");
        links.forEach((link) => {
          link.setAttribute("aria-current", link === current ? "true" : "false");
        });
      };
      syncAriaCurrent();
      document.addEventListener("scrollend", syncAriaCurrent, { passive: true });
    } else if ("IntersectionObserver" in window && sections.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              links.forEach((link) => {
                const active = link.getAttribute("href") === `#${id}`;
                link.classList.toggle("target-current", active);
                link.setAttribute("aria-current", active ? "true" : "false");
              });
            }
          });
        },
        { rootMargin: "-40% 0px -45% 0px", threshold: 0 }
      );
      sections.forEach((s) => observer.observe(s));
    }
  }

  /* ------------------------------------------------------------------------
     Live Countdown Timer (Innovation Grant Deadline: 15 Dec 2026, 5:00 PM +06:00)
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const daysEl = document.getElementById("ig-days");
    const hoursEl = document.getElementById("ig-hours");
    const minsEl = document.getElementById("ig-mins");
    if (!daysEl || !hoursEl || !minsEl) return;

    const deadlineMs = new Date("2026-12-15T17:00:00+06:00").getTime();

    const pad2 = (n) => String(Math.max(0, n)).padStart(2, "0");

    const update = () => {
      const lang = document.documentElement.lang || "bn";
      const diff = Math.max(0, deadlineMs - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);

      const fmt = (n) => (lang === "en" ? pad2(n) : window.toBanglaDigits(pad2(n)));
      daysEl.textContent = fmt(days);
      hoursEl.textContent = fmt(hours);
      minsEl.textContent = fmt(mins);
    };

    update();
    window.addEventListener("ig:langchange", update);
    setInterval(update, 15000);
  }

  /* ------------------------------------------------------------------------
     EARN Sub-page Top Ticker Pause/Play Controls
     ------------------------------------------------------------------------ */
  function initTickerControls() {
    const track = document.querySelector(".earn-ticker-track");
    const pauseBtn = document.querySelector("[data-ticker-toggle]");
    if (!track || !pauseBtn) return;

    pauseBtn.addEventListener("click", () => {
      const paused = track.classList.toggle("is-paused");
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.setAttribute("aria-label", paused ? "চালু করুন" : "বিরতি দিন");
      const iconPause = pauseBtn.querySelector("[data-icon-pause]");
      const iconPlay = pauseBtn.querySelector("[data-icon-play]");
      if (iconPause) iconPause.classList.toggle("hidden", paused);
      if (iconPlay) iconPlay.classList.toggle("hidden", !paused);
    });
  }

  /* ------------------------------------------------------------------------
     Accessible Form Validation Helper (Modern Web Guidance)
     - Validate on blur (if edited)
     - Clear on input once valid
     - On submit, focus first invalid field & show live status banner
     ------------------------------------------------------------------------ */
  window.bindAccessibleForm = function (form, onValidSubmit) {
    if (!form) return;

    const getErrorEl = (field) => {
      const id = field.id + "-error";
      return document.getElementById(id);
    };

    const setFieldError = (field, message) => {
      const errEl = getErrorEl(field);
      if (message) {
        field.setAttribute("aria-invalid", "true");
        if (errEl) {
          errEl.textContent = message;
          errEl.classList.remove("hidden");
        }
      } else {
        field.removeAttribute("aria-invalid");
        if (errEl) {
          errEl.textContent = "";
          errEl.classList.add("hidden");
        }
      }
    };

    const validateField = (field) => {
      if (field.disabled || field.type === "hidden" || field.closest("[hidden]")) {
        setFieldError(field, "");
        return true;
      }

      const customMsg = field.dataset.errorMsg || "অনুগ্রহ করে সঠিক তথ্য প্রদান করুন।";
      const requiredMsg = field.dataset.requiredMsg || "এই ঘরটি পূরণ করা আবশ্যক।";

      if (field.type === "radio") {
        const group = form.querySelectorAll(`input[type="radio"][name="${field.name}"]`);
        const isReq = Array.from(group).some((r) => r.required);
        const anyChecked = Array.from(group).some((r) => r.checked);
        const errEl = document.getElementById(field.name + "-error");
        if (isReq && !anyChecked) {
          if (errEl) {
            errEl.textContent = requiredMsg;
            errEl.classList.remove("hidden");
          }
          return false;
        }
        if (errEl) {
          errEl.textContent = "";
          errEl.classList.add("hidden");
        }
        return true;
      }

      const val = (field.value || "").trim();
      if (field.required && !val) {
        setFieldError(field, requiredMsg);
        return false;
      }

      if (val && field.dataset.bdPhone !== undefined) {
        // Normalize Bengali digits to Latin for validation
        const norm = val.replace(/[০-৯]/g, (ch) => String(BN_DIGITS.indexOf(ch)));
        if (!/^01[3-9]\d{8}$/.test(norm)) {
          setFieldError(field, customMsg);
          return false;
        }
      }

      if (val && field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        setFieldError(field, customMsg);
        return false;
      }

      if (val && field.pattern && !new RegExp(`^${field.pattern}$`).test(val)) {
        setFieldError(field, customMsg);
        return false;
      }

      setFieldError(field, "");
      return true;
    };

    const fields = Array.from(form.querySelectorAll("input, select, textarea"));
    fields.forEach((field) => {
      field.addEventListener("blur", () => {
        if ((field.value || "").trim() !== "" || field.dataset.touched === "true") {
          validateField(field);
        }
      });
      field.addEventListener("input", () => {
        field.dataset.touched = "true";
        if (field.getAttribute("aria-invalid") === "true") {
          validateField(field);
        }
      });
      field.addEventListener("change", () => {
        field.dataset.touched = "true";
        validateField(field);
      });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let firstInvalid = null;
      const checkedRadios = new Set();

      fields.forEach((field) => {
        if (field.type === "radio") {
          if (checkedRadios.has(field.name)) return;
          checkedRadios.add(field.name);
        }
        const ok = validateField(field);
        if (!ok && !firstInvalid) {
          firstInvalid = field;
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }

      if (typeof onValidSubmit === "function") {
        onValidSubmit(new FormData(form));
      }
    });
  };
})();
