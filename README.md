# ToMother 🧬

An atmospheric, minimalist browser arcade runner built with vanilla HTML5 Canvas, CSS3, and JavaScript. Guide your character through a dynamic pastel cellular stream, dodge hostile blood cells, graze past danger for risk bonuses, collect golden fructose drops to unleash Hyperactivation mode, and compete on the global cloud leaderboard.

🎮 **[Play Live on GitHub Pages](https://krchv.github.io/ToMother/)**

---

## 🆕 What's New

### v1.7 — Cloud Accounts, Top 10 Leaderboard & Fullscreen Mobile
- **Cloud Accounts (`Email + Password + Public Nickname`):** Secure registration and login powered by Supabase Auth, keeping player emails private while displaying custom nicknames on the leaderboard.
- **Global Top 10 Leaderboard:** Real-time high-score table (`🥇`, `🥈`, `🥉`) with automatic cloud score syncing after every run.
- **Fullscreen Mobile Experience:** Removed outer borders on smartphones (`100vw × 100dvh`) and compacted the top HUD so the pause button always fits cleanly.

### v1.6 — Platelet Walls & Progressive Level Unlocks
- **Platelet Walls (Level 4+):** Star-shaped golden-peach platelet clusters forming a barrier with a narrow gap — thread the needle for double `+50 Risk!` bonuses.
- **Progressive Enemy Unlocks:** Enemies now unlock gradually from Level 1 to Level 5 instead of appearing all at once.

### v1.5 — Risk & Reward Mechanics
- **`+50 Risk!` Near-Miss Bonus:** Graze dangerously close to enemy cells without colliding to earn instant `+50` bonus points and spark effects.
- **New Cellular Enemies:** Introduced tracking Leukocyte Hunters and pulsing Coral Wave cells.

---

## ✨ Key Features

- **Cross-Platform Adaptive Gameplay:**
  - **Desktop Mode:** Classic horizontal side-scrolling runner (`W / S` or `↑ / ↓`).
  - **Mobile Vertical Mode:** Fullscreen bottom-up portrait runner on smartphones with smooth relative touch-drag controls (`← / →`).
- **Risk & Reward (`+50 Risk!`):** Graze past incoming cells in a close call without colliding to earn instant `+50` risk bonus points and spark effects.
- **Progressive Cellular Threats:**
  - **Level 1+ — Red Blood Cells (Erythrocytes):** Classic stream hazards moving straight through the flow (spawning in pairs from Level 2).
  - **Level 3+ — White Blood Cells (Leukocyte Hunters):** Light-purple immune cells that smoothly track your position.
  - **Level 4+ — Platelet Walls:** Star-shaped golden-peach platelet clusters forming a barrier with a narrow gap — thread the needle for double `+50 Risk!` bonuses.
  - **Level 5+ — Pulsing Wave Cells:** Coral cells that pulse in size and weave in wide zigzags.
- **Hyperactivation & Fructose Drops:** Collect golden fructose drops to activate a 6.5-second golden aura, smash through any obstacle, and build escalating combo multipliers (`+50`, `+75`, `+100`...).
- **Cloud Profiles & Top 10 Leaderboard:** Register an account to save your personal best in the cloud and climb the global Top 10 rankings.
- **Procedural Web Audio Soundtrack:** Built-in zero-dependency sound synthesizer generating dynamic chord progressions, ambient melodies, risk chimes, combo SFX, and level-up fanfares.
- **Bilingual UI (EN / RU):** Instant switching between English and Russian.

---

## 🕹️ Controls

| Platform | Movement | Pause |
| :--- | :--- | :--- |
| **Desktop** | `W / S` or `↑ / ↓` | `Esc` or `P` |
| **Mobile** | Touch & Drag left/right | On-screen `❚❚` button |

---

## 🛠️ Tech Stack

- **HTML5 Canvas** (`requestAnimationFrame` with frame-rate independent `deltaTime` physics)
- **CSS3** (`ResizeObserver`, dynamic viewport units `100dvh`, pastel glassmorphism UI)
- **Vanilla JavaScript (ES6+)** (IIFE closure encapsulation, Web Audio API synthesizer, Fetch REST client)
- **Supabase** (PostgreSQL database, Row Level Security, Email/Password Auth)

---

## 📦 Local Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/krchv/ToMother
   ```
2. Open `index.html` in any modern browser (or launch with VS Code **Live Server**).
