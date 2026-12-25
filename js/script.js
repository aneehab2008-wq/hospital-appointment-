/* ============================================================
   MediCare International Hospital — script.js
   Navigation, scroll reveal, hero counters & appointment booking
   ============================================================ */

"use strict";

/* ============================================================
   DATA — doctors and booking time slots
   ============================================================ */
const DOCTORS = {
  "Cardiology": [
    "Dr. Alan Reyes — Senior Interventional Cardiologist",
    "Dr. Laura Bennett — Consultant Cardiologist",
  ],
  "Neurology": [
    "Dr. Sarah Mitchell — Consultant Neurologist",
    "Dr. Omar Hassan — Paediatric Neurologist",
  ],
  "Orthopaedics": [
    "Dr. James Okafor — Orthopaedic & Joint Replacement Surgeon",
  ],
  "Dermatology": [
    "Dr. Priya Nair — Consultant Dermatologist",
  ],
  "Paediatrics": [
    "Dr. Emily Carter — Senior Paediatrician",
  ],
  "General Medicine": [
    "Dr. Michael Chen — Consultant General Physician",
  ],
};

const TIME_SLOTS = [
  "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
  "12:00 PM", "12:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM",
  "04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM",
  "07:00 PM", "07:30 PM",
];

/* ============================================================
   HELPERS
   ============================================================ */
function $(selector) { return document.querySelector(selector); }
function $all(selector) { return Array.from(document.querySelectorAll(selector)); }

/* ============================================================
   NAVIGATION — hamburger, scroll shadow, active link
   ============================================================ */
(function initNavigation() {
  const hamburger = $("#hamburger");
  const navLinks = $("#navLinks");
  const navbar = $("#navbar");

  // Mobile menu overlay
  const overlay = document.createElement("div");
  overlay.className = "nav-overlay";
  document.body.appendChild(overlay);

  function closeMenu() {
    navLinks.classList.remove("open");
    overlay.classList.remove("show");
    hamburger.classList.remove("open");
    hamburger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  if (hamburger && navLinks) {
    hamburger.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      overlay.classList.toggle("show", isOpen);
      hamburger.classList.toggle("open", isOpen);
      hamburger.setAttribute("aria-expanded", String(isOpen));
      document.body.style.overflow = isOpen ? "hidden" : "";
    });

    overlay.addEventListener("click", closeMenu);
    $all("#navLinks a").forEach((link) => link.addEventListener("click", closeMenu));
  }

  // Shadow + solid background once page is scrolled
  window.addEventListener("scroll", () => {
    if (navbar) navbar.classList.toggle("scrolled", window.scrollY > 10);
  }, { passive: true });

  // Highlight the section currently in view (home page only)
  const sections = $all("section[id]");
  if (sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        $all(".nav-link").forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });

    sections.forEach((sec) => spy.observe(sec));
  }
})();

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
(function initReveal() {
  const targets = $all(".card, .section-head, .about-media, .about-content, .support-banner");
  targets.forEach((el, i) => {
    el.classList.add("reveal");
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
  });

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach((el) => revealObserver.observe(el));
})();

/* ============================================================
   HERO STAT COUNTERS
   ============================================================ */
(function initCounters() {
  const counters = $all("[data-count]");
  if (!counters.length) return;

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      const duration = 1400;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min((now - start) / duration, 1);
        el.textContent = Math.floor(progress * target);
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      counterObserver.unobserve(el);
    });
  }, { threshold: 0.4 });

  counters.forEach((el) => counterObserver.observe(el));
})();

/* ============================================================
   APPOINTMENT BOOKING (appointment.html)
   ============================================================ */
