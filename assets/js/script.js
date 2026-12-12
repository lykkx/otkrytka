/* ============================================================
   Свадебное приглашение — Александр & Карина
   ============================================================ */
(function () {
  "use strict";

  document.documentElement.classList.add("sv-js");

  // Дата торжества. Хотите другую — поменяйте здесь и в тексте index.html.
  var WEDDING_DATE = new Date("2027-07-09T15:00:00+03:00");

  // Приёмник ответов анкеты: URL веб-приложения Google Apps Script (…/exec).
  // Вставьте свой после развёртывания — см. README-RSVP.md.
  // Пока пусто, форма честно говорит «отправка не настроена» и ничего не теряет.
  var RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbwDx4D5a7SK18eC68R46gPeczXv-nD0aH_Haa313NR0s68Qv2eUBs66VUjjU1bMs4F_/exec";

  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Заставка: конверт → видео → открытка ---------- */
  function initIntro() {
    var intro = document.getElementById("intro");
    if (!intro) return;

    var video = document.getElementById("intro-video");
    var openBtn = document.getElementById("intro-open");
    var envelope = document.getElementById("intro-envelope");
    var inner = intro.querySelector(".intro__inner");
    var sparkles = intro.querySelector(".intro__sparkles");
    var opened = false;
    var playing = false;
    var watchdog = 0;

    makeSparkles(sparkles, 26);

    // Открытка: скрываем заставку и запускаем появление блоков
    function open() {
      if (opened) return;
      opened = true;
      window.clearTimeout(watchdog);
      intro.classList.add("is-closing");
      document.body.classList.remove("is-intro");
      document.documentElement.setAttribute("data-sv-opened", "");
      intro.setAttribute("aria-hidden", "true");
      stopVideo();
      window.setTimeout(function () {
        intro.hidden = true;
      }, 950);
      startReveal();
      window.scrollTo(0, 0);
    }

    function stopVideo() {
      if (!video) return;
      try {
        video.pause();
      } catch (e) { }
      video.removeAttribute("src");
      try {
        video.load();
      } catch (e) { }
    }

    // Запуск видео раскрытия конверта
    function play() {
      if (playing) return;
      playing = true;

      if (envelope) envelope.classList.add("is-opened");

      if (!video || reduceMotion) {
        window.setTimeout(open, reduceMotion ? 80 : 420);
        return;
      }

      intro.classList.add("is-playing");

      function markReady() {
        video.classList.add("is-ready");
      }

      video.addEventListener("canplay", markReady);
      video.addEventListener("playing", markReady);
      video.addEventListener("ended", function () {
        if (inner) inner.classList.add("is-shown");
        window.setTimeout(open, 380);
      });

      // Жёсткая страховка: открытка откроется в любом случае,
      // даже если видео не проиграется или браузер не пришлёт «ended».
      var dur = isFinite(video.duration) && video.duration > 0 ? video.duration : 6.2;
      watchdog = window.setTimeout(function () {
        if (!opened) {
          if (inner) inner.classList.add("is-shown");
          open();
        }
      }, dur * 1000 + 1800);

      var pr = video.play();
      if (pr && typeof pr.catch === "function") {
        pr.catch(function () {
          // Автоплей заблокирован — показываем кнопку поверх кадра
          video.classList.remove("is-ready");
          if (inner) inner.classList.add("is-shown");
        });
      }
    }

    document.addEventListener("click", function (e) {
      if (opened) return;
      if (playing) return;
      if (e.target && e.target.closest && e.target.closest("#intro-open")) return;
      play();
    });

    // Подсказка ведёт себя как кнопка: клик, Enter, пробел, Escape
    if (envelope) {
      envelope.addEventListener("click", function (e) {
        e.preventDefault();
        play();
      });
    }

    document.addEventListener("keydown", function (e) {
      if (opened || playing) return;
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        e.preventDefault();
        play();
      }
    });

    // Резерв: кнопка «Открыть приглашение» поверх доигранного видео
    if (openBtn) {
      openBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        open();
      });
    }

    // Для гостей со сниженной анимацией — сразу открытка после клика
    if (reduceMotion && envelope) {
      envelope.addEventListener("click", function () {
        window.setTimeout(open, 120);
      });
    }
  }

  /* Звёздная пыль: создаём точки со случайными позициями */
  function makeSparkles(box, count) {
    if (!box) return;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < count; i++) {
      var sp = document.createElement("span");
      var size = 2 + Math.random() * 5;
      sp.style.left = (2 + Math.random() * 96).toFixed(2) + "%";
      sp.style.top = (5 + Math.random() * 90).toFixed(2) + "%";
      sp.style.setProperty("--sz", size.toFixed(1) + "px");
      sp.style.setProperty("--dur", (6 + Math.random() * 7).toFixed(1) + "s");
      sp.style.setProperty("--delay", (Math.random() * 8).toFixed(1) + "s");
      sp.style.setProperty("--dx", (Math.random() * 30 - 15).toFixed(0) + "px");
      frag.appendChild(sp);
    }
    box.appendChild(frag);
  }

  /* ---------- 2. Обратный отсчёт ----------
     Считаем КАЛЕНДАРНЫЕ дни: от местной полуночи сегодняшнего дня
     до 9 июля 2027. Date.UTC на обеих сторонах убирает влияние
     часового пояса и перехода на летнее время, поэтому «завтра»
     всегда ровно на 1 меньше, а не «на 0.9 суток». */
  function initCountdown() {
    var el = document.querySelector("[data-countdown]");
    if (!el) return;

    function plural(n, one, few, many) {
      var m10 = n % 10;
      var m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return one;
      if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
      return many;
    }

    function calendarDays() {
      var t = new Date();
      var a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
      var b = Date.UTC(2027, 6, 9); // 9 июля 2027, месяц с нуля
      return Math.round((b - a) / 86400000);
    }

    function tick() {
      var days = calendarDays();

      if (days < 0) {
        // Даты уже прошли — счётчик не врёт, а аккуратно убирается.
        el.hidden = true;
        if (el.parentElement) el.parentElement.hidden = true;
        return;
      }
      if (el.hidden) el.hidden = false;
      if (el.parentElement) el.parentElement.hidden = false;

      el.textContent =
        days === 0
          ? "сегодня"
          : "до свадьбы " + days + " " + plural(days, "день", "дня", "дней");
    }

    tick();

    // День сменяется в полночь — пересчитываем при возврате к вкладке
    // вместо setInterval, чтобы не крутить таймер вхолостую.
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) tick();
    });
    window.addEventListener("focus", tick);
    window.addEventListener("pageshow", tick);
  }

  /* ---------- 3. Догрузка фото ----------
     Фотографии грузятся нативно (loading="lazy" в разметке), поэтому работают
     и без JS. Здесь только подстраховка: если браузер не раскрыл размеры
     заранее, картинка всё равно получит src и появится. */
  function initLazyImages() {
    Array.prototype.forEach.call(document.querySelectorAll("img[data-src]"), function (img) {
      var src = img.getAttribute("data-src");
      if (!src) return;
      img.src = src;
      img.removeAttribute("data-src");
    });
  }

  /* ---------- 4. Появление блоков ---------- */
  var revealStarted = false;
  function startReveal() {
    if (revealStarted) return;
    revealStarted = true;

    var items = document.querySelectorAll(".reveal");
    Array.prototype.forEach.call(items, function (el) {
      el.classList.add("is-pending");
    });

    if (!("IntersectionObserver" in window) || reduceMotion) {
      Array.prototype.forEach.call(items, function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        var delay = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var siblings = el.parentElement
            ? Array.prototype.indexOf.call(el.parentElement.children, el)
            : 0;
          el.style.transitionDelay = Math.min(siblings, 5) * 70 + "ms";
          el.classList.add("is-visible");
          io.unobserve(el);
          delay += 70;
        });
        void delay;
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    Array.prototype.forEach.call(items, function (el) {
      io.observe(el);
    });

    // Страховка: если браузер не прислал ни одного события (старый движок,
    // печать страницы, «ленивый» observer) — контент всё равно покажется.
    window.setTimeout(function () {
      Array.prototype.forEach.call(document.querySelectorAll(".reveal:not(.is-visible)"), function (el) {
        el.classList.add("is-visible");
      });
    }, 3000);
  }

  // Если заставку отключили/скрыли — всё равно показываем контент
  window.setTimeout(function () {
    if (!document.getElementById("intro")) startReveal();
  }, 300);

  /* ---------- 5. Галерея дресс-кода ---------- */
  function initGallery() {
    var gallery = document.querySelector("[data-gallery]");
    if (!gallery) return;
    var track = gallery.querySelector("[data-gallery-track]");
    var dotsBox = gallery.querySelector("[data-gallery-dots]");
    if (!track || !dotsBox) return;

    var slides = Array.prototype.slice.call(track.querySelectorAll(".gallery__slide"));
    if (slides.length < 2) {
      dotsBox.hidden = true;
      gallery.classList.add("is-swiped");
      return;
    }

    var dots = slides.map(function (_, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "gallery__dot";
      dot.setAttribute("aria-label", "Фото " + (i + 1));
      dot.addEventListener("click", function () {
        track.scrollTo({ left: track.clientWidth * i, behavior: "smooth" });
      });
      dotsBox.appendChild(dot);
      return dot;
    });

    function slideWidth() {
      // Ширина слайда = ширина трека: отступы совпадают с остальными фото.
      return Math.max(track.clientWidth, 1);
    }

    function syncDots() {
      var index = Math.round(track.scrollLeft / slideWidth());
      dots.forEach(function (dot, i) {
        dot.setAttribute("aria-current", String(i === index));
      });
      if (track.scrollLeft > 8) gallery.classList.add("is-swiped");
    }

    track.addEventListener("scroll", syncDots, { passive: true });
    syncDots();

    // Перетаскивание мышью для десктопа
    var dragging = false;
    var startX = 0;
    var startScroll = 0;
    var moved = 0;

    track.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      dragging = true;
      moved = 0;
      startX = e.clientX;
      startScroll = track.scrollLeft;
      track.setPointerCapture(e.pointerId);
    });

    track.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      track.scrollLeft = startScroll - dx;
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      if (e && e.pointerId !== undefined && track.hasPointerCapture(e.pointerId)) {
        track.releasePointerCapture(e.pointerId);
      }
      var page = Math.round(track.scrollLeft / slideWidth());
      track.scrollTo({ left: page * slideWidth(), behavior: "smooth" });
    }

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("pointerleave", endDrag);

    track.addEventListener(
      "click",
      function (e) {
        if (moved > 6) e.preventDefault();
      },
      true
    );
  }

  /* ---------- 6. Анкета гостя ---------- */
  function initRsvp() {
    var form = document.getElementById("rsvp-form");
    var success = document.querySelector("[data-rsvp-success]");
    if (!form) return;

    var nameInput = document.getElementById("rsvp-name");
    var noteInput = document.getElementById("rsvp-note");
    var submit = form.querySelector("[data-rsvp-submit]");
    var errorBox = document.querySelector("[data-rsvp-error]");

    // Сообщение об ошибке живёт в самой форме: без alert и без «прыжков» страницы.
    function showError(text) {
      if (!errorBox) return;
      errorBox.textContent = text;
      errorBox.hidden = false;
    }

    function clearError() {
      if (!errorBox) return;
      errorBox.textContent = "";
      errorBox.hidden = true;
    }

    if (nameInput) {
      nameInput.addEventListener("input", function () {
        nameInput.classList.remove("is-invalid");
        clearError();
      });
    }
    if (form.querySelector(".attendance")) {
      form.querySelector(".attendance").addEventListener("change", clearError);
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearError();

      var name = (nameInput.value || "").trim();
      var attendance = form.querySelector('input[name="attendance"]:checked');

      if (!name) {
        nameInput.setCustomValidity("Пожалуйста, укажите имя");
        nameInput.reportValidity();
        nameInput.classList.add("is-invalid");
        nameInput.focus();
        nameInput.setCustomValidity("");
        showError("Пожалуйста, укажите имя — так нам будет проще вас встретить.");
        return;
      }

      if (!attendance) {
        showError("Пожалуйста, выберите, сможете ли вы прийти.");
        var firstRadio = form.querySelector('input[name="attendance"]');
        if (firstRadio) firstRadio.focus();
        return;
      }

      var answer = {
        name: name,
        attendance: attendance.value,
        note: (noteInput.value || "").trim(),
        tz: (function () {
          try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
          } catch (err) {
            return "";
          }
        })(),
      };

      // Локальная копия — только как след отправленного (как было раньше).
      // Если отправка не удалась, форму не прячем: гость повторит или напишет
      // в Telegram, и ничего не потеряется молча.
      function saveLocal() {
        try {
          var key = "wedding-rsvp";
          var all = JSON.parse(window.localStorage.getItem(key) || "[]");
          all.push({
            name: answer.name,
            attendance: answer.attendance,
            note: answer.note,
            at: new Date().toISOString(),
          });
          window.localStorage.setItem(key, JSON.stringify(all));
        } catch (err) {
          /* приватный режим — обойдёмся без копии */
        }
      }

      function showSuccess() {
        form.hidden = true;
        saveLocal();
        if (success) {
          success.hidden = false;
          if (attendance.value === "yes") {
            success.textContent = "Спасибо, " + name + "! Ждём встречи с вами.";
          } else {
            success.textContent =
              "Спасибо, что ответили, " + name + ". Нам будет вас не хватать!";
          }
          success.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        }
        if (submit) submit.blur();
      }

      // Приёмник не настроен — ведём себя честно и не делаем вид, что ушло.
      if (!RSVP_ENDPOINT) {
        showError("Отправка пока не настроена. Пожалуйста, сообщите нам о приходе лично.");
        return;
      }

      var btnLabel = submit ? submit.textContent : "";
      if (submit) {
        submit.disabled = true;
        submit.textContent = "отправляем…";
      }

      fetch(RSVP_ENDPOINT, {
        method: "POST",
        // text/plain избавляет от preflight: Apps Script его не обрабатывает.
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(answer),
      })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (out) {
          if (!out || out.ok !== true) throw new Error((out && out.error) || "rejected");
          showSuccess();
        })
        .catch(function () {
          // Форму оставляем открытой, введённое не теряем: можно повторить.
          if (submit) {
            submit.disabled = false;
            submit.textContent = btnLabel;
          }
          showError(
            "Не удалось отправить ответ — похоже, пропал интернет. " +
            "Попробуйте ещё раз или напишите нам в Telegram."
          );
        });
    });
  }

  /* ---------- 7. Плавная навигация ---------- */
  function initAnchors() {
    document.addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!link) return;
      var id = link.getAttribute("href").slice(1);
      var target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
  }

  /* ---------- Запуск ---------- */
  function boot() {
    var previewMode = /(?:\?|&)preview\b/.test(window.location.search);
    if (previewMode) {
      var introEl = document.getElementById("intro");
      if (introEl) introEl.remove();
      document.body.classList.remove("is-intro");
      startReveal();
    }
    if (!previewMode) initIntro();
    initCountdown();
    initLazyImages();
    initGallery();
    initRsvp();
    initAnchors();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
