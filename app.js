const state = {
  layers: [],
  activeLayerId: null,
  audioContext: null,
  masterGainNode: null,
  activeVoices: [],
  schedulerTimer: null,
  loopTimer: null,
  playheadTimers: [],
  currentStep: 0,
  nextStepTime: 0,
  isPlaying: false,
  stepCount: 16,
  swing: 0,
  masterVolume: 0.82,
  history: [],
  future: [],
  isRestoringHistory: false,
};

const pitches = ["C5", "B4", "A4", "G4", "F4", "E4", "D4", "C4"];
const colors = ["#7b61ff", "#32c5ff", "#ff6b9e", "#ffb84d", "#4bd6a0", "#d88cff"];
const instrumentPresets = {
  softKeys: { label: "Yumuşak Tuşlar", waveform: "triangle", attack: 0.03, decay: 0.45, filter: 5200, resonance: 1, detune: 0, octave: 0 },
  crystal: { label: "Kristal", waveform: "sine", attack: 0.005, decay: 0.8, filter: 11000, resonance: 2.5, detune: 8, octave: 1 },
  subBass: { label: "Sub Bas", waveform: "sine", attack: 0.02, decay: 0.3, filter: 900, resonance: 1, detune: 0, octave: -1 },
  retroLead: { label: "Retro Lead", waveform: "square", attack: 0.01, decay: 0.25, filter: 4200, resonance: 4, detune: 0, octave: 0 },
  pluck: { label: "Pluck", waveform: "triangle", attack: 0.005, decay: 0.12, filter: 3600, resonance: 7, detune: 0, octave: 0 },
  warmPad: { label: "Sıcak Pad", waveform: "sawtooth", attack: 0.8, decay: 1.4, filter: 1800, resonance: 2, detune: -7, octave: 0 },
  organ: { label: "Organ", waveform: "square", attack: 0.04, decay: 0.65, filter: 6200, resonance: 1, detune: 0, octave: 0 },
  bell: { label: "Çan", waveform: "sine", attack: 0.005, decay: 1.8, filter: 12000, resonance: 6, detune: 12, octave: 1 },
  chip: { label: "8-bit Chip", waveform: "square", attack: 0.005, decay: 0.08, filter: 10000, resonance: 0, detune: 0, octave: 1 },
  brightLead: { label: "Parlak Lead", waveform: "sawtooth", attack: 0.015, decay: 0.35, filter: 8500, resonance: 5, detune: 5, octave: 0 },
  hollow: { label: "Boşluklu Synth", waveform: "triangle", attack: 0.2, decay: 1.1, filter: 1200, resonance: 9, detune: -12, octave: 0 },
  deepBass: { label: "Derin Bas", waveform: "sawtooth", attack: 0.03, decay: 0.5, filter: 650, resonance: 7, detune: 0, octave: -1 },
};

const legacyInstrumentMap = {
  sine: "crystal",
  triangle: "softKeys",
  square: "retroLead",
  sawtooth: "subBass",
};

