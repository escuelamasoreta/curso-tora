/* Reto: 12 preguntas, una por clase. Es un juego: no guarda datos y no excluye a nadie. */
(function () {
  "use strict";

  /* correcta = posición de la respuesta buena (empieza en 0) */
  const PREGUNTAS = [
    { pregunta: "¿Qué es lo primero que necesitas para que las Escrituras se te revelen?", opciones: ["Mucha memoria", "Humildad", "Un título de teología"], correcta: 1, nota: "El maestro pone la humildad como la condición número uno." },
    { pregunta: "Nuestra alma tiene tres vestiduras para expresarse. ¿Cuáles son?", opciones: ["Pensamiento, habla y acción", "Fe, esperanza y amor", "Ayuno, canto y silencio"], correcta: 0, nota: "Piensas, hablas y actúas. Con las tres puedes cumplir la Palabra." },
    { pregunta: "¿Qué te da más sabiduría y entendimiento?", opciones: ["Escuchar muchas predicaciones", "Saber versículos para discutir", "Practicar lo que estudias"], correcta: 2, nota: "Cuando practicas lo que estudias, llega más entendimiento a tu vida." },
    { pregunta: "Completa la idea: “La Biblia no se hereda, la Biblia se…”", opciones: ["compra", "estudia", "presta"], correcta: 1, nota: "El conocimiento no pasa solo de padres a hijos. Cada persona estudia." },
    { pregunta: "¿Cómo NO debes llegar a leer la Biblia?", opciones: ["Con preguntas", "Con un cuaderno para anotar", "Enojado o amargado"], correcta: 2, nota: "Antes de presentarte ante el Rey, cambia la cara y la actitud." },
    { pregunta: "¿Cuál es el principio de la sabiduría?", opciones: ["El temor de Dios: respeto y reverencia", "La experiencia de los años", "Hablar varios idiomas"], correcta: 0, nota: "Lo dicen Proverbios y el Salmo 111:10." },
    { pregunta: "Según Proverbios 18:21, la muerte y la vida están en poder de…", opciones: ["el dinero", "la lengua", "la suerte"], correcta: 1, nota: "Por eso el chisme y la calumnia son algo tan grave." },
    { pregunta: "¿Qué estudiante olvida rápido lo que escucha: así como entra, se va?", opciones: ["La esponja", "El filtro de harina", "El embudo"], correcta: 2, nota: "El embudo recibe por un lado y derrama por el otro. Siempre puedes mejorar." },
    { pregunta: "¿Cuál corona es más elevada que las otras?", opciones: ["La corona del buen nombre", "La corona del llamado", "La corona de la santidad"], correcta: 0, nota: "El buen nombre es tu testimonio. Solo se gana junto con las otras coronas." },
    { pregunta: "¿Cuáles son los tres pilares en los que te debes apoyar?", opciones: ["Dinero, fama y poder", "Estudiar la Biblia, servir a Dios y ayudar a otros a conocerlo", "Dormir, comer y descansar"], correcta: 1, nota: "Estudias, sirves y llevas ese conocimiento a otras personas." },
    { pregunta: "En la historia del censo, ¿qué hizo David para detener el juicio?", opciones: ["Hizo un segundo censo", "Huyó de la ciudad", "Levantó un altar y llevó una ofrenda"], correcta: 2, nota: "Levantó el altar en la era de Arauna, el jebuseo." },
    { pregunta: "¿Por qué Eliseo heredó el manto de Elías?", opciones: ["Porque lo servía y no quiso dejarlo", "Porque era su hijo de sangre", "Porque lo compró"], correcta: 0, nota: "Eliseo siguió y sirvió a Elías. Esa conexión le dio la herencia." },
  ];

  const card = document.querySelector("[data-quiz]");
  if (!card) return;

  let index = 0;
  let missed = [];

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const button = (className, text, onClick) => {
    const node = el("button", className, text);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  };

  /* El botón de repasar solo sirve mientras las clases están abiertas */
  const isOpen = () => {
    const body = document.querySelector("[data-open]");
    return Boolean(body && !body.hidden);
  };

  const watch = (number, label = `Repasar la clase ${number}`) => button("quiz__link", label, () => {
    const lesson = document.querySelectorAll(".lesson")[number - 1];
    if (!lesson || !isOpen()) return;
    lesson.click();
    document.querySelector(".player").scrollIntoView({ block: "start" });
    window.scrollBy(0, -document.getElementById("nav").offsetHeight - 12);
  });

  const start = () => {
    index = 0;
    missed = [];
    ask();
  };

  const intro = () => {
    card.replaceChildren(
      el("p", "", "12 preguntas, una por cada clase. ¿Cuántas recuerdas?"),
      el("p", "quiz__muted", "Es solo un reto para ti. Tu resultado no se guarda y no decide tu inscripción."),
      button("btn btn--gold", "Aceptar el reto", start),
    );
  };

  const ask = () => {
    const item = PREGUNTAS[index];
    const bar = el("div", "quiz__bar");
    const fill = el("i");
    fill.style.width = `${((index + 1) / PREGUNTAS.length) * 100}%`;
    bar.append(fill);
    const question = el("p", "quiz__question", item.pregunta);
    question.tabIndex = -1;
    const options = el("div", "quiz__options");
    const feedback = el("div", "quiz__options");
    feedback.setAttribute("aria-live", "polite");

    item.opciones.forEach((text, i) => {
      options.append(button("quiz__option", text, (event) => {
        const right = i === item.correcta;
        options.querySelectorAll("button").forEach((b) => { b.disabled = true; });
        options.children[item.correcta].classList.add("is-right");
        if (!right) {
          event.currentTarget.classList.add("is-wrong");
          missed.push(index + 1);
        }
        const actions = el("div", "quiz__actions");
        const last = index === PREGUNTAS.length - 1;
        const next = button("btn btn--gold", last ? "Ver mi resultado" : "Siguiente pregunta", () => {
          index += 1;
          if (index < PREGUNTAS.length) ask();
          else result();
        });
        actions.append(next);
        if (!right && isOpen()) actions.append(watch(index + 1));
        feedback.append(el("p", "", `${right ? "¡Correcto!" : "Casi."} ${item.nota}`), actions);
        next.focus({ preventScroll: true });
      }));
    });

    card.replaceChildren(el("p", "quiz__step", `Pregunta ${index + 1} de ${PREGUNTAS.length}`), bar, question, options, feedback);
    if (index > 0) question.focus();
  };

  const result = () => {
    const score = PREGUNTAS.length - missed.length;
    let message = "Buen comienzo. Cada repaso te hace crecer. Mira las clases e inténtalo otra vez.";
    if (score >= 8) message = "¡Muy bien! Repasa las clases que faltan y quedas listo.";
    if (score === PREGUNTAS.length) message = "¡Excelente! Recuerdas las 12 clases.";

    const title = el("p", "quiz__score", `${score} de ${PREGUNTAS.length}`);
    title.tabIndex = -1;
    const nodes = [title, el("p", "", message)];

    if (missed.length && isOpen()) {
      const list = el("div", "quiz__missed");
      list.append(el("p", "quiz__muted", "Toca una clase para repasarla:"), ...missed.map((n) => watch(n, `Clase ${n}`)));
      nodes.push(list);
    }

    const actions = el("div", "quiz__actions");
    const join = el("a", "btn btn--gold", "Inscribirme al segundo nivel");
    join.href = "../secretos-del-cielo/";
    actions.append(join, button("quiz__link", "Intentar otra vez", start));
    nodes.push(actions);

    card.replaceChildren(...nodes);
    title.focus();
  };

  intro();
})();
