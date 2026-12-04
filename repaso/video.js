/* Reproductor propio: Vimeo va sin controles y debajo de una capa nuestra.
   Así no aparece el menú de Vimeo con clic derecho ni al dejar el dedo puesto. */
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const section = $(".player");
  const box = $("[data-box]");
  const frame = $("[data-frame]");
  const shield = $("[data-shield]");
  const controls = $("[data-controls]");
  const toggle = $("[data-play]");
  const seek = $("[data-seek]");
  const now = $("[data-now]");
  const total = $("[data-total]");
  const mute = $("[data-mute]");
  const speed = $("[data-speed]");
  const captions = $("[data-captions]");
  const full = $("[data-full]");
  const rescue = $("[data-rescue]");
  const SPEEDS = [1, 1.25, 1.5, 2];

  let player = null;
  let state = {};
  let waiting;
  let useVimeo = false;
  let lastLesson;

  const clock = (seconds) => {
    const s = Math.max(0, Math.floor(seconds || 0));
    const h = Math.floor(s / 3600);
    const mm = String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, "0");
    return `${h ? `${h}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`;
  };

  const paint = () => {
    box.classList.toggle("is-playing", state.playing);
    toggle.setAttribute("aria-label", state.playing ? "Pausar" : "Reproducir");
    shield.setAttribute("aria-label", state.playing ? "Pausar el video" : "Reproducir el video");
    box.classList.toggle("is-muted", state.muted);
    mute.setAttribute("aria-label", state.muted ? "Activar el sonido" : "Quitar el sonido");
    speed.textContent = `${SPEEDS[state.speed]}x`;
    captions.setAttribute("aria-pressed", String(state.captions));
    now.textContent = clock(state.time);
    total.textContent = clock(state.duration);
    if (!state.dragging) seek.value = state.duration ? String(Math.round((state.time / state.duration) * 1000)) : "0";
    seek.style.setProperty("--done", `${Number(seek.value) / 10}%`);
    seek.setAttribute("aria-valuetext", `${clock(state.time)} de ${clock(state.duration)}`);
  };

  /* Si un celular no deja arrancar el video con nuestros botones, se ofrece usar los de Vimeo. */
  const offerRescue = (on) => {
    clearTimeout(waiting);
    rescue.hidden = !on;
  };

  const playPause = () => {
    if (!player) return;
    if (state.playing) return player.pause();
    clearTimeout(waiting);
    waiting = setTimeout(() => offerRescue(true), 8000);
    player.play().catch(() => offerRescue(true));
  };

  const jump = (seconds) => {
    if (!player || !state.duration) return;
    state.time = Math.min(Math.max(seconds, 0), state.duration - 1);
    player.setCurrentTime(state.time).catch(() => {});
    paint();
  };

  const destroy = () => {
    offerRescue(false);
    if (document.fullscreenElement) document.exitFullscreen();
    setFull(false);
    player = null;
    frame.querySelectorAll("iframe").forEach((f) => f.remove());
  };

  const load = (lesson) => {
    destroy();
    lastLesson = lesson;
    const custom = !useVimeo && Boolean(window.Vimeo && window.Vimeo.Player);
    const iframe = document.createElement("iframe");
    iframe.dataset.player = "";
    iframe.title = lesson.titulo;
    iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");
    iframe.setAttribute("allow", "autoplay; fullscreen; picture-in-picture");
    iframe.setAttribute("allowfullscreen", "");
    if (custom) iframe.tabIndex = -1;
    iframe.src = `https://player.vimeo.com/video/${encodeURIComponent(lesson.id)}?h=${encodeURIComponent(lesson.h)}&title=0&byline=0&portrait=0&share=0&like=0&watchlater=0&vimeo_logo=0&pip=0${custom ? "&controls=0&keyboard=0&playsinline=1" : ""}`;
    frame.prepend(iframe);
    /* Si la herramienta de Vimeo no carga o el celular no deja arrancar, se usan los controles normales para no dejar a nadie sin clase */
    shield.hidden = controls.hidden = !custom;
    if (!custom) return;

    state = { playing: false, time: 0, duration: 0, muted: false, speed: 0, captions: false, track: null, dragging: false };
    captions.hidden = true;
    paint();

    const current = new window.Vimeo.Player(iframe);
    player = current;
    const on = (name, handler) => current.on(name, (data) => { if (player === current) { handler(data); paint(); } });
    on("play", () => { offerRescue(false); state.playing = true; });
    on("playing", () => { offerRescue(false); state.playing = true; });
    on("pause", () => { state.playing = false; });
    on("ended", () => { state.playing = false; });
    on("timeupdate", (d) => { state.time = d.seconds; state.duration = d.duration; });
    current.getDuration().then((d) => { if (player === current) { state.duration = d; paint(); } }).catch(() => {});
    current.getTextTracks().then((tracks) => {
      if (player !== current || !tracks.length) return;
      state.track = tracks.find((t) => t.language.startsWith("es")) || tracks[0];
      state.captions = tracks.some((t) => t.mode === "showing");
      captions.hidden = false;
      paint();
    }).catch(() => {});
  };

  const setFull = (on) => {
    box.classList.toggle("is-full", on);
    section.classList.toggle("is-full", on);
    document.documentElement.classList.toggle("has-full", on);
    full.setAttribute("aria-label", on ? "Salir de pantalla completa" : "Pantalla completa");
  };

  const toggleFull = () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (box.classList.contains("is-full")) return setFull(false);
    if (!box.requestFullscreen) return setFull(true); /* iPhone */
    box.requestFullscreen()
      .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {}))
      .catch(() => setFull(true));
  };

  document.addEventListener("fullscreenchange", () => setFull(document.fullscreenElement === box));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("is-full") && !document.fullscreenElement) setFull(false); });
  box.addEventListener("contextmenu", (e) => e.preventDefault());

  shield.addEventListener("click", playPause);
  shield.addEventListener("dblclick", toggleFull);
  toggle.addEventListener("click", playPause);
  $("[data-back]").addEventListener("click", () => jump(state.time - 10));
  $("[data-forward]").addEventListener("click", () => jump(state.time + 10));
  seek.addEventListener("input", () => {
    state.dragging = true;
    state.time = (Number(seek.value) / 1000) * state.duration;
    paint();
  });
  seek.addEventListener("change", () => {
    state.dragging = false;
    jump((Number(seek.value) / 1000) * state.duration);
  });
  mute.addEventListener("click", () => {
    if (!player) return;
    state.muted = !state.muted;
    player.setMuted(state.muted).catch(() => {});
    paint();
  });
  speed.addEventListener("click", () => {
    if (!player) return;
    const next = (state.speed + 1) % SPEEDS.length;
    player.setPlaybackRate(SPEEDS[next]).then(() => { state.speed = next; paint(); }).catch(() => {});
  });
  captions.addEventListener("click", () => {
    if (!player || !state.track) return;
    const on = !state.captions;
    const done = on ? player.enableTextTrack(state.track.language, state.track.kind) : player.disableTextTrack();
    done.then(() => { state.captions = on; paint(); }).catch(() => {});
  });
  full.addEventListener("click", toggleFull);
  rescue.addEventListener("click", () => { useVimeo = true; load(lastLesson); });

  window.reproductor = { load, destroy };
})();
