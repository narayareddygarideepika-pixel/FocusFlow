"use strict";

/* ============================================================
   FocusFlow – vanilla JavaScript
   ============================================================ */

// ---------- Settings ----------
const STORAGE_KEYS = {
  theme: "focusflow-theme",
  task: "focusflow-task",
  duration: "focusflow-duration",
  stats: "focusflow-stats",
};

// Circle length: 2 * PI * radius (radius is 90 in index.html)
const RING_LENGTH = 2 * Math.PI * 90;

// ---------- Page elements ----------
const timeDisplay = document.getElementById("time-display");
const statusText = document.getElementById("status");
const ringProgress = document.getElementById("ring-progress");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");
const taskInput = document.getElementById("task-input");
const durationSelect = document.getElementById("duration-select");
const themeToggle = document.getElementById("theme-toggle");
const statSessions = document.getElementById("stat-sessions");
const statMinutes = document.getElementById("stat-minutes");
const sessionList = document.getElementById("session-list");
const emptyMessage = document.getElementById("empty-message");
const completionMessage = document.getElementById("completion");

// ---------- Timer state ----------
let totalSeconds = 25 * 60;     // length of one session
let remainingSeconds = 25 * 60; // time left
let isRunning = false;          // true while counting down
let hasStarted = false;         // true once started (stays true while paused)
let endTime = 0;                // timestamp when the timer should hit 0
let intervalId = null;

// ---------- localStorage helpers (safe if storage is blocked) ----------
function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    /* storage unavailable – the app still works, it just won't remember */
  }
}

// ---------- Daily statistics ----------
function getTodayKey() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

function loadStats() {
  const empty = { date: getTodayKey(), sessions: 0, minutes: 0, log: [] };
  try {
    const saved = JSON.parse(readStorage(STORAGE_KEYS.stats, "null"));
    // Only keep saved stats if they are from today; otherwise start fresh
    if (saved && saved.date === getTodayKey() && Array.isArray(saved.log)) {
      // Keep only well-formed history entries, then rebuild the totals from them
      const log = saved.log.filter(function (entry) {
        return entry && typeof entry.task === "string" && Number.isFinite(entry.minutes);
      });
      return {
        date: saved.date,
        sessions: log.length,
        minutes: log.reduce(function (sum, entry) { return sum + entry.minutes; }, 0),
        log: log,
      };
    }
  } catch (error) {
    /* corrupted data – fall through to empty stats */
  }
  return empty;
}

let stats = loadStats();

function saveStats() {
  writeStorage(STORAGE_KEYS.stats, JSON.stringify(stats));
}

function renderStats() {
  statSessions.textContent = stats.sessions;
  statMinutes.textContent = stats.minutes;

  sessionList.innerHTML = "";
  // Newest session first
  stats.log.slice().reverse().forEach(function (entry) {
    const li = document.createElement("li");

    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = entry.task; // textContent keeps user input safe

    const time = document.createElement("span");
    time.className = "task-time";
    time.textContent = entry.minutes + " min" + (entry.finishedAt ? " · " + entry.finishedAt : "");

    li.append(name, time);
    sessionList.appendChild(li);
  });

  emptyMessage.hidden = stats.log.length > 0;
}

// ---------- Display ----------
function formatTime(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return m + ":" + s;
}

function render() {
  timeDisplay.textContent = formatTime(remainingSeconds);

  // Ring empties as time runs out
  const fraction = Math.min(1, Math.max(0, remainingSeconds / totalSeconds));
  ringProgress.style.strokeDashoffset = RING_LENGTH * (1 - fraction);

  // Browser tab title shows the countdown
  document.title = isRunning
    ? formatTime(remainingSeconds) + " – FocusFlow"
    : "FocusFlow – Smart Focus Timer";

  // Button label depends on the current state
  if (isRunning) {
    startBtn.textContent = "Pause";
  } else if (hasStarted) {
    startBtn.textContent = "Resume";
  } else {
    startBtn.textContent = "Start";
  }

  // Can't change the length in the middle of a session
  durationSelect.disabled = hasStarted;
}

