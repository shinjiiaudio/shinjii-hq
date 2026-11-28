# SHINJII HQ

A personal HUD for energy, plans, training, fuel and headspace — with XP, levels and skill trees.

```bash
npm install
npm run dev
```

## Structure

```
src/
  styles/tokens.css     design tokens (colours, glass, radii) + light theme
  styles/global.css     component classes (.glass, .hero, .btn, .dotbar, …)
  components/           primitives (Glass, Hero, DotBar, Switch, Segmented, DotDome),
                        Shell (tab bar, sidebar, backdrop), Sheet, Carousel, Icons
  screens/              Hud, Plan, PlanMonth, Body (Training + Fuel), Mind, Skills
  sheets/               Appearance settings, Fuel goal, Session complete, Level up
  state/                appearance (theme/accent/glow/motion/glass), game (XP, logs), ui (open sheet)
  lib/                  fuel maths (Mifflin-St Jeor), training split, skill trees, time helpers
```

Below 1024px the app uses the phone layout with a bottom tab bar; above it, the desktop sidebar layout.
All state is kept in `localStorage` (`hq.appearance`, `hq.game`). Profile → Your data downloads a JSON
backup, imports one, or resets everything (with a confirmation step).

The live build is published to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.
