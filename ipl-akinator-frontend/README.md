# STUMPMIND AI — Frontend

Futuristic, cinematic React frontend for the IPL Player Akinator AI game.

## Stack
- **React 18** + **Vite**
- **Tailwind CSS** — custom dark theme, glassmorphism utilities
- **Framer Motion** — all animations, transitions, scroll effects
- Custom particle system (canvas)
- Custom cursor

## Project Structure
```
src/
├── components/
│   ├── sections/
│   │   ├── LoadingScreen.jsx   # Cinematic boot sequence
│   │   ├── Navbar.jsx          # Fixed nav with scroll behaviour
│   │   ├── HeroSection.jsx     # Hero + video placeholder
│   │   ├── EngineSection.jsx   # 5 AI engine cards
│   │   ├── HowItWorksSection.jsx  # Animated 4-step flow
│   │   ├── GameSection.jsx     # LIVE game UI ← hooks to backend
│   │   ├── StatsSection.jsx    # Pulls from GET /api/stats
│   │   ├── FinalCTA.jsx        # Final call to action
│   │   └── Footer.jsx
│   └── ui/
│       └── ParticleSystem.jsx  # Canvas particle background
├── hooks/
│   ├── useGame.js    # All game state + API calls
│   └── useCursor.js  # Custom cursor logic
├── utils/
│   └── api.js        # All API endpoint wrappers
├── App.jsx
├── main.jsx
└── index.css         # Tailwind + custom CSS utilities
```

## Setup
```bash
npm install
npm run dev     # runs at http://localhost:5173
```

Make sure the backend is running at `http://localhost:3000` before starting.

## Adding Videos

### Hero video
In `src/components/sections/HeroSection.jsx`, find the comment block and replace:
```jsx
<video
  src="/videos/hero-reel.mp4"
  autoPlay muted loop playsInline
  className="w-full h-full object-cover"
/>
```

### Final CTA video  
In `src/components/sections/FinalCTA.jsx`, same pattern:
```jsx
<video src="/videos/stadium-night.mp4" autoPlay muted loop playsInline className="absolute inset-0 w-full h-full object-cover" />
```

Place video files in `/public/videos/`.

## Backend API Endpoints Used
| Endpoint | When |
|---|---|
| `POST /api/game/start` | User hits "Start" button |
| `POST /api/game/answer` | User selects Yes/No/Maybe/Don't Know |
| `POST /api/game/feedback` | User confirms if AI guess was correct |
| `GET /api/stats` | StatsSection mounts (live numbers) |
| `GET /api/health` | Optional health check |
