# Crema

Crema is a local-business prospecting site using the 2GIS catalog. The React interface includes a procedural 3D jungle scene, search filters, and a browser-local saved list.

## Run locally

Use Node.js 22.12 or newer and pnpm.

```powershell
pnpm install --frozen-lockfile
pnpm run dev
```

Add the 2GIS key to the local `crema-settings.txt` file as `DGIS_KEY=your_key`. Keep that file private. It is ignored by Git.

## Deploy on Render

The included `render.yaml` configures one Node web service. Add `DGIS_KEY` as a private environment variable in Render before deployment.
