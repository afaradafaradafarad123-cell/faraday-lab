# Faraday Cage Wi-Fi Lab — Abdelrahman Hesham

An interactive 3D virtual lab: how does the number of aluminium-foil layers (0–6) wrapped around a Wi-Fi router's antenna affect the received signal strength (dBm) on a laptop 3 m away?

Next.js (App Router, static export) · React · TypeScript · Tailwind CSS · three / @react-three/fiber / drei / postprocessing · framer-motion · recharts.

## Develop

```bash
pnpm install
pnpm dev
```

## Project map

- `lib/model.ts` — documented attenuation model, presets, reference data
- `lib/i18n.ts` — typed Arabic (default, RTL) / English dictionary
- `lib/lab-store.tsx` — shared experiment state
- `components/Scene/*` — Room, Router, Foil, Laptop, Waves, CameraRig, Scene
- `components/{Gauge,LabTab,DataPanel,Guide,Learn,Logo,ModelDrawer}.tsx` — UI

## Deploy to GitHub Pages

1. Push this project to a GitHub repository (default branch `main`).
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow manually). `.github/workflows/deploy.yml` builds the static export into `out/` and deploys it.
4. The workflow sets `NEXT_PUBLIC_BASE_PATH` from `actions/configure-pages`, so the site works at `https://USERNAME.github.io/REPO/`.

To build locally for a project site:

```bash
NEXT_PUBLIC_BASE_PATH=/REPO pnpm build   # output in ./out
```

## Notes

The simulation is educational. Default coefficients are illustrative and editable in **Model settings**. The reference overlay (433 MHz, flat sheets, 30 cm) comes from the element14 RoadTest review “Foil Headwave Aluminium aTtenuator DevKit” and is a different setup, shown for comparison only.
