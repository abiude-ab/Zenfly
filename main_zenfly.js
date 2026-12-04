
(function () {
  "use strict";

  var $ = function (selector, scope) { return (scope || document).querySelector(selector); };
  var $$ = function (selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); };

  /* 1. Menu ------------------------------------------------- */
  var burger = $(".burger");
  var menu = $("#menu-principal");

  function closeMenu() {
    if (!menu || !burger) return;
    menu.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Abrir menu");
  }

  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });

    $$("a", menu).forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  /* 2. Slider do hero --------------------------------------- */
  var slider = $("#hero-slider");
  if (slider) {
    var slides = $$(".hero-slide", slider);
    var dots = $$(".slider-dot");
    var current = $("#slide-current");
    var prev = $("#slide-prev");
    var next = $("#slide-next");
    var toggle = $("#slide-toggle");
    var index = Math.max(0, slides.findIndex(function (slide) { return slide.classList.contains("is-active"); }));
    var timer = null;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var paused = reduceMotion;
    var DELAY = 8000;

    function showSlide(target, byUser) {
      if (!slides.length) return;
      index = (target + slides.length) % slides.length;

      slides.forEach(function (slide, i) {
        var active = i === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        if ("inert" in slide) slide.inert = !active;
      });

      dots.forEach(function (dot, i) {
        dot.setAttribute("aria-current", i === index ? "true" : "false");
      });

      if (current) current.textContent = String(index + 1).padStart(2, "0");
      if (byUser) restart();
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function start() {
      if (paused || document.hidden) return;
      stop();
      timer = window.setInterval(function () { showSlide(index + 1); }, DELAY);
    }

    function restart() {
      stop();
      start();
    }

    function setPaused(value) {
      paused = value;
      if (toggle) {
        toggle.setAttribute("aria-pressed", String(paused));
        toggle.setAttribute("aria-label", paused ? "Reproduzir destaques" : "Pausar destaques");
      }
      if (paused) stop();
      else start();
    }

    if (toggle) {
      toggle.addEventListener("click", function () { setPaused(!paused); });
    }

    if (prev) prev.addEventListener("click", function () { showSlide(index - 1, true); });
    if (next) next.addEventListener("click", function () { showSlide(index + 1, true); });

    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () { showSlide(i, true); });
    });

    slider.addEventListener("mouseenter", stop);
    slider.addEventListener("mouseleave", start);
    slider.addEventListener("focusin", stop);
    slider.addEventListener("focusout", function (event) {
      if (!slider.contains(event.relatedTarget)) start();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else start();
    });

    showSlide(index);
    setPaused(reduceMotion);
  }

  /* 3. Filtros dos trabalhos -------------------------------- */
  var tabs = $$(".tab");
  var cards = $$(".work-card");

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var filter = tab.getAttribute("data-filter");

      tabs.forEach(function (item) {
        item.setAttribute("aria-pressed", String(item === tab));
      });

      cards.forEach(function (card) {
        var show = filter === "all" || card.getAttribute("data-cat") === filter;
        card.hidden = !show;
        if (show) card.classList.add("is-visible");
      });
    });
  });

  /* 4. Pré-selecionar serviço e enviar por WhatsApp ---------- */
  var form = $("#contact-form");
  var serviceSelect = $("#service");

  $$("[data-service]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (!serviceSelect) return;
      serviceSelect.value = link.getAttribute("data-service");
    });
  });

  function track(name, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params || {});
    }
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest("a");
    if (link && (link.href || "").indexOf("wa.me") > -1) {
      track("clique_whatsapp");
    }
  });

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var name = $("#name").value.trim();
      var service = serviceSelect.value;
      var details = $("#details").value.trim();

      if (!name || !service) {
        form.reportValidity();
        return;
      }

      var message = [
        "Olá Zenfly! Gostaria de pedir um orçamento.",
        "",
        "Nome: " + name,
        "Serviço: " + service,
        details ? "Detalhes: " + details : ""
      ].filter(Boolean).join("\n");

      track("orcamento_enviado", { servico: service });
      window.open("https://wa.me/244948016911?text=" + encodeURIComponent(message), "_blank", "noopener,noreferrer");
    });
  }

  /* 5. Ano e revelação ao scroll ----------------------------- */
  var year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* 6. Zoom progressivo ao scroll ---------------------------- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduceMotion) {
    var zoomTargets = $$(".hero-copy, .hero-visual, .section > .container, .trust > .container, .site-footer > .container");

    document.documentElement.classList.add("motion-zoom");

    var easeZoom = function (value) { return value * value * (3 - 2 * value); };

    var updateZoom = function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var maxScroll = document.documentElement.scrollHeight - vh;
      var atBottom = maxScroll <= 0 || window.scrollY >= maxScroll - 4;
      var start = vh;
      var end = vh * 0.32;
      var items = [];
      var i;

      for (i = 0; i < zoomTargets.length; i += 1) {
        items.push({ element: zoomTargets[i], rect: zoomTargets[i].getBoundingClientRect() });
      }

      for (i = 0; i < items.length; i += 1) {
        var element = items[i].element;
        var rect = items[i].rect;
        if (!rect.height) continue;

        var raw;
        if (atBottom && rect.top < vh && rect.bottom > 0) raw = 1;
        else if (rect.top <= end) raw = 1;
        else raw = (start - rect.top) / (start - end);

        if (raw < 0) raw = 0;
        if (raw > 1) raw = 1;

        var progress = easeZoom(raw);

        element.style.transform = "translate3d(0," + (42 * (1 - progress)).toFixed(2) + "px,0) scale(" + (0.9 + 0.1 * progress).toFixed(4) + ")";
        element.style.opacity = (0.35 + 0.65 * progress).toFixed(3);
      }
    };

    updateZoom();
    window.addEventListener("scroll", updateZoom, { passive: true });
    window.addEventListener("resize", updateZoom);
    window.addEventListener("load", updateZoom);
    window.addEventListener("hashchange", updateZoom);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateZoom);
  }
})();