const $ = (id) => document.getElementById(id);
const els = {
  playButton: $("playButton"),
  stopButton: $("stopButton"),
  undoButton: $("undoButton"),
  redoButton: $("redoButton"),
  tempoInput: $("tempoInput"),
  swingInput: $("swingInput"),
  swingValue: $("swingValue"),
  masterVolumeInput: $("masterVolumeInput"),
  masterVolumeValue: $("masterVolumeValue"),
  tempoDownButton: $("tempoDownButton"),
  tempoUpButton: $("tempoUpButton"),
  loopButton: $("loopButton"),
  demoButton: $("demoButton"),
  addLayerButton: $("addLayerButton"),
  emptyAddLayerButton: $("emptyAddLayerButton"),
  clearButton: $("clearButton"),
  clearLayerButton: $("clearLayerButton"),
  layerList: $("layerList"),
  layerCount: $("layerCount"),
  emptyState: $("emptyState"),
  editorContent: $("editorContent"),
  activeLayerColor: $("activeLayerColor"),
  deleteLayerButton: $("deleteLayerButton"),
  duplicateLayerButton: $("duplicateLayerButton"),
  muteLayerButton: $("muteLayerButton"),
  soloLayerButton: $("soloLayerButton"),
  randomizeButton: $("randomizeButton"),
  shiftLeftButton: $("shiftLeftButton"),
  shiftRightButton: $("shiftRightButton"),
  exportButton: $("exportButton"),
  importInput: $("importInput"),
  layerNameInput: $("layerNameInput"),
  instrumentInput: $("instrumentInput"),
  volumeInput: $("volumeInput"),
  panInput: $("panInput"),
  attackInput: $("attackInput"),
  filterInput: $("filterInput"),
  resonanceInput: $("resonanceInput"),
  detuneInput: $("detuneInput"),
  octaveInput: $("octaveInput"),
  waveformInput: $("waveformInput"),
  durationButtons: $("durationButtons"),
  decayButtons: $("decayButtons"),
  lengthButtons: $("lengthButtons"),
  customStepInput: $("customStepInput"),
  applyCustomStepButton: $("applyCustomStepButton"),
  stepHeader: $("stepHeader"),
  pianoRoll: $("pianoRoll"),
  saveStatus: $("saveStatus"),
  layerTemplate: $("layerTemplate"),
};

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getActiveLayer() {
  return state.layers.find((layer) => layer.id === state.activeLayerId) || null;
}

function projectSnapshot() {
  return JSON.stringify({
    layers: state.layers,
    activeLayerId: state.activeLayerId,
    stepCount: state.stepCount,
    tempo: clampTempo(Number(els.tempoInput.value)),
    loop: els.loopButton.classList.contains("active"),
    swing: state.swing,
    masterVolume: state.masterVolume,
  });
}

function recordHistory() {
  if (state.isRestoringHistory) return;
  state.history.push(projectSnapshot());
  if (state.history.length > 60) state.history.shift();
  state.future = [];
  updateHistoryButtons();
}

function restoreSnapshot(snapshot) {
  const project = JSON.parse(snapshot);
  state.isRestoringHistory = true;
  stop();
  state.layers = project.layers || [];
  state.activeLayerId = project.activeLayerId || state.layers[0]?.id || null;
  state.stepCount = project.stepCount || 16;
  state.swing = Number(project.swing || 0);
  state.masterVolume = Number(project.masterVolume ?? 0.82);
  els.tempoInput.value = String(clampTempo(Number(project.tempo)));
  els.loopButton.classList.toggle("active", project.loop !== false);
  els.loopButton.setAttribute("aria-pressed", String(project.loop !== false));
  syncTransportControls();
  persist();
  render();
  state.isRestoringHistory = false;
}

function undo() {
  const snapshot = state.history.pop();
  if (!snapshot) return;
  state.future.push(projectSnapshot());
  restoreSnapshot(snapshot);
  updateHistoryButtons();
}

function redo() {
  const snapshot = state.future.pop();
  if (!snapshot) return;
  state.history.push(projectSnapshot());
  restoreSnapshot(snapshot);
  updateHistoryButtons();
}

function updateHistoryButtons() {
  els.undoButton.disabled = state.history.length === 0;
  els.redoButton.disabled = state.future.length === 0;
}

function syncTransportControls() {
  els.swingInput.value = String(state.swing);
  els.swingValue.textContent = `${Math.round(state.swing * 100)}%`;
  els.masterVolumeInput.value = String(state.masterVolume);
  els.masterVolumeValue.textContent = `${Math.round(state.masterVolume * 100)}%`;
}

