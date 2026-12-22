# ToMother 🧬

An atmospheric, minimalist browser arcade runner built with vanilla HTML5 Canvas, CSS3, and JavaScript. Guide your character through a dynamic pastel cellular stream, dodge red blood cells, and collect golden fructose drops to unleash Hyperactivation mode.

🎮 **[Play Live on GitHub Pages](https://github.io)**

---

## ✨ Key Features

- **Cross-Platform Adaptive Gameplay:**
  - **Desktop Mode:** Classic horizontal side-scrolling runner (`W / S` or `↑ / ↓`).
  - **Mobile Vertical Mode:** Automatically switches to a bottom-up portrait runner on smartphones with smooth relative touch-drag controls (`← / →`).
- **Hyperactivation & Fructose Drops:** Collect golden fructose drops to activate a 6.5-second golden aura, smash through red blood cells, and build escalating combo multipliers (`+50`, `+75`, `+100`...).
- **Procedural Web Audio Soundtrack:** Built-in zero-dependency sound synthesizer generating dynamic chord progressions, ambient melodies, combo SFX, and level-up chimes.
- **Progressive Difficulty & Anti-Camping:** Speed and cell spawn density scale smoothly across levels, while smart anti-camping logic keeps players on the move.
- **Bilingual UI (EN / RU):** Instant switching between English and Russian with local high-score persistence.

---

## 🕹️ Controls

| Platform    | Movement                | Pause                 |
| :---------- | :---------------------- | :-------------------- |
| **Desktop** | `W / S` or `↑ / ↓`      | `Esc` or `P`          |
| **Mobile**  | Touch & Drag left/right | On-screen `❚❚` button |

---

## 🛠️ Tech Stack

- **HTML5 Canvas** (`requestAnimationFrame` with frame-rate independent `deltaTime` physics)
- **CSS3** (`ResizeObserver`, dynamic viewport units, pastel glassmorphism UI)
- **Vanilla JavaScript (ES6+)** (IIFE closure encapsulation, Web Audio API synthesizer, `localStorage`)

---

## 📦 Local Setup

1. Clone the repository:
   ```bash
   git clone https://github.com
   ```
2. Open `index.html` in any modern browser (or launch with VS Code **Live Server**).
