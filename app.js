/* app.js
 * Entrevista guiada Musicala (localStorage)
 * - Una pregunta a la vez
 * - Autosave
 * - Score rápido (green/yellow/red)
 * - Flag de alerta
 * - Resumen final en un párrafo corto
 */

const STORAGE_KEY = "musicala_interview_v1";

const QUESTIONS = [
  {
    id: "q1",
    tag: "experiencia",
    text: "Presentación y experiencia: Cuéntanos un poco sobre ti, tu formación académica y tu experiencia laboral relevante. Nos interesa conocer tu trayectoria en áreas que se relacionen con ventas y atención al cliente."
  },
  {
    id: "q2",
    tag: "motivación",
    text: "Motivación para aplicar: ¿Qué fue lo que te atrajo de nuestra vacante y qué te motivó a postularte? Nos gustaría entender por qué consideras que Musicala es el lugar adecuado para tu crecimiento profesional."
  },
  {
    id: "q3",
    tag: "disponibilidad_futura",
    text: "Situación académica y compromisos laborales: ¿Te encuentras actualmente cursando estudios o tienes planes de iniciar algún programa académico en el corto o mediano plazo? ¿Tienes otros compromisos laborales actuales que puedan afectar tu disponibilidad?"
  },
  {
    id: "q4",
    tag: "ventas",
    text: "Experiencia específica en ventas y atención al cliente: Cuéntanos sobre tu experiencia específica en ventas y atención al cliente. ¿Cómo has aplicado tus habilidades en estos campos y qué logros destacarías?"
  },
  {
    id: "q5",
    tag: "perfil",
    text: "Habilidades y debilidades para el cargo: Ya conociendo los requisitos del perfil, ¿cuáles consideras que son tus principales fortalezas y áreas de mejora para este puesto? ¿Por qué crees que eres la persona ideal para Musicala?"
  },
  {
    id: "q6",
    tag: "tecnología",
    text: "Competencias tecnológicas: ¿Cómo describirías tus habilidades tecnológicas? ¿Tienes experiencia usando Google Drive y otras herramientas digitales útiles para el puesto?"
  },
  {
    id: "q7",
    tag: "horario",
    text: "Disponibilidad horaria: Lunes a viernes 11:00 a.m. a 8:00 p.m., sábados 8:00 a.m. a 5:00 p.m., domingos eventual. ¿Tienes disponibilidad? Si tienes restricciones, indícanoslas."
  },
  {
    id: "q8",
    tag: "ubicación",
    text: "Ubicación y facilidad de desplazamiento: ¿Te resulta conveniente la ubicación de nuestra sede? Queremos asegurarnos de que puedas desplazarte sin inconvenientes."
  },
  {
    id: "q9",
    tag: "salario",
    text: "Expectativas salariales: ¿Cuál es tu expectativa salarial para este cargo?"
  },
  {
    id: "q10",
    tag: "responsabilidades",
    text: "Responsabilidades personales: ¿Tienes personas a tu cargo (hijos, adultos mayores u otras responsabilidades) que puedan afectar tu disponibilidad laboral o requerir ajustes en horarios?"
  },
  {
    id: "q11",
    tag: "interés",
    text: "Interés en continuar el proceso: Después de revisar la información sobre Musicala y el cargo, ¿sigues interesado/a en continuar con el proceso de selección?"
  },
  {
    id: "q12",
    tag: "preguntas",
    text: "Dudas e inquietudes: ¿Tienes alguna pregunta o inquietud específica sobre el rol o sobre Musicala?"
  }
];

/* =========================
   Etapas (por molestar)
   - Muestra en qué parte van
========================= */
const PHASES = [
  { key: "saludo", label: "Saludo", from: 0, to: 1 },
  { key: "ventas", label: "Perfil / Ventas", from: 2, to: 5 },
  { key: "horario", label: "Horario / Operación", from: 6, to: 8 },
  { key: "cierre", label: "Cierre", from: 9, to: 11 }
];

function getPhaseByStep(stepIdx) {
  const idx = Math.max(0, Math.min(QUESTIONS.length - 1, stepIdx || 0));
  const p = PHASES.find(x => idx >= x.from && idx <= x.to);
  return p || { key: "general", label: "Entrevista", from: 0, to: QUESTIONS.length - 1 };
}