function createLayer(options = {}) {
  if (!options.skipHistory) recordHistory();
  const index = state.layers.length;
  const instrument = options.instrument || ["softKeys", "crystal", "subBass", "retroLead"][index % 4];
  const preset = instrumentPresets[instrument] || instrumentPresets.softKeys;
  const layer = {
    id: uid("layer"),
    name: options.name || `Katman ${index + 1}`,
    instrument,
    volume: options.volume ?? 0.7,
    pan: options.pan ?? 0,
    decay: options.decay ?? preset.decay,
    noteDuration: options.noteDuration ?? 0.5,
    attack: options.attack ?? preset.attack,
    filter: options.filter ?? preset.filter,
    resonance: options.resonance ?? preset.resonance,
    detune: options.detune ?? preset.detune,
    octave: options.octave ?? preset.octave,
    waveform: options.waveform || preset.waveform,
    color: options.color || colors[index % colors.length],
    muted: options.muted ?? false,
    solo: options.solo ?? false,
    notes: options.notes || [],
  };
  state.layers.push(layer);
  state.activeLayerId = layer.id;
  persist();
  render();
  return layer;
}

function deleteLayer() {
  if (!state.activeLayerId) return;
  recordHistory();
  stop();
  state.layers = state.layers.filter((layer) => layer.id !== state.activeLayerId);
  state.activeLayerId = state.layers[0]?.id || null;
  persist();
  render();
}

function toggleNote(pitch, step) {
  const layer = getActiveLayer();
  if (!layer) return;
  recordHistory();

  const existing = layer.notes.find((note) => note.pitch === pitch && note.start === step);
  if (existing) {
    layer.notes = layer.notes.filter((note) => note.id !== existing.id);
  } else {
    layer.notes.push({
      id: uid("note"),
      pitch,
      start: step,
      velocity: 0.82,
    });
    previewNote(layer, pitch);
  }

  persist();
  renderGrid();
  renderLayers();
}

function updateLayer(field, value) {
  const layer = getActiveLayer();
  if (!layer) return;
  layer[field] = value;
  refreshActiveAudio();
  persist();
  renderLayers();
}

function applyInstrumentPreset(name) {
  const layer = getActiveLayer();
  const preset = instrumentPresets[name];
  if (!layer || !preset) return;
  Object.assign(layer, {
    instrument: name,
    waveform: preset.waveform,
    attack: preset.attack,
    decay: preset.decay,
    filter: preset.filter,
    resonance: preset.resonance,
    detune: preset.detune,
    octave: preset.octave,
  });
  refreshActiveAudio();
  persist();
  render();
  previewNote(layer, "C4");
}

function duplicateActiveLayer() {
  const layer = getActiveLayer();
  if (!layer) return;
  recordHistory();
  createLayer({
    ...JSON.parse(JSON.stringify(layer)),
    skipHistory: true,
    name: `${layer.name} Kopya`,
    color: colors[state.layers.length % colors.length],
    notes: layer.notes.map((note) => ({ ...note, id: uid("note") })),
  });
}

function toggleLayerFlag(field) {
  const layer = getActiveLayer();
  if (!layer) return;
  recordHistory();
  layer[field] = !layer[field];
  refreshActiveAudio();
  persist();
  render();
}

function randomizePattern() {
  const layer = getActiveLayer();
  if (!layer) return;
  recordHistory();
  layer.notes = [];
  for (let step = 0; step < state.stepCount; step += 1) {
    if (Math.random() < 0.28) {
      layer.notes.push({ id: uid("note"), pitch: pitches[Math.floor(Math.random() * pitches.length)], start: step, velocity: 0.65 + Math.random() * 0.3 });
    }
  }
  persist();
  renderGrid();
  renderLayers();
}

function shiftPattern(amount) {
  const layer = getActiveLayer();
  if (!layer || !layer.notes.length) return;
  recordHistory();
  layer.notes.forEach((note) => {
    note.start = (note.start + amount + state.stepCount) % state.stepCount;
  });
  persist();
  renderGrid();
}

