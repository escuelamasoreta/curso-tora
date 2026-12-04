/* Repaso: pide las clases a Google. El receptor decide si el repaso sigue abierto. */
(function () {
  "use strict";

  const ENDPOINT = "https://script.google.com/macros/s/AKfycbxKwRN5PkOLjHG6iSF0FsYCJZ924aGIadgZM4y5b7_IoyPv0GsDvMyOJti2TSpA2lk/exec";
  const ATTEMPTS = 5;
  const WAIT_MS = 8000;

  const $ = (s) => document.querySelector(s);
  const deadline = $("[data-deadline]");
  const retry = $("[data-retry]");
  const player = $("[data-player]");
  const list = $("[data-lessons]");

  const ask = async () => {
    for (let attempt = 1; ; attempt += 1) {
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), WAIT_MS);
      try {
        const result = await (await fetch(ENDPOINT, { signal: abort.signal, cache: "no-store" })).json();
        if (!result.ok) throw new Error(result.error);
        return result;
      } catch (err) {
        if (attempt === ATTEMPTS) throw err;
      } finally {
        clearTimeout(timer);
      }
    }
  };

  const show = (lesson, button, number) => {
    list.querySelectorAll(".lesson").forEach((b) => b.removeAttribute("aria-current"));
    button.setAttribute("aria-current", "true");
    player.src = `https://player.vimeo.com/video/${encodeURIComponent(lesson.id)}?h=${encodeURIComponent(lesson.h)}`;
    player.title = lesson.titulo;
    $("[data-player-title]").textContent = `Clase ${number}. ${lesson.titulo}`;
  };

  const close = () => {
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
    const timer = setInterval(() => { if (Date.now() >= end.getTime()) { clearInterval(timer); close(); } }, 30000);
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