function nowISO() {
  return new Date().toISOString();
}

function safeJsonParse(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}

function loadState() {
  const s = safeJsonParse(localStorage.getItem(STORAGE_KEY), null);
  if (s && typeof s === "object") {
    // migración suave: agrega llaves nuevas sin romper versiones anteriores
    if (!s.observations || typeof s.observations !== "object") s.observations = {};
    if (!s.observations.saludo || typeof s.observations.saludo !== "object") {
      s.observations.saludo = {
        punctual: false,
        cordialGreeting: false,
        clearCommunication: false,
        goodEnergy: false,
        goodListening: false,
        connectionStable: false,
        detail: "",
        updatedAt: ""
      };
    }
    return s;
  }

  // default
  const answers = {};
  for (const q of QUESTIONS) {
    answers[q.id] = { answer: "", notes: "", score: "", flagged: false, updatedAt: "" };
  }

  return {
    meta: {
      candidateName: "",
      interviewerName: "",
      interviewDate: "",
      roleName: "Asesor/a de ventas y atención al cliente",
      createdAt: nowISO(),
      updatedAt: nowISO()
    },
    ui: {
      step: 0, // 0..QUESTIONS-1
      started: false,
      finished: false
    },
    answers,
    observations: {
      saludo: {
        punctual: false,
        cordialGreeting: false,
        clearCommunication: false,
        goodEnergy: false,
        goodListening: false,
        connectionStable: false,
        detail: "",
        updatedAt: ""
      }
    }
  };
}

function saveState() {
  state.meta.updatedAt = nowISO();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  pulseSaved();
}

function hardReset() {
  localStorage.removeItem(STORAGE_KEY);
  state = loadState();
  renderAll();
}

