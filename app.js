(function () {
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, root) { return (root || document).querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  // se il browser blocca l'avvio (es. risparmio energetico su iPhone) restano i comandi per farlo partire
  function play(v) { var p = v.play(); if (p) p.catch(function (e) { if (e.name === "NotAllowedError") v.controls = true; }); }

  /* iscrizione: gli stessi campi in cima e in fondo alla pagina */
  var endpoint = window.SIGNUP_ENDPOINT || "";
  // i form nascono disabilitati nell'HTML: senza JS o endpoint non si invia nulla
  if (endpoint) all(".signup").forEach(function (form) {
    var email = form.elements.email, consent = form.elements.consent, button = $("button", form), status = $(".status", form);
    function say(state, text) { status.dataset.state = state; status.textContent = text; }
    function invalid(field, text) { field.setAttribute("aria-invalid", "true"); say("error", text); field.focus(); }
    email.disabled = consent.disabled = button.disabled = false;
    say("", "");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      email.removeAttribute("aria-invalid");
      consent.removeAttribute("aria-invalid");
      email.value = email.value.trim();
      if (!email.value || !email.checkValidity()) return invalid(email, "Enter a valid email address.");
      if (!consent.checked) return invalid(consent, "Tick the box so we are allowed to email you.");

      button.disabled = true;
      say("sending", "Sending...");
      var abort = new AbortController();
      var timer = setTimeout(function () { abort.abort(); }, 15000);

      // text/plain: richiesta "semplice", niente preflight CORS su Apps Script
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          email: email.value,
          consent: true,
          website: form.elements.website.value,
          src: new URLSearchParams(location.search).get("src") || ""
        }),
        signal: abort.signal
      }).then(function (res) {
        if (!res.ok) throw { server: true };
        return res.json().catch(function () { throw { server: true }; });
      }).then(function (data) {
        if (data && data.status === "invalid") return invalid(email, "Enter a valid email address.");
        if (data && data.status === "consent") return invalid(consent, "Tick the box so we are allowed to email you.");
        if (!data || data.ok !== true) throw { server: true };
        form.reset();
        say("success", "You're on the list. One email, the day the Steam page opens.");
      }).catch(function (err) {
        say("error", err && err.server
          ? "Something went wrong on our side. You're not signed up yet. Try again later."
          : "That didn't go through. Check your connection and try again.");
      }).then(function () {
        clearTimeout(timer);
        button.disabled = false;
      });
    });
  });

  /* lampada: come nel gioco, la luce rossa si surriscalda dopo 20 secondi */
  var hero = $(".hero"), lamp = $("#lamp"), text = $("#lamp-text"), red = $(".stage .red"), tick;
  function setLamp(on, message) {
    clearInterval(tick);
    hero.dataset.lamp = on ? "red" : "white";
    lamp.setAttribute("aria-pressed", on);
    text.textContent = message;
    lamp.textContent = on ? "20 s left" : "Go red";
    if (!on) return red.pause();
    play(red);
    var end = Date.now() + 20000;
    tick = setInterval(function () {
      var left = Math.ceil((end - Date.now()) / 1000);
      if (left <= 0) setLamp(false, "Lamp overheated. It sees you.");
      else lamp.textContent = left + " s left";
    }, 250);
  }
  lamp.addEventListener("click", function () {
    var on = hero.dataset.lamp !== "red";
    setLamp(on, on ? "Red light. It can't see you." : "White light. It sees you.");
  });
  addEventListener("load", function () { red.preload = "auto"; });
  /* animazioni ridotte: le riprese a camera fissa partono comunque, quella in cima insegue il pesce e aspetta il play */
  if (still) {
    $(".stage .white").pause();
    all("[data-clip], .stage .white").forEach(function (v) { v.controls = true; });
  }

  var voice = $("#helm-audio");
  $("#helm").addEventListener("click", function () { voice.currentTime = 0; voice.play(); });

  if (!("IntersectionObserver" in window)) return;

  var clips = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) play(e.target); else e.target.pause(); });
  }, { rootMargin: "200px" });
  all(still ? "[data-clip]" : "[data-clip], .stage .white").forEach(function (v) { clips.observe(v); });

  /* il bottone fisso compare solo quando nessun form è a schermo */
  var sticky = $(".sticky"), seen = new Set();
  var forms = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
    sticky.hidden = seen.size > 0;
  });
  all(".hero, .last").forEach(function (s) { forms.observe(s); });

  var rise = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rise.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  all("section:not(.hero)").forEach(function (s) {
    Array.prototype.forEach.call(s.querySelectorAll("h2, h3, p:not(.status), blockquote, .btn, .helm button, .tall, .cell, .pens img, .film, .last form"), function (el, i) {
      el.classList.add("rise");
      el.style.setProperty("--d", Math.min(i, 4) * 0.07 + "s");
      rise.observe(el);
    });
  });
})();