(function initBooking() {
  const form = $("#appointmentForm");
  if (!form) return; // not on the booking page

  const departmentSelect = $("#department");
  const doctorSelect = $("#doctor");
  const dateInput = $("#date");
  const successPanel = $("#successPanel");
  const bookingGrid = $("#bookingGrid");

  /* ---- Populate time slots ---- */
  const timeSelect = $("#time");
  TIME_SLOTS.forEach((slot) => {
    const opt = document.createElement("option");
    opt.value = slot;
    opt.textContent = slot;
    timeSelect.appendChild(opt);
  });

  /* ---- Department -> dependent doctor list ---- */
  function populateDoctors(dept, selected) {
    doctorSelect.innerHTML = '<option value="">Choose a doctor</option>';
    (DOCTORS[dept] || []).forEach((name) => {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      doctorSelect.appendChild(opt);
    });
    if (selected) doctorSelect.value = selected;
  }
  populateDoctors("");

  departmentSelect.addEventListener("change", () => {
    populateDoctors(departmentSelect.value);
    clearError(departmentSelect);
    clearError(doctorSelect);
  });

  /* ---- Pre-select doctor when arriving from a doctor card ---- */
  const params = new URLSearchParams(window.location.search);
  const preselected = params.get("doctor");
  if (preselected) {
    const prettyName = preselected.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    for (const [dept, doctors] of Object.entries(DOCTORS)) {
      const match = doctors.find((d) => d.toLowerCase().includes(prettyName.toLowerCase()));
      if (match) {
        departmentSelect.value = dept;
        populateDoctors(dept, match);
        break;
      }
    }
  }

  /* ---- Restrict date picker to today onwards ---- */
  const todayStr = getLocalDateString(new Date());
  dateInput.min = todayStr;

  function getLocalDateString(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  /* ---- Validation ---- */
  function setError(input, message) {
    const errorEl = $(`#err-${input.id}`);
    input.classList.add("invalid");
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add("show");
    }
  }

  function clearError(input) {
    const errorEl = $(`#err-${input.id}`);
    input.classList.remove("invalid");
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.classList.remove("show");
    }
  }

  function validateField(input) {
    const value = input.value.trim();

    switch (input.id) {
      case "fullName":
        if (!value) return setError(input, "Please enter the patient's full name."), false;
        if (value.length < 3) return setError(input, "Name must be at least 3 characters."), false;
        break;

      case "age": {
        const age = Number(value);
        if (!value) return setError(input, "Please enter the patient's age."), false;
        if (!Number.isInteger(age) || age < 1 || age > 120) return setError(input, "Enter a valid age between 1 and 120."), false;
        break;
      }

      case "gender":
        if (!value) return setError(input, "Please select a gender."), false;
        break;

      case "phone": {
        const digits = value.replace(/[^\d]/g, "");
        if (!value) return setError(input, "Please enter a phone number."), false;
        if (!/^[+\d][\d\s\-()]{6,19}$/.test(value) || digits.length < 7 || digits.length > 15) {
          return setError(input, "Enter a valid phone number (7–15 digits)."), false;
        }
        break;
      }

      case "email":
        if (!value) return setError(input, "Please enter an email address."), false;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return setError(input, "Enter a valid email address."), false;
        break;

      case "department":
        if (!value) return setError(input, "Please select a department."), false;
        break;

      case "doctor":
        if (!value) return setError(input, "Please select a doctor."), false;
        break;

      case "date": {
        if (!value) return setError(input, "Please choose an appointment date."), false;
        const [y, m, d] = value.split("-").map(Number);
        const chosen = new Date(y, m - 1, d);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (chosen < today) return setError(input, "Appointment date cannot be in the past."), false;
        break;
      }

      case "time":
        if (!value) return setError(input, "Please choose an appointment time."), false;
        break;
    }
    return true;
  }

  const requiredFields = ["fullName", "age", "gender", "phone", "email", "department", "doctor", "date", "time"]
    .map((id) => $("#" + id));

  requiredFields.forEach((input) => {
    input.addEventListener("blur", () => validateField(input));
    input.addEventListener("input", () => { if (input.classList.contains("invalid")) validateField(input); });
    input.addEventListener("change", () => { if (input.classList.contains("invalid")) validateField(input); });
  });

  /* ---- Submit ---- */
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    let firstInvalid = null;
    requiredFields.forEach((input) => {
      const ok = validateField(input);
      if (!ok && !firstInvalid) firstInvalid = input;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    showSuccess();
  });

  /* ---- Success confirmation ---- */
  function formatDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    });
  }

  function showSuccess() {
    $("#sumName").textContent = $("#fullName").value.trim();
    $("#sumDepartment").textContent = departmentSelect.value;
    $("#sumDoctor").textContent = doctorSelect.value;
    $("#sumDate").textContent = formatDate(dateInput.value);
    $("#sumTime").textContent = timeSelect.value;
    $("#sumRef").textContent = "MCH-" + Date.now().toString().slice(-8);

    bookingGrid.style.display = "none";
    successPanel.classList.add("show");
    successPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---- Book another appointment ---- */
  $("#newBookingBtn").addEventListener("click", () => {
    form.reset();
    populateDoctors("");
    requiredFields.forEach(clearError);
    successPanel.classList.remove("show");
    bookingGrid.style.display = "";
    bookingGrid.scrollIntoView({ behavior: "smooth", block: "start" });
  });
})();
