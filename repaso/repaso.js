/* Repaso: pide las clases a Google. El receptor decide si el repaso sigue abierto. */
(function () {
  "use strict";

  const ENDPOINT = "https://script.google.com/macros/s/AKfycbxKwRN5PkOLjHG6iSF0FsYCJZ924aGIadgZM4y5b7_IoyPv0GsDvMyOJti2TSpA2lk/exec";
  const ATTEMPTS = 6;
  const WAIT_MS = 15000;
  const HEDGE_MS = 3000;

  const $ = (s) => document.querySelector(s);
  const deadline = $("[data-deadline]");
  const retry = $("[data-retry]");
  const player = $("[data-player]");
  const list = $("[data-lessons]");

  const request = async () => {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), WAIT_MS);
    try {
      const result = await (await fetch(ENDPOINT, { signal: abort.signal, cache: "no-store" })).json();
      if (!result.ok) throw new Error(result.error);
      return result;
    } finally {
      clearTimeout(timer);
    }
  };

  /* Apps Script a veces no contesta. Cada pocos segundos sale otra consulta y gana la primera que responde.
     Solo lee datos, por eso es seguro repetirla. */
  const ask = () => new Promise((resolve, reject) => {
    let sent = 0;
    let failed = 0;
    let finished = false;
    let next;
    const launch = () => {
      clearTimeout(next);
      if (finished || sent === ATTEMPTS) return;
      sent += 1;
      next = setTimeout(launch, HEDGE_MS);
      request().then((result) => {
        finished = true;
        clearTimeout(next);
        resolve(result);
      }, (err) => {
        failed += 1;
        if (failed === ATTEMPTS) reject(err);
        else launch();
      });
    };
    launch();
  });

  const show = (lesson, button, number) => {
    list.querySelectorAll(".lesson").forEach((b) => b.removeAttribute("aria-current"));
    button.setAttribute("aria-current", "true");
    player.src = `https://player.vimeo.com/video/${encodeURIComponent(lesson.id)}?h=${encodeURIComponent(lesson.h)}&title=0&byline=0&portrait=0&share=0&like=0&watchlater=0&vimeo_logo=0&pip=0`;
    player.title = lesson.titulo;
    $("[data-player-title]").textContent = `Clase ${number}. ${lesson.titulo}`;
  };

  const countdown = $("[data-countdown]");
  let ticker;
  const two = (n) => String(n).padStart(2, "0");

  /* Cuenta regresiva hasta la hora de cierre que manda Google */
  const count = (end) => {
    const left = Math.floor((end - Date.now()) / 1000);
    if (left <= 0) return close();
    const days = Math.floor(left / 86400);
    $("[data-days]").textContent = String(days);
    $("[data-days-label]").textContent = days === 1 ? "día" : "días";
    $("[data-hours]").textContent = two(Math.floor(left / 3600) % 24);
    $("[data-minutes]").textContent = two(Math.floor(left / 60) % 60);
    $("[data-seconds]").textContent = two(left % 60);
    countdown.hidden = false;
  };

  const close = () => {
    clearInterval(ticker);
    countdown.hidden = true;
    player.removeAttribute("src");
    list.textContent = "";
    $("[data-open]").hidden = true;
    deadline.textContent = "El repaso ya se cerró. Puedes inscribirte en el segundo nivel.";
  };

  const render = (data) => {
    $("[data-next]").hidden = false;
    if (!data.abierto) return close();

    const end = new Date(data.hasta);
    const when = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" }).format(end);
    deadline.textContent = `Disponible hasta el ${when} (hora de Colombia).`;

    list.textContent = "";
    data.clases.forEach((lesson, i) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const number = document.createElement("b");
      const title = document.createElement("span");
      button.type = "button";
      button.className = "lesson";
      number.textContent = String(i + 1);
      title.textContent = lesson.titulo;
      button.append(number, title);
      button.addEventListener("click", () => show(lesson, button, i + 1));
      item.append(button);
      list.append(item);
    });
    $("[data-open]").hidden = false;
    show(data.clases[0], list.querySelector(".lesson"), 1);

    /* Si la hora llega con la página abierta, se cierra */
    clearInterval(ticker);
    ticker = setInterval(() => count(end.getTime()), 1000);
    count(end.getTime());
  };

  const load = async () => {
    retry.hidden = true;
    deadline.textContent = "Cargando las clases…";
    try {
      render(await ask());
    } catch (err) {
      deadline.textContent = "No pudimos cargar las clases. Revisa tu internet.";
      retry.hidden = false;
    }
  };

  retry.addEventListener("click", load);
  load();
})();