function exportProject() {
  const blob = new Blob([projectSnapshot()], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `caya-proje-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function importProject(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const project = JSON.parse(text);
    if (!Array.isArray(project.layers)) throw new Error("Geçersiz proje");
    recordHistory();
    restoreSnapshot(JSON.stringify(project));
    els.saveStatus.textContent = "Proje içe aktarıldı ✓";
  } catch {
    els.saveStatus.textContent = "Proje dosyası okunamadı.";
  } finally {
    els.importInput.value = "";
  }
}

function render() {
  renderLayers();
  renderEditor();
  updateHistoryButtons();
}

function renderLayers() {
  els.layerList.textContent = "";
  els.layerCount.textContent = String(state.layers.length);

  state.layers.forEach((layer) => {
    const card = els.layerTemplate.content.firstElementChild.cloneNode(true);
    card.classList.toggle("active", layer.id === state.activeLayerId);
    card.querySelector(".layer-color").style.background = layer.color;
    card.querySelector("strong").textContent = layer.name;
    card.querySelector("small").textContent = instrumentPresets[layer.instrument]?.label || "Özel Synth";
    card.querySelector(".layer-note-count").textContent = `${layer.notes.length} nota`;
    card.addEventListener("click", () => {
      state.activeLayerId = layer.id;
      persist();
      render();
    });
    els.layerList.appendChild(card);
  });
}

function renderEditor() {
  const layer = getActiveLayer();
  els.emptyState.hidden = Boolean(layer);
  els.editorContent.hidden = !layer;
  if (!layer) return;

  els.activeLayerColor.style.background = layer.color;
  els.layerNameInput.value = layer.name;
  els.instrumentInput.value = layer.instrument;
  els.volumeInput.value = String(layer.volume);
  els.panInput.value = String(layer.pan);
  els.attackInput.value = String(layer.attack ?? 0.03);
  els.filterInput.value = String(layer.filter ?? 5200);
  els.resonanceInput.value = String(layer.resonance ?? 1);
  els.detuneInput.value = String(layer.detune ?? 0);
  els.octaveInput.value = String(layer.octave ?? 0);
  els.waveformInput.value = layer.waveform || "triangle";
  els.muteLayerButton.classList.toggle("active", Boolean(layer.muted));
  els.muteLayerButton.setAttribute("aria-pressed", String(Boolean(layer.muted)));
  els.soloLayerButton.classList.toggle("active", Boolean(layer.solo));
  els.soloLayerButton.setAttribute("aria-pressed", String(Boolean(layer.solo)));
  setSelectedButton(els.durationButtons, "duration", layer.noteDuration ?? 0.5);
  setSelectedButton(els.decayButtons, "decay", layer.decay ?? 0.35);
  els.customStepInput.value = String(state.stepCount);
  renderGrid();
}

function renderGrid() {
  const layer = getActiveLayer();
  if (!layer) return;

  const gridColumns = `72px repeat(${state.stepCount}, 44px)`;
  const gridWidth = 72 + state.stepCount * 44;
  els.stepHeader.style.gridTemplateColumns = gridColumns;
  els.stepHeader.style.width = `${gridWidth}px`;
  els.pianoRoll.style.width = `${gridWidth}px`;
  setSelectedButton(els.lengthButtons, "steps", state.stepCount);

  els.stepHeader.textContent = "";
  const spacer = document.createElement("span");
  els.stepHeader.appendChild(spacer);
  for (let step = 0; step < state.stepCount; step += 1) {
    const marker = document.createElement("span");
    marker.textContent = String(step + 1);
    if (step % 4 === 0) marker.classList.add("beat");
    marker.dataset.step = String(step);
    els.stepHeader.appendChild(marker);
  }

  els.pianoRoll.textContent = "";
  pitches.forEach((pitch) => {
    const row = document.createElement("div");
    row.className = "roll-row";
    row.style.gridTemplateColumns = gridColumns;

    const label = document.createElement("div");
    label.className = "pitch-label";
    label.textContent = pitch;
    row.appendChild(label);

    for (let step = 0; step < state.stepCount; step += 1) {
      const cell = document.createElement("button");
      cell.className = "grid-cell";
      cell.type = "button";
      cell.dataset.step = String(step);
      cell.dataset.pitch = pitch;
      cell.style.setProperty("--layer-color", layer.color);
      cell.setAttribute("aria-label", `${pitch}, adım ${step + 1}`);
      if (layer.notes.some((note) => note.pitch === pitch && note.start === step)) {
        cell.classList.add("active");
      }
      cell.addEventListener("click", () => toggleNote(pitch, step));
      row.appendChild(cell);
    }

    els.pianoRoll.appendChild(row);
  });
}

function setSelectedButton(container, selector, value) {
  container.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset[selector] === String(value));
  });
}

function pitchToFrequency(pitch) {
  const match = /^([A-G])(#|b)?(\d)$/.exec(pitch);
  if (!match) return 440;
  const [, letter, accidental, octaveText] = match;
  const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let midi = (Number(octaveText) + 1) * 12 + semitones[letter];
  if (accidental === "#") midi += 1;
  if (accidental === "b") midi -= 1;
  return 440 * 2 ** ((midi - 69) / 12);
}

function getAudioContext() {
  if (!state.audioContext) {
    state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return state.audioContext;
}

function ensureMasterGain(context) {
  if (!state.masterGainNode) {
    state.masterGainNode = context.createGain();
    state.masterGainNode.connect(context.destination);
  }
  state.masterGainNode.gain.setTargetAtTime(state.masterVolume, context.currentTime, 0.01);
  return state.masterGainNode;
}

function removeVoice(voice) {
  state.activeVoices = state.activeVoices.filter((item) => item !== voice);
}

function scheduleNote(context, destination, layer, note, noteStart, stepSeconds) {
  const noteSeconds = Math.max(0.05, (layer.noteDuration ?? 0.5) * stepSeconds * 2);
  const decay = layer.decay ?? 0.35;
  const attack = Math.max(0.005, Math.min(layer.attack ?? 0.03, noteSeconds));
  const stopAt = noteStart + noteSeconds + decay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const filter = context.createBiquadFilter();
  const panner = typeof context.createStereoPanner === "function" ? context.createStereoPanner() : null;
  const voice = { oscillator, gain, filter, panner, layerId: layer.id, velocity: note.velocity };

  oscillator.type = layer.waveform || instrumentPresets[layer.instrument]?.waveform || "triangle";
  oscillator.frequency.setValueAtTime(pitchToFrequency(note.pitch) * 2 ** Number(layer.octave || 0), noteStart);
  oscillator.detune.setValueAtTime(Number(layer.detune || 0), noteStart);
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Number(layer.filter || 5200), noteStart);
  filter.Q.setValueAtTime(Number(layer.resonance || 0), noteStart);
  gain.gain.setValueAtTime(0.0001, noteStart);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, layer.volume * note.velocity), noteStart + attack);
  gain.gain.setValueAtTime(Math.max(0.0001, layer.volume * note.velocity), noteStart + Math.max(attack, noteSeconds * 0.55));
  gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

  oscillator.connect(filter);
  filter.connect(gain);
  if (panner) {
    panner.pan.setValueAtTime(layer.pan, noteStart);
    gain.connect(panner);
    panner.connect(destination);
  } else {
    gain.connect(destination);
  }

  oscillator.addEventListener("ended", () => removeVoice(voice), { once: true });
  oscillator.start(noteStart);
  oscillator.stop(stopAt + 0.02);
  state.activeVoices.push(voice);
}

function refreshActiveAudio() {
  const context = state.audioContext;
  if (!context) return;
  const now = context.currentTime;
  if (state.masterGainNode) state.masterGainNode.gain.setTargetAtTime(state.masterVolume, now, 0.01);
  const hasSolo = state.layers.some((layer) => layer.solo);
  state.activeVoices.forEach((voice) => {
    const layer = state.layers.find((item) => item.id === voice.layerId);
    if (!layer) return;
    const audible = !layer.muted && (!hasSolo || layer.solo);
    voice.oscillator.type = layer.waveform || "triangle";
    voice.oscillator.detune.setTargetAtTime(Number(layer.detune || 0), now, 0.01);
    voice.filter.frequency.setTargetAtTime(Number(layer.filter || 5200), now, 0.01);
    voice.filter.Q.setTargetAtTime(Number(layer.resonance || 0), now, 0.01);
    if (voice.panner) voice.panner.pan.setTargetAtTime(Number(layer.pan || 0), now, 0.01);
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(audible ? Math.max(0.0001, layer.volume * voice.velocity) : 0.0001, now, 0.015);
  });
}

function scheduleStep(step, when) {
  const context = state.audioContext;
  if (!context || !state.masterGainNode) return;
  const stepSeconds = 60 / clampTempo(Number(els.tempoInput.value)) / 2;
  const hasSolo = state.layers.some((layer) => layer.solo);
  state.layers
    .filter((layer) => !layer.muted && (!hasSolo || layer.solo))
    .forEach((layer) => {
      layer.notes
        .filter((note) => note.start === step)
        .forEach((note) => scheduleNote(context, state.masterGainNode, layer, note, when, stepSeconds));
    });

  const delay = Math.max(0, (when - context.currentTime) * 1000);
  const timer = window.setTimeout(() => {
    if (state.isPlaying) highlightStep(step);
    state.playheadTimers = state.playheadTimers.filter((item) => item !== timer);
  }, delay);
  state.playheadTimers.push(timer);
}

function schedulerTick() {
  if (!state.isPlaying || !state.audioContext) return;
  const lookAheadSeconds = 0.08;
  while (state.nextStepTime < state.audioContext.currentTime + lookAheadSeconds) {
    scheduleStep(state.currentStep, state.nextStepTime);
    const baseStep = 60 / clampTempo(Number(els.tempoInput.value)) / 2;
    const swingFactor = state.currentStep % 2 === 0 ? state.swing : -state.swing;
    state.nextStepTime += baseStep * (1 + swingFactor);
    state.currentStep += 1;

    if (state.currentStep >= state.stepCount) {
      if (els.loopButton.classList.contains("active")) {
        state.currentStep = 0;
      } else {
        const delay = Math.max(0, (state.nextStepTime - state.audioContext.currentTime) * 1000);
        state.loopTimer = window.setTimeout(() => stop(), delay);
        window.clearInterval(state.schedulerTimer);
        state.schedulerTimer = null;
        return;
      }
    }
  }
}

async function previewNote(layer, pitch) {
  const context = getAudioContext();
  await context.resume();
  const master = ensureMasterGain(context);
  scheduleNote(context, master, layer, { pitch, velocity: 0.82 }, context.currentTime + 0.01, 0.25);
}

async function play() {
  stop(false);
  if (!state.layers.some((layer) => layer.notes.length)) return;

  const context = getAudioContext();
  await context.resume();
  els.tempoInput.value = String(clampTempo(Number(els.tempoInput.value)));
  ensureMasterGain(context);
  persist();

  state.isPlaying = true;
  state.currentStep = 0;
  state.nextStepTime = context.currentTime + 0.05;
  els.playButton.textContent = "▶ Yeniden";
  schedulerTick();
  state.schedulerTimer = window.setInterval(schedulerTick, 25);
}

function highlightStep(step) {
  document.querySelectorAll(".grid-cell.playing").forEach((cell) => cell.classList.remove("playing"));
  document.querySelectorAll(`.grid-cell[data-step="${step}"]`).forEach((cell) => cell.classList.add("playing"));
}

function clearPlayhead() {
  state.playheadTimers.forEach((timer) => window.clearTimeout(timer));
  state.playheadTimers = [];
  document.querySelectorAll(".grid-cell.playing").forEach((cell) => cell.classList.remove("playing"));
}

function stop(resetButton = true) {
  state.isPlaying = false;
  window.clearInterval(state.schedulerTimer);
  window.clearTimeout(state.loopTimer);
  state.schedulerTimer = null;
  state.loopTimer = null;
  clearPlayhead();
  state.activeVoices.forEach((voice) => {
    try { voice.oscillator.stop(); } catch { /* already stopped */ }
  });
  state.activeVoices = [];
  if (resetButton) els.playButton.textContent = "▶ Oynat";
}

function clampTempo(value) {
  return Math.min(240, Math.max(40, Number.isFinite(value) ? value : 120));
}

function changeTempo(amount) {
  els.tempoInput.value = String(clampTempo(Number(els.tempoInput.value) + amount));
  persist();
}

function setStepCount(value) {
  recordHistory();
  state.stepCount = Math.min(128, Math.max(4, Math.round(Number(value) || 16)));
  els.customStepInput.value = String(state.stepCount);
  stop();
  persist();
  renderGrid();
}

function persist() {
  localStorage.setItem("caya-sound-project-v2", JSON.stringify({
    layers: state.layers,
    activeLayerId: state.activeLayerId,
    tempo: clampTempo(Number(els.tempoInput.value)),
    loop: els.loopButton.classList.contains("active"),
    stepCount: state.stepCount,
    swing: state.swing,
    masterVolume: state.masterVolume,
  }));
  els.saveStatus.textContent = "Otomatik kaydedildi ✓";
  window.clearTimeout(persist.statusTimer);
  persist.statusTimer = window.setTimeout(() => {
    els.saveStatus.textContent = "Değişiklikler otomatik kaydedilir.";
  }, 1200);
}

function loadProject() {
  const raw = localStorage.getItem("caya-sound-project-v2");
  if (!raw) {
    createLayer({ name: "Melodi", instrument: "softKeys" });
    return;
  }

  try {
    const project = JSON.parse(raw);
    state.layers = Array.isArray(project.layers)
      ? project.layers.map((layer) => {
          const instrument = legacyInstrumentMap[layer.instrument] || layer.instrument || "softKeys";
          const preset = instrumentPresets[instrument] || instrumentPresets.softKeys;
          return {
            ...layer,
            instrument,
            decay: layer.decay ?? layer.notes?.[0]?.decay ?? preset.decay,
            noteDuration: layer.noteDuration ?? layer.notes?.[0]?.duration ?? 0.5,
            attack: layer.attack ?? preset.attack,
            filter: layer.filter ?? preset.filter,
            resonance: layer.resonance ?? preset.resonance,
            detune: layer.detune ?? preset.detune,
            octave: layer.octave ?? preset.octave,
            waveform: layer.waveform || preset.waveform,
          };
        })
      : [];
    state.activeLayerId = state.layers.some((layer) => layer.id === project.activeLayerId)
      ? project.activeLayerId
      : state.layers[0]?.id || null;
    els.tempoInput.value = String(clampTempo(Number(project.tempo)));
    state.stepCount = Math.min(128, Math.max(4, Math.round(Number(project.stepCount) || 16)));
    state.swing = Math.min(0.65, Math.max(0, Number(project.swing) || 0));
    state.masterVolume = Math.min(1, Math.max(0, Number(project.masterVolume ?? 0.82)));
    syncTransportControls();
    els.loopButton.classList.toggle("active", project.loop !== false);
    els.loopButton.setAttribute("aria-pressed", String(project.loop !== false));
    render();
  } catch {
    localStorage.removeItem("caya-sound-project-v2");
    createLayer({ name: "Melodi", instrument: "softKeys" });
  }
}

function clearProject() {
  recordHistory();
  stop();
  state.layers = [];
  state.activeLayerId = null;
  persist();
  render();
}

function clearActiveLayer() {
  const layer = getActiveLayer();
  if (!layer) return;
  recordHistory();
  layer.notes = [];
  persist();
  renderGrid();
  renderLayers();
}

function loadDemo() {
  stop();
  state.layers = [];
  const melody = createLayer({ name: "Melodi", instrument: "softKeys", color: colors[0] });
  melody.notes = [
    ["C4",0],["E4",2],["G4",4],["E4",6],["D4",8],["F4",10],["A4",12],["G4",14],
  ].map(([pitch,start]) => ({ id: uid("note"), pitch, start, duration: .5, velocity: .82, decay: .35 }));
  const bass = createLayer({ name: "Bas", instrument: "deepBass", color: colors[1], volume: .42 });
  bass.notes = [
    ["C4",0],["C4",4],["D4",8],["G4",12],
  ].map(([pitch,start]) => ({ id: uid("note"), pitch, start, duration: 1, velocity: .7, decay: .25 }));
  state.activeLayerId = melody.id;
  persist();
  render();
}

els.addLayerButton.addEventListener("click", () => createLayer());
els.emptyAddLayerButton.addEventListener("click", () => createLayer());
els.undoButton.addEventListener("click", undo);
els.redoButton.addEventListener("click", redo);
els.duplicateLayerButton.addEventListener("click", duplicateActiveLayer);
els.muteLayerButton.addEventListener("click", () => toggleLayerFlag("muted"));
els.soloLayerButton.addEventListener("click", () => toggleLayerFlag("solo"));
els.randomizeButton.addEventListener("click", randomizePattern);
els.shiftLeftButton.addEventListener("click", () => shiftPattern(-1));
els.shiftRightButton.addEventListener("click", () => shiftPattern(1));
els.exportButton.addEventListener("click", exportProject);
els.importInput.addEventListener("change", (event) => importProject(event.target.files?.[0]));
els.swingInput.addEventListener("input", (event) => {
  state.swing = Number(event.target.value);
  syncTransportControls();
  persist();
});
els.masterVolumeInput.addEventListener("input", (event) => {
  state.masterVolume = Number(event.target.value);
  syncTransportControls();
  refreshActiveAudio();
  persist();
});
document.addEventListener("keydown", (event) => {
  const modifier = event.ctrlKey || event.metaKey;
  if (!modifier) return;
  if (event.key.toLowerCase() === "z") {
    event.preventDefault();
    event.shiftKey ? redo() : undo();
  } else if (event.key.toLowerCase() === "y") {
    event.preventDefault();
    redo();
  }
});
els.deleteLayerButton.addEventListener("click", deleteLayer);
els.clearLayerButton.addEventListener("click", clearActiveLayer);
els.clearButton.addEventListener("click", clearProject);
els.demoButton.addEventListener("click", loadDemo);
els.playButton.addEventListener("click", play);
els.stopButton.addEventListener("click", () => stop());
els.tempoDownButton.addEventListener("click", () => changeTempo(-5));
els.tempoUpButton.addEventListener("click", () => changeTempo(5));
els.tempoInput.addEventListener("change", () => {
  els.tempoInput.value = String(clampTempo(Number(els.tempoInput.value)));
  persist();
});
els.loopButton.addEventListener("click", () => {
  const active = !els.loopButton.classList.contains("active");
  els.loopButton.classList.toggle("active", active);
  els.loopButton.setAttribute("aria-pressed", String(active));
  persist();
});
els.layerNameInput.addEventListener("input", (event) => updateLayer("name", event.target.value || "Adsız katman"));
els.instrumentInput.addEventListener("change", (event) => applyInstrumentPreset(event.target.value));
els.volumeInput.addEventListener("input", (event) => updateLayer("volume", Number(event.target.value)));
els.panInput.addEventListener("input", (event) => updateLayer("pan", Number(event.target.value)));
els.attackInput.addEventListener("input", (event) => updateLayer("attack", Number(event.target.value)));
els.filterInput.addEventListener("input", (event) => updateLayer("filter", Number(event.target.value)));
els.resonanceInput.addEventListener("input", (event) => updateLayer("resonance", Number(event.target.value)));
els.detuneInput.addEventListener("input", (event) => updateLayer("detune", Number(event.target.value)));
els.octaveInput.addEventListener("change", (event) => updateLayer("octave", Number(event.target.value)));
els.waveformInput.addEventListener("change", (event) => updateLayer("waveform", event.target.value));
els.durationButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-duration]");
  if (!button) return;
  const layer = getActiveLayer();
  if (!layer) return;
  layer.noteDuration = Number(button.dataset.duration);
  setSelectedButton(els.durationButtons, "duration", layer.noteDuration);
  persist();
});
els.decayButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-decay]");
  if (!button) return;
  const layer = getActiveLayer();
  if (!layer) return;
  layer.decay = Number(button.dataset.decay);
  setSelectedButton(els.decayButtons, "decay", layer.decay);
  persist();
});
els.lengthButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-steps]");
  if (!button) return;
  setStepCount(button.dataset.steps);
});
els.applyCustomStepButton.addEventListener("click", () => setStepCount(els.customStepInput.value));
els.customStepInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") setStepCount(els.customStepInput.value);
});

loadProject();
