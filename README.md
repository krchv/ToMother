# 🧬 ToMother

A minimalist 2D endless runner with a soft pastel aesthetic, built from scratch using **HTML5 Canvas**, **CSS3**, and **Vanilla JavaScript** with zero external game engines.

👉 **[Play Online in Browser](https://krchv.github.io/ToMother/)**

---

## 🎮 Gameplay Features
Navigate through a dense stream of red blood cells, survive as long as possible, and push your high score across escalating difficulty levels.

* **Smooth Fluid Physics:** Inertia-based vertical movement paired with a procedural sinusoidal tail animation.
* **Escalating Levels:** Speed and obstacle density scale progressively at **5,000**, **10,000**, **20,000**, **35,000** points, and beyond.
* **Fair & Consistent Balance:** Anti-camping mechanics prevent edge-hugging, while `deltaTime` normalization ensures identical speed across 60Hz and high-refresh-rate monitors.
* **Persistent High Scores:** Best runs are automatically saved locally via `localStorage`.

---

## 🕹️ Controls
* **Desktop:** `W` / `S` or `↑` / `↓` keys (or hold & drag with the left mouse button).
* **Mobile / Touch:** Touch and drag anywhere on the canvas.
* **Pause:** `Esc`, `P`, or the `❚❚` button in the top-right corner.

---

## 🛠️ Tech Stack
* **HTML5 Canvas** — 2D rendering, procedural shapes, and background particles.
* **CSS3** — Pastel UI overlays, `backdrop-filter` blur effects, and responsive layout.
* **Vanilla JavaScript (ES6+)** — `requestAnimationFrame` game loop with frame-rate independence.
