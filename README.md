# ToMother 🧬

An atmospheric, minimalist browser arcade runner built with vanilla HTML5 Canvas, CSS3, and JavaScript. Guide your character through a dynamic pastel cellular stream, dodge hostile blood cells, graze past danger for risk bonuses, and collect golden fructose drops to unleash Hyperactivation mode.

🎮 **[Play Live on GitHub Pages](https://github.io)**

---

## ✨ Key Features

- **Cross-Platform Adaptive Gameplay:**
  - **Desktop Mode:** Classic horizontal side-scrolling runner (`W / S` or `↑ / ↓`).
  - **Mobile Vertical Mode:** Automatically switches to a bottom-up portrait runner on smartphones with smooth relative touch-drag controls (`← / →`).
- **Risk & Reward (`+50 Risk!`):** Graze past incoming cells in a close call without colliding to earn instant `+50` risk bonus points and spark effects.
- **Diverse Cellular Threats:**
  - **Red Blood Cells (Erythrocytes):** Classic stream hazards moving straight through the flow.
  - **White Blood Cells (Leukocyte Hunters):** Light-purple immune cells appearing from Level 2 that smoothly track your position.
  - **Pulsing Wave Cells:** Coral cells appearing from Level 3 that pulse in size and weave in wide zigzags.
- **Hyperactivation & Fructose Drops:** Collect golden fructose drops to activate a 6.5-second golden aura, smash through any enemy cell, and build escalating combo multipliers (`+50`, `+75`, `+100`...).
- **Procedural Web Audio Soundtrack:** Built-in zero-dependency sound synthesizer generating dynamic chord progressions, ambient melodies, risk chimes, combo SFX, and level-up fanfares.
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
