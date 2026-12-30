/* ==========================================================================
   KESTREL MOTORWORKS — Theme Persistence, Ledger Filter, Estimator & Booking
   ========================================================================== */
(function () {
  "use strict";

  var THEME_KEY = "km_theme_v1";
  var VALID_THEMES = ["shop-steel", "parchment-manual", "garage-slate"];

  function applyTheme(theme) {
    if (VALID_THEMES.indexOf(theme) === -1) theme = "shop-steel";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {}
    var btns = document.querySelectorAll("[data-theme-choice]");
    btns.forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-theme-choice") === theme ? "true" : "false");
    });
  }

  function initTheme() {
    var saved = "shop-steel";
    try {
      var stored = localStorage.getItem(THEME_KEY);
      if (stored && VALID_THEMES.indexOf(stored) !== -1) saved = stored;
    } catch (e) {}
    applyTheme(saved);

    document.querySelectorAll("[data-theme-choice]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyTheme(btn.getAttribute("data-theme-choice"));
      });
    });
  }

  function initMobileMenu() {
    var menuBtn = document.getElementById("km-menu-btn");
    var drawer = document.getElementById("km-mobile-drawer");
    if (!menuBtn || !drawer) return;

    menuBtn.addEventListener("click", function () {
      var isOpen = drawer.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function initLedgerFilter() {
    var btns = document.querySelectorAll("[data-bay-filter]");
    var cards = document.querySelectorAll("[data-bay-cat]");
    if (!btns.length) return;

    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-bay-filter");
        btns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        cards.forEach(function (card) {
          var match = cat === "all" || card.getAttribute("data-bay-cat") === cat;
          card.hidden = !match;
        });
      });
    });
  }

  function initEstimator() {
    var state = {
      vehicle: "euro",
      mileage: "60k",
      service: "brakes",
      addons: {}
    };

    var VEHICLE_DATA = {
      compact: { label: "Compact / Sedan", mult: 0.90 },
      suv: { label: "Crossover / SUV", mult: 1.08 },
      euro: { label: "European Performance", mult: 1.22 },
      truck: { label: "Light Truck / AWD", mult: 1.15 }
    };

    var MILEAGE_DATA = {
      "30k": {
        label: "30,000 mi",
        check: "30k Factory Interval: Brake fluid moisture check & cabin/intake filter swap"
      },
      "60k": {
        label: "60,000 mi",
        check: "60k Factory Interval: Spark plugs, transmission fluid & serpentine belt inspection"
      },
      "90k": {
        label: "90,000 mi",
        check: "90k Factory Interval: Coolant pressure test, control-arm bushings & alternator load check"
      },
      "120k": {
        label: "120,000+ mi",
        check: "120k+ High-Mileage Audit: Timing assembly, oil seals & full suspension geometry check"
      }
    };

    var SERVICE_DATA = {
      brakes: {
        title: "Brake Pad & Rotor Service",
        baseMin: 340,
        baseMax: 410,
        hours: 2.0,
        turnaround: "Same-Day Bay Release",
        checks: [
          "Micrometer rotor runout & caliper slide-pin lubrication",
          "OEM low-dust pad bedding & torque-verified wheel lug sequence"
        ]
      },
      ecu: {
        title: "Check-Engine ECU Diagnostic",
        baseMin: 165,
        baseMax: 225,
        hours: 1.5,
        turnaround: "Same-Day Digital Report",
        checks: [
          "Factory-level bi-directional ECU fault scan & live sensor telemetry",
          "Smoke-test intake/vacuum verification with photo-annotated findings"
        ]
      },
      interval: {
        title: "Major Factory Interval Service",
        baseMin: 420,
        baseMax: 520,
        hours: 3.0,
        turnaround: "Same-Day (Drop-Off by 09:00)",
        checks: [
          "Full-synthetic OEM-spec oil, oil filter & magnetic drain plug torque",
          "Complete drivetrain fluid level audit & underbody leak inspection"
        ]
      },
      suspension: {
        title: "Suspension & Alignment Overhaul",
        baseMin: 510,
        baseMax: 640,
        hours: 4.0,
        turnaround: "1-Day Bay Allocation",
        checks: [
          "Strut mount, sway-bar end-link & tie-rod play measurement on lift",
          "Road-force balance check & pre/post camber-toe geometry printout"
        ]
      },
      cooling: {
        title: "Cooling & Timing System Service",
        baseMin: 680,
        baseMax: 840,
        hours: 5.0,
        turnaround: "1-Day Bay Allocation",
        checks: [
          "Water pump, thermostat housing & vacuum coolant bleed verification",
          "Thermal-camera operating temperature validation on road test"
        ]
      }
    };

    var ADDON_DATA = {
      alignment: { label: "4-Wheel Laser Alignment", price: 135, hours: 1.0 },
      flush: { label: "DOT-4 Brake Fluid Flush", price: 115, hours: 0.5 },
      battery: { label: "Battery & Alternator Load Test", price: 45, hours: 0.25 },
      pretrip: { label: "50-Point Pre-Trip Safety Audit", price: 75, hours: 0.5 }
    };

    var elTitle = document.getElementById("km-wo-title");
    var elPrice = document.getElementById("km-wo-price");
    var elTime = document.getElementById("km-wo-time");
    var elTurnaround = document.getElementById("km-wo-turnaround");
    var elList = document.getElementById("km-wo-list");
    var loadBtn = document.getElementById("km-load-booking");

    if (!elTitle || !elPrice) return;

    function compute() {
      var v = VEHICLE_DATA[state.vehicle] || VEHICLE_DATA.euro;
      var m = MILEAGE_DATA[state.mileage] || MILEAGE_DATA["60k"];
      var s = SERVICE_DATA[state.service] || SERVICE_DATA.brakes;

      var minTotal = Math.round((s.baseMin * v.mult) / 5) * 5;
      var maxTotal = Math.round((s.baseMax * v.mult) / 5) * 5;
      var totalHours = s.hours;
      var addonNames = [];

      Object.keys(state.addons).forEach(function (k) {
        if (state.addons[k] && ADDON_DATA[k]) {
          minTotal += ADDON_DATA[k].price;
          maxTotal += ADDON_DATA[k].price;
          totalHours += ADDON_DATA[k].hours;
          addonNames.push(ADDON_DATA[k].label);
        }
      });

      elTitle.textContent = s.title;
      elPrice.textContent = "$" + minTotal + " – $" + maxTotal;
      elTime.textContent = totalHours.toFixed(totalHours % 1 === 0 ? 1 : 2).replace(/\.00$/, ".0") + " hrs bay time";
      elTurnaround.textContent = totalHours >= 4.5 ? "1-Day Bay Allocation" : s.turnaround;

      var items = [m.check].concat(s.checks);
      if (addonNames.length) {
        items.push("Selected Modules: " + addonNames.join(" + "));
      }

      elList.innerHTML = "";
      items.forEach(function (txt) {
        var li = document.createElement("li");
        li.textContent = txt;
        elList.appendChild(li);
      });

      return {
        summary:
          s.title +
          " (" +
          v.label +
          ", " +
          m.label +
          ") — Est. $" +
          minTotal +
          "-$" +
          maxTotal +
          " / " +
          elTime.textContent +
          (addonNames.length ? " | Add-ons: " + addonNames.join(", ") : "")
      };
    }

    document.querySelectorAll("[data-est-group]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var group = btn.getAttribute("data-est-group");
        var val = btn.getAttribute("data-est-val");
        state[group] = val;
        document.querySelectorAll('[data-est-group="' + group + '"]').forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        compute();
      });
    });

    document.querySelectorAll("[data-addon]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-addon");
        state.addons[key] = !state.addons[key];
        btn.setAttribute("aria-pressed", state.addons[key] ? "true" : "false");
        compute();
      });
    });

    if (loadBtn) {
      loadBtn.addEventListener("click", function () {
        var result = compute();
        var banner = document.getElementById("km-carried-banner");
        var notes = document.getElementById("km-booking-notes");
        if (banner) {
          banner.textContent = "Work-Order Estimate Loaded: " + result.summary;
          banner.hidden = false;
        }
        if (notes) {
          notes.value = result.summary;
        }
        var target = document.getElementById("booking");
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    }

    compute();
  }

  function initBooking() {
    var selectedSlot = "09:00 AM Morning Bay";
    var slotBtns = document.querySelectorAll("[data-dropoff-slot]");
    slotBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedSlot = btn.getAttribute("data-dropoff-slot");
        slotBtns.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
      });
    });

    document.querySelectorAll("[data-pick-tech]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var tech = btn.getAttribute("data-pick-tech");
        var sel = document.getElementById("km-tech-select");
        if (sel) sel.value = tech;
        var target = document.getElementById("booking");
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    });

    var form = document.getElementById("km-booking-form");
    var status = document.getElementById("km-booking-status");
    if (!form || !status) return;

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (document.getElementById("km-owner-name").value || "").trim();
      var email = (document.getElementById("km-owner-email").value || "").trim();
      var vehicle = (document.getElementById("km-vehicle-model").value || "").trim();
      var date = (document.getElementById("km-booking-date").value || "").trim();
      var tech = (document.getElementById("km-tech-select").value || "Any Master Technician").trim();

      if (!name || !email || !vehicle || !date) {
        status.hidden = false;
        status.textContent = "Please complete your name, email, vehicle year/make/model, and preferred drop-off date.";
        return;
      }

      var code = "KM-" + String(1000 + ((name.length * 293 + vehicle.length * 137) % 8999));
      status.hidden = false;
      status.textContent =
        "Bay Ticket " +
        code +
        " reserved for " +
        name +
        " (" +
        vehicle +
        ") on " +
        date +
        " — " +
        selectedSlot +
        " with " +
        tech +
        ". Digital intake confirmation ready for " +
        email +
        ".";
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    initMobileMenu();
    initLedgerFilter();
    initEstimator();
    initBooking();
  });
})();
