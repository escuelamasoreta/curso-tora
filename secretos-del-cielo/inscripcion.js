/* Formulario del segundo nivel: valida y envía a Google Sheets (Apps Script) */
(function () {
  "use strict";

  /* Pega aquí la URL de la aplicación web de Apps Script (termina en /exec) */
  const ENDPOINT = "https://script.google.com/macros/s/AKfycbxKwRN5PkOLjHG6iSF0FsYCJZ924aGIadgZM4y5b7_IoyPv0GsDvMyOJti2TSpA2lk/exec";

  const form = document.getElementById("inscripcion");
  const button = form.querySelector("button[type=submit]");
  const status = form.querySelector("[data-status]");
  const buttonText = button.textContent;

  const rules = {
    nombre: (el) => el.value.trim().length >= 3 ? "" : "Escribe tu nombre completo.",
    whatsapp: (el) => {
      const v = el.value.trim();
      const digits = v.replace(/\D/g, "");
      return /^\+[\d\s().-]+$/.test(v) && digits.length >= 8 && digits.length <= 15
        ? "" : "Empieza con + y el código de tu país. Ejemplo: +57 300 123 4567.";
    },
    correo: (el) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim()) ? "" : "Revisa tu correo. Ejemplo: nombre@gmail.com.",
    pais: (el) => el.value.trim().length >= 3 ? "" : "Escribe tu país.",
    compromiso: (el) => el.checked ? "" : "Marca esta casilla para entrar al segundo nivel.",
    datos: (el) => el.checked ? "" : "Marca esta casilla para poder contactarte.",
  };

  const check = (name) => {
    const el = form.elements[name];
    const message = rules[name](el);
    el.setAttribute("aria-invalid", String(Boolean(message)));
    document.getElementById(name + "-error").textContent = message;
    return !message;
  };

  Object.keys(rules).forEach((name) => {
    const el = form.elements[name];
    const revisit = () => { if (el.getAttribute("aria-invalid") === "true") check(name); };
    el.addEventListener("input", revisit);
    el.addEventListener("change", revisit);
  });

  const showDone = () => {
    document.querySelector('[data-step="form"]').hidden = true;
    document.querySelector('[data-step="done"]').hidden = false;
    window.scrollTo(0, 0);
    document.querySelector("[data-done-title]").focus({ preventScroll: true });
  };

  let sending = false;

  /* Apps Script a veces no contesta. Se reintenta; el receptor no duplica inscripciones. */
  const ATTEMPTS = 5;
  const WAIT_MS = 8000;

  const send = async (body) => {
    for (let attempt = 1; ; attempt += 1) {
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), WAIT_MS);
      try {
        /* URLSearchParams evita la consulta previa (CORS) que Apps Script no admite */
        const response = await fetch(ENDPOINT, { method: "POST", body, signal: abort.signal });
        const result = await response.json();
        if (result.ok) return;
        if (result.error === "datos" || attempt === ATTEMPTS) throw new Error(result.error);
      } catch (err) {
        if (err.message === "datos" || attempt === ATTEMPTS) throw err;
      } finally {
        clearTimeout(timer);
      }
      button.textContent = "Seguimos enviando…";
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    status.textContent = "";

    const bad = Object.keys(rules).filter((name) => !check(name));
    if (bad.length) { form.elements[bad[0]].focus(); return; }

    if (!ENDPOINT) { status.textContent = "El formulario todavía no está conectado. Avisa en el grupo de WhatsApp."; return; }

    sending = true;
    button.disabled = true;
    button.textContent = "Enviando…";

    try {
      await send(new URLSearchParams(new FormData(form)));
      showDone();
    } catch (err) {
      status.textContent = "No pudimos enviar tu inscripción. Revisa tu internet y toca el botón otra vez.";
    } finally {
      sending = false;
      button.disabled = false;
      button.textContent = buttonText;
    }
  });
})();