function escapeHtml(s) {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function normalizeText(s) {
  return String(s || "").trim().replace(/\s+/g, " ");
}

function getAnswerByTag(tag) {
  const q = QUESTIONS.find(x => x.tag === tag);
  if (!q) return "";
  return normalizeText(state.answers[q.id]?.answer || "");
}

function getAllScores() {
  const out = { green: 0, yellow: 0, red: 0, none: 0 };
  for (const q of QUESTIONS) {
    const sc = state.answers[q.id]?.score || "";
    if (sc === "green") out.green++;
    else if (sc === "yellow") out.yellow++;
    else if (sc === "red") out.red++;
    else out.none++;
  }
  return out;
}

function getFlagsCount() {
  let n = 0;
  for (const q of QUESTIONS) if (state.answers[q.id]?.flagged) n++;
  return n;
}

function buildSummaryParagraph() {
  const exp = getAnswerByTag("experiencia");
  const mot = getAnswerByTag("motivación");
  const ven = getAnswerByTag("ventas");
  const tec = getAnswerByTag("tecnología");
  const hor = getAnswerByTag("horario");
  const dis = getAnswerByTag("disponibilidad_futura");
  const ubi = getAnswerByTag("ubicación");
  const sal = getAnswerByTag("salario");
  const inter = getAnswerByTag("interés");

  const name = normalizeText(state.meta.candidateName) || "El/la candidato/a";

  const ob = state.observations?.saludo || {};
  const greetBits = [];
  if (ob.punctual) greetBits.push("puntual");
  if (ob.cordialGreeting) greetBits.push("cordial");
  if (ob.clearCommunication) greetBits.push("se expresó claro");
  const greetTxt = greetBits.length ? `En el saludo fue ${greetBits.join(", ")}.` : "";


  // Heurísticas suaves: si el texto incluye "sí" / "no" etc.
  const hasTech = tec ? "reporta manejo de herramientas digitales" : "no profundizó en herramientas digitales";
  const hasSales = ven ? "menciona experiencia en ventas y atención al cliente" : "no evidenció suficiente detalle en ventas/servicio";
  const hasMot = mot ? "expresa motivación por el rol y por Musicala" : "no dejó clara su motivación";
  const hasSchedule = hor ? "comenta su disponibilidad frente al horario" : "queda pendiente confirmar disponibilidad horaria";
  const hasStudies = dis ? "menciona su situación académica/compromisos" : "queda pendiente validar estudios/compromisos";
  const hasLoc = ubi ? "confirma viabilidad de desplazamiento" : "queda pendiente confirmar desplazamiento";
  const hasSalary = sal ? "indica expectativa salarial" : "queda pendiente expectativa salarial";
  const hasInterest = inter ? "manifiesta interés en continuar el proceso" : "queda pendiente confirmar interés en continuar";

  // Párrafo compacto, sin repetir demasiado.
  return `${name} ${hasSales}, ${hasTech} y ${hasMot}. ${greetTxt} Además, ${hasStudies}, ${hasSchedule} y ${hasLoc}. Finalmente, ${hasSalary} y ${hasInterest}.`;
}

function scoreLabel(score) {
  if (score === "green") return `<span class="scoreDot score-green"></span>🟢`;
  if (score === "yellow") return `<span class="scoreDot score-yellow"></span>🟡`;
  if (score === "red") return `<span class="scoreDot score-red"></span>🔴`;
  return `<span class="scoreDot"></span>—`;
}

/* =========================
   DOM
========================= */
const $setupCard = document.getElementById("setupCard");
const $interviewCard = document.getElementById("interviewCard");
const $resultCard = document.getElementById("resultCard");

const $candidateName = document.getElementById("candidateName");
const $interviewerName = document.getElementById("interviewerName");
const $interviewDate = document.getElementById("interviewDate");
const $roleName = document.getElementById("roleName");

const $btnStart = document.getElementById("btnStart");
const $btnReset = document.getElementById("btnReset");
const $btnHardReset = document.getElementById("btnHardReset");

const $btnPrev = document.getElementById("btnPrev");
const $btnNext = document.getElementById("btnNext");
const $btnSave = document.getElementById("btnSave");
const $btnBackToInterview = document.getElementById("btnBackToInterview");

const $qNum = document.getElementById("qNum");
const $qText = document.getElementById("qText");
const $answer = document.getElementById("answer");
const $notes = document.getElementById("notes");
const $pillTag = document.getElementById("pillTag");
const $pillPhase = document.getElementById("pillPhase");
const $pillAutosave = document.getElementById("pillAutosave");

// Saludo (observación rápida)
const $greetBox = document.getElementById("greetBox");
const $greetPunctual = document.getElementById("greetPunctual");
const $greetGreeting = document.getElementById("greetGreeting");
const $greetClear = document.getElementById("greetClear");
const $greetEnergy = document.getElementById("greetEnergy");
const $greetListening = document.getElementById("greetListening");
const $greetConnection = document.getElementById("greetConnection");
const $greetDetail = document.getElementById("greetDetail");

const $progressMeta = document.getElementById("progressMeta");
const $progressFill = document.getElementById("progressFill");

const $btnFlag = document.getElementById("btnFlag");
const $scoreButtons = Array.from(document.querySelectorAll(".chip--score"));

const $summaryText = document.getElementById("summaryText");
const $quickTableBody = document.querySelector("#quickTable tbody");
const $metaBox = document.getElementById("metaBox");

const $btnCopySummary = document.getElementById("btnCopySummary");
const $btnCopySummary2 = document.getElementById("btnCopySummary2");
const $btnExportJSON = document.getElementById("btnExportJSON");
const $btnContinueNew = document.getElementById("btnContinueNew");

/* =========================
   Estado
========================= */
let state = loadState();

/* =========================
   UI helpers
========================= */
let savePulseTimer = null;
function pulseSaved() {
  if (!$pillAutosave) return;
  $pillAutosave.textContent = "Guardado";
  $pillAutosave.style.opacity = "1";
  if (savePulseTimer) clearTimeout(savePulseTimer);
  savePulseTimer = setTimeout(() => {
    $pillAutosave.textContent = "Auto";
    $pillAutosave.style.opacity = ".85";
  }, 900);
}

function showSetup() {
  $setupCard.classList.remove("hidden");
  $interviewCard.classList.add("hidden");
  $resultCard.classList.add("hidden");

  $btnCopySummary.disabled = true;
  $btnExportJSON.disabled = true;
}

function showInterview() {
  $setupCard.classList.add("hidden");
  $interviewCard.classList.remove("hidden");
  $resultCard.classList.add("hidden");

  $btnCopySummary.disabled = true;
  $btnExportJSON.disabled = true;

  renderQuestion();
  setTimeout(() => $answer?.focus(), 50);
}

function showResult() {
  $setupCard.classList.add("hidden");
  $interviewCard.classList.add("hidden");
  $resultCard.classList.remove("hidden");

  $btnCopySummary.disabled = false;
  $btnExportJSON.disabled = false;

  renderResult();
}

function bindSetupInputs() {
  $candidateName.value = state.meta.candidateName || "";
  $interviewerName.value = state.meta.interviewerName || "";
  $interviewDate.value = state.meta.interviewDate || new Date().toISOString().slice(0,10);
  $roleName.value = state.meta.roleName || "Asesor/a de ventas y atención al cliente";

  $candidateName.addEventListener("input", () => { state.meta.candidateName = $candidateName.value; saveState(); });
  $interviewerName.addEventListener("input", () => { state.meta.interviewerName = $interviewerName.value; saveState(); });
  $interviewDate.addEventListener("input", () => { state.meta.interviewDate = $interviewDate.value; saveState(); });
  $roleName.addEventListener("input", () => { state.meta.roleName = $roleName.value; saveState(); });
}

function currentQ() {
  const idx = Math.max(0, Math.min(QUESTIONS.length - 1, state.ui.step || 0));
  return QUESTIONS[idx];
}

function renderQuestion() {
  const idx = state.ui.step || 0;
  const q = currentQ();
  const a = state.answers[q.id] || { answer:"", notes:"", score:"", flagged:false };

  $qNum.textContent = String(idx + 1);
  $qText.textContent = q.text;
  $answer.value = a.answer || "";
  $notes.value = a.notes || "";
  $pillTag.textContent = `#${q.tag}`;

  const phase = getPhaseByStep(idx);
  if ($pillPhase) $pillPhase.textContent = phase.label;

  // Mostrar bloque de "saludo" solo en etapa saludo
  if ($greetBox) {
    const show = phase.key === "saludo";
    $greetBox.classList.toggle("hidden", !show);

    const ob = state.observations?.saludo || {};
    if ($greetPunctual) $greetPunctual.checked = !!ob.punctual;
    if ($greetGreeting) $greetGreeting.checked = !!ob.cordialGreeting;
    if ($greetClear) $greetClear.checked = !!ob.clearCommunication;
    if ($greetEnergy) $greetEnergy.checked = !!ob.goodEnergy;
    if ($greetListening) $greetListening.checked = !!ob.goodListening;
    if ($greetConnection) $greetConnection.checked = !!ob.connectionStable;
    if ($greetDetail) $greetDetail.value = ob.detail || "";
  }


  const pct = Math.round(((idx + 1) / QUESTIONS.length) * 100);
  $progressMeta.textContent = `Pregunta ${idx + 1} de ${QUESTIONS.length}`;
  $progressFill.style.width = `${pct}%`;

  $btnPrev.disabled = idx === 0;
  $btnNext.textContent = (idx === QUESTIONS.length - 1) ? "Finalizar →" : "Siguiente →";

  // Flag UI
  $btnFlag.textContent = a.flagged ? "⚠ Alerta marcada" : "⚠ Marcar alerta";
  $btnFlag.style.borderColor = a.flagged ? "rgba(247,201,72,.55)" : "rgba(255,255,255,.14)";
  $btnFlag.style.background = a.flagged ? "rgba(247,201,72,.12)" : "rgba(255,255,255,.06)";

  // Score buttons visual
  for (const b of $scoreButtons) {
    const sc = b.getAttribute("data-score");
    const active = (a.score === sc);
    b.style.borderColor = active ? "rgba(12,65,196,.55)" : "rgba(255,255,255,.14)";
    b.style.background = active ? "rgba(12,65,196,.14)" : "rgba(255,255,255,.06)";
    b.style.opacity = active ? "1" : ".92";
  }
}

function persistCurrentAnswer() {
  const q = currentQ();
  const entry = state.answers[q.id] || { answer:"", notes:"", score:"", flagged:false };
  entry.answer = $answer.value;
  entry.notes = $notes.value;
  entry.updatedAt = nowISO();
  state.answers[q.id] = entry;
  saveState();
}

function persistGreetingObservations() {
  if (!$greetBox || $greetBox.classList.contains("hidden")) return;
  if (!state.observations) state.observations = {};
  if (!state.observations.saludo) state.observations.saludo = {};

  state.observations.saludo.punctual = !!$greetPunctual?.checked;
  state.observations.saludo.cordialGreeting = !!$greetGreeting?.checked;
  state.observations.saludo.clearCommunication = !!$greetClear?.checked;
  state.observations.saludo.goodEnergy = !!$greetEnergy?.checked;
  state.observations.saludo.goodListening = !!$greetListening?.checked;
  state.observations.saludo.connectionStable = !!$greetConnection?.checked;
  state.observations.saludo.detail = $greetDetail?.value || "";
  state.observations.saludo.updatedAt = nowISO();

  saveState();
}


function setScore(score) {
  const q = currentQ();
  const entry = state.answers[q.id] || { answer:"", notes:"", score:"", flagged:false };
  entry.score = score;
  entry.updatedAt = nowISO();
  state.answers[q.id] = entry;
  saveState();
  renderQuestion();
}

function toggleFlag() {
  const q = currentQ();
  const entry = state.answers[q.id] || { answer:"", notes:"", score:"", flagged:false };
  entry.flagged = !entry.flagged;
  entry.updatedAt = nowISO();
  state.answers[q.id] = entry;
  saveState();
  renderQuestion();
}

function nextStep() {
  persistGreetingObservations();
  persistGreetingObservations();
  persistCurrentAnswer();
  if (state.ui.step >= QUESTIONS.length - 1) {
    state.ui.finished = true;
    saveState();
    showResult();
    return;
  }
  state.ui.step++;
  saveState();
  renderQuestion();
  $answer.focus();
}

function prevStep() {
  persistGreetingObservations();
  persistCurrentAnswer();
  state.ui.step = Math.max(0, (state.ui.step || 0) - 1);
  saveState();
  renderQuestion();
  $answer.focus();
}

function renderResult() {
  const summary = buildSummaryParagraph();
  $summaryText.textContent = summary;

  // Table
  $quickTableBody.innerHTML = "";
  QUESTIONS.forEach((q, i) => {
    const a = state.answers[q.id] || {};
    const score = a.score || "";
    const flagged = !!a.flagged;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${escapeHtml(q.tag)}</td>
      <td>${scoreLabel(score)}</td>
      <td>${flagged ? `<span class="flagBadge">⚠</span>` : "—"}</td>
    `;
    $quickTableBody.appendChild(tr);
  });

  const scores = getAllScores();
  const flags = getFlagsCount();
  const metaLines = [
    `<b>Candidato:</b> ${escapeHtml(state.meta.candidateName || "—")}`,
    `<b>Entrevistador:</b> ${escapeHtml(state.meta.interviewerName || "—")}`,
    `<b>Fecha:</b> ${escapeHtml(state.meta.interviewDate || "—")}`,
    `<b>Cargo:</b> ${escapeHtml(state.meta.roleName || "—")}`,
    `<b>Scores:</b> 🟢 ${scores.green} • 🟡 ${scores.yellow} • 🔴 ${scores.red} • — ${scores.none}`,
    `<b>Alertas:</b> ${flags}`,
    `<b>Última actualización:</b> ${escapeHtml(new Date(state.meta.updatedAt).toLocaleString())}`
  ];
  $metaBox.innerHTML = metaLines.join("<br>");
}

async function copySummary() {
  const text = buildSummaryParagraph();
  try {
    await navigator.clipboard.writeText(text);
    // mini feedback: cambiar texto del botón un momento
    const prev = $btnCopySummary2.textContent;
    $btnCopySummary2.textContent = "Copiado ✅";
    setTimeout(() => { $btnCopySummary2.textContent = prev; }, 900);
  } catch {
    // fallback
    prompt("Copia el resumen:", text);
  }
}

function exportJSON() {
  const payload = {
    ...state,
    questions: QUESTIONS
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const name = (state.meta.candidateName || "entrevista").trim().replace(/\s+/g, "_");
  a.download = `${name}_musicala_entrevista.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function continueNewInterview() {
  // Mantiene el set de preguntas pero limpia candidato/answers
  const createdAt = nowISO();
  const answers = {};
  for (const q of QUESTIONS) {
    answers[q.id] = { answer: "", notes: "", score: "", flagged: false, updatedAt: "" };
  }
  state = {
    meta: {
      candidateName: "",
      interviewerName: state.meta.interviewerName || "",
      interviewDate: new Date().toISOString().slice(0,10),
      roleName: state.meta.roleName || "Asesor/a de ventas y atención al cliente",
      createdAt,
      updatedAt: createdAt
    },
    ui: { step: 0, started: false, finished: false },
    answers,
    observations: {
      saludo: {
        punctual: false,
        cordialGreeting: false,
        clearCommunication: false,
        goodEnergy: false,
        goodListening: false,
        connectionStable: false,
        detail: "",
        updatedAt: ""
      }
    }
  };
  saveState();
  renderAll();
}

/* =========================
   Eventos
========================= */
function bindEvents() {
  $btnStart.addEventListener("click", () => {
    const name = normalizeText($candidateName.value);
    if (!name) {
      $candidateName.focus();
      $candidateName.style.borderColor = "rgba(255,92,122,.65)";
      setTimeout(() => $candidateName.style.borderColor = "rgba(255,255,255,.14)", 800);
      return;
    }
    state.meta.candidateName = name;
    state.meta.interviewerName = normalizeText($interviewerName.value);
    state.meta.interviewDate = $interviewDate.value || new Date().toISOString().slice(0,10);
    state.meta.roleName = normalizeText($roleName.value) || "Asesor/a de ventas y atención al cliente";
    state.ui.started = true;
    state.ui.finished = false;
    state.ui.step = state.ui.step || 0;
    saveState();
    showInterview();
  });

  $btnReset.addEventListener("click", () => {
    // Soft reset: vuelve a setup sin borrar
    persistGreetingObservations();
  persistCurrentAnswer();
    showSetup();
  });

  $btnHardReset.addEventListener("click", () => hardReset());

  $btnPrev.addEventListener("click", () => prevStep());
  $btnNext.addEventListener("click", () => nextStep());
  $btnSave.addEventListener("click", () => persistCurrentAnswer());

  // Autosave suave
  let typingTimer = null;
  const scheduleAutosave = () => {
    if (typingTimer) clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      persistGreetingObservations();
  persistCurrentAnswer();
    }, 550);
  };
  $answer.addEventListener("input", scheduleAutosave);
  $notes.addEventListener("input", scheduleAutosave);

  // Autosave saludo (checklist)
  const scheduleGreetingSave = () => {
    // guardado suave sin tocar focus del textarea
    if (typingTimer) clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      persistGreetingObservations();
    }, 350);
  };
  [$greetPunctual, $greetGreeting, $greetClear, $greetEnergy, $greetListening, $greetConnection].forEach(el => {
    if (el) el.addEventListener("change", scheduleGreetingSave);
  });
  if ($greetDetail) $greetDetail.addEventListener("input", scheduleGreetingSave);


  $btnFlag.addEventListener("click", () => toggleFlag());

  for (const b of $scoreButtons) {
    b.addEventListener("click", () => {
      const score = b.getAttribute("data-score");
      setScore(score);
    });
  }

  $btnBackToInterview.addEventListener("click", () => {
    state.ui.finished = false;
    saveState();
    showInterview();
  });

  $btnCopySummary.addEventListener("click", copySummary);
  $btnCopySummary2.addEventListener("click", copySummary);

  $btnExportJSON.addEventListener("click", exportJSON);
  $btnContinueNew.addEventListener("click", continueNewInterview);

  // Atajos teclado
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      // vuelve a setup sin borrar
      if (!$setupCard.classList.contains("hidden")) return;
      persistGreetingObservations();
  persistCurrentAnswer();
      showSetup();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      if (!$interviewCard.classList.contains("hidden")) nextStep();
    }
  });
}

/* =========================
   Render general
========================= */
function renderAll() {
  bindSetupInputs();

  // enable/disable toolbar buttons based on finished
  $btnCopySummary.disabled = !state.ui.finished;
  $btnExportJSON.disabled = !state.ui.finished;

  // Decide vista inicial
  if (state.ui.finished) {
    showResult();
  } else if (state.ui.started) {
    showInterview();
  } else {
    showSetup();
  }
}

renderAll();
bindEvents();