function setStatus(message) {
  statusText.textContent = message;
}

// ---------- Timer controls ----------
function secondsLeft() {
  // Based on the clock, so it stays accurate even if the tab is in the background.
  // Capped at the session length in case the computer's clock is moved backwards.
  const left = Math.ceil((endTime - Date.now()) / 1000);
  return Math.min(totalSeconds, Math.max(0, left));
}

function tick() {
  remainingSeconds = secondsLeft();
  render();
  if (remainingSeconds === 0) {
    completeSession();
  }
}

function startTimer() {
  // Safety: never allow two timers to run at the same time
  if (isRunning) return;
  clearInterval(intervalId);
  completionMessage.hidden = true;
  // If the last session just finished, begin a new one
  if (remainingSeconds <= 0) {
    remainingSeconds = totalSeconds;
  }
  endTime = Date.now() + remainingSeconds * 1000;
  isRunning = true;
  hasStarted = true;
  intervalId = setInterval(tick, 250);
  setStatus("Focusing…");
  render();
}

function pauseTimer() {
  clearInterval(intervalId);
  remainingSeconds = secondsLeft();
  if (remainingSeconds === 0) {
    completeSession(); // time ran out at the same moment – count it, don't pause at 00:00
    return;
  }
  isRunning = false;
  setStatus("Paused");
  render();
}

function resetTimer() {
  clearInterval(intervalId);
  completionMessage.hidden = true;
  isRunning = false;
  hasStarted = false;
  remainingSeconds = totalSeconds;
  setStatus("Ready to focus");
  render();
}

function completeSession() {
  clearInterval(intervalId);
  isRunning = false;
  hasStarted = false;

  // If the date changed while the app was open, start a new day
  if (stats.date !== getTodayKey()) {
    stats = { date: getTodayKey(), sessions: 0, minutes: 0, log: [] };
  }

  const minutes = totalSeconds / 60;
  stats.sessions += 1;
  stats.minutes += minutes;
  stats.log.push({
    task: taskInput.value.trim() || "Untitled session",
    minutes: minutes,
    finishedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  });
  saveStats();
  renderStats();

  setStatus("Session complete");
  completionMessage.textContent =
    "🎉 Session complete! You focused for " + minutes + " minutes. Press Start for another.";
  completionMessage.hidden = false;
  render();
}

// ---------- Light / dark mode ----------
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const isDark = theme === "dark";
  themeToggle.textContent = isDark ? "☀️" : "🌙";
  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );
}

function initTheme() {
  const saved = readStorage(STORAGE_KEYS.theme, null);
  if (saved === "light" || saved === "dark") {
    applyTheme(saved);
  } else {
    // First visit: follow the system setting
    const prefersDark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light");
  }
}

// ---------- Event listeners ----------
startBtn.addEventListener("click", function () {
  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
});

resetBtn.addEventListener("click", resetTimer);

taskInput.addEventListener("input", function () {
  writeStorage(STORAGE_KEYS.task, taskInput.value);
});

durationSelect.addEventListener("change", function () {
  totalSeconds = Number(durationSelect.value) * 60;
  remainingSeconds = totalSeconds;
  writeStorage(STORAGE_KEYS.duration, durationSelect.value);
  render();
});

themeToggle.addEventListener("click", function () {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  writeStorage(STORAGE_KEYS.theme, next);
});

// ---------- Start-up ----------
function init() {
  ringProgress.style.strokeDasharray = RING_LENGTH;

  initTheme();

  taskInput.value = readStorage(STORAGE_KEYS.task, "");

  const savedDuration = readStorage(STORAGE_KEYS.duration, "25");
  const validOption = Array.from(durationSelect.options).some(function (o) {
    return o.value === savedDuration;
  });
  durationSelect.value = validOption ? savedDuration : "25";
  totalSeconds = Number(durationSelect.value) * 60;
  remainingSeconds = totalSeconds;

  renderStats();
  render();
}

init();
