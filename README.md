# FocusFlow – Smart Focus Timer

A simple, clean focus timer built with only HTML, CSS, and vanilla JavaScript. No frameworks, no build step, no dependencies.

## Features

- Countdown timer with **Start / Pause / Resume** and **Reset**
- Circular progress ring that empties as time runs out
- Session length choice: 15, 25, 45, or 60 minutes
- Task input ("What are you working on?"), remembered between visits
- Daily statistics: sessions completed, minutes focused, and a list of today's sessions (resets automatically each new day)
- Light / dark mode (follows your system on first visit, then remembers your choice)
- Everything is saved in `localStorage`, so your task, session length, theme, and today's stats survive a page refresh
- Responsive layout that works on phones and desktops

## Project structure

```
focusflow/
├── index.html   – page structure
├── style.css    – styling, light/dark themes, layout
├── script.js    – timer logic, statistics, localStorage, theme toggle
└── README.md    – this file
```

## How to run in VS Code with Live Server

1. **Install VS Code** from https://code.visualstudio.com if you don't have it.
2. **Install the Live Server extension**:
   - Open the Extensions panel (`Ctrl+Shift+X`, or `Cmd+Shift+X` on Mac).
   - Search for **Live Server** (by Ritwick Dey) and click **Install**.
3. **Open the project folder**: go to `File → Open Folder…` and choose the `focusflow` folder.
4. **Start the server**: right-click `index.html` in the Explorer panel and choose **Open with Live Server**
   (or click **Go Live** in the bottom-right status bar).
5. Your browser opens at `http://127.0.0.1:5500` (the port may differ). Any time you save a file, the page reloads automatically.
6. To stop the server, click the status bar item (it now says **Port: 5500**) or run `Live Server: Stop Live Server` from the Command Palette (`Ctrl+Shift+P`).

> You can also just double-click `index.html` to open it in a browser. Live Server is recommended because it reloads automatically while you edit.

## How to use

1. Type what you're working on (optional).
2. Pick a session length.
3. Press **Start**. Use **Pause** / **Resume** whenever you need a break.
4. **Reset** returns the timer to the full session length. An unfinished, reset session is not counted.
5. When the timer reaches 00:00, the session is added to today's statistics.
6. Use the 🌙 / ☀️ button to switch between dark and light mode.

## How it works (quick tour)

- **Timer:** when you press Start, the app stores the exact time the session should end and checks the clock several times per second. This keeps it accurate even if the browser tab is in the background.
- **Progress ring:** an SVG circle whose `stroke-dashoffset` is updated every tick to show how much time is left.
- **Statistics:** saved as one object in `localStorage` with today's date. If the saved date isn't today, the stats start fresh at 0.
- **Theme:** a `data-theme` attribute on `<html>` switches the CSS variables defined at the top of `style.css`.

## Customizing

- **Change session lengths:** edit the `<option>` values in `index.html` (values are in minutes).
- **Change colors:** edit the CSS variables at the top of `style.css` (`:root` for light, `[data-theme="dark"]` for dark).
- **Reset all saved data:** open your browser's DevTools → Application → Local Storage, and delete the keys starting with `focusflow-`.

## Troubleshooting

- **Nothing is remembered after refresh:** your browser may be blocking `localStorage` (private mode or strict privacy settings). The timer still works, but data won't be saved.
- **Live Server option is missing:** make sure the extension is installed and that you opened the *folder* (not just a single file) in VS Code.
