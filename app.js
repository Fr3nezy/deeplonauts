(function () {
  var form = document.getElementById("signup");
  var email = document.getElementById("email");
  var consent = document.getElementById("consent");
  var trap = document.getElementById("website");
  var button = form.querySelector("button");
  var status = document.getElementById("status");
  var endpoint = window.SIGNUP_ENDPOINT || "";

  function say(state, text) {
    status.dataset.state = state;
    status.textContent = text;
  }
  function invalid(field, text) {
    field.setAttribute("aria-invalid", "true");
    say("error", text);
    field.focus();
  }

  // il form nasce disabilitato nell'HTML: senza JS o endpoint non si invia nulla
  if (!endpoint) {
    say("closed", "Signups open soon.");
    return;
  }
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
        website: trap.value,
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
      say("success", "Done. You're on the list for one email when the Steam page opens.");
    }).catch(function (err) {
      say("error", err && err.server
        ? "Something went wrong on our side. You're not signed up yet. Try again later."
        : "That didn't go through. Check your connection and try again.");
    }).then(function () {
      clearTimeout(timer);
      button.disabled = false;
    });
  });
})();
