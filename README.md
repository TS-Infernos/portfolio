# TS-Infernos portfolio

Tamilselvan S’s developer portfolio, built with React, TypeScript, Vite, Tailwind CSS, Motion, and Lucide. Profile content is in `src/data/portfolio.ts` and theme tokens are in `src/styles/tokens.css`.

## Run locally

Use Node.js 22.12 or later.

```powershell
npm ci
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`.

## Add or replace assets

| Asset | Path |
| --- | --- |
| Portrait | `public/assets/images/profile/photo.jpg` |
| Transparent hero portrait | `public/assets/images/profile/portrait-cutout.png` |
| Resume | `public/assets/documents/Tamilselvan_Resume.pdf` |
| GravityVault screenshots | `public/assets/images/projects/gravityvault/` |
| Certificate images | `public/assets/images/certificates/` |
| St. Joseph’s College logo | `public/assets/images/education/st-josephs-logo.png` |
| A.V.C. College logo | `public/assets/images/education/avc-college-logo.png` |

Drop as many images as you like into each gallery folder. For example, use `pic1.jpg`, `pic2.png`, and `pic3.webp` for GravityVault, and `certificate1.jpg`, `certificate2.png`, and so on for certificates. Both galleries accept JPG, JPEG, PNG, WebP, AVIF, and GIF. Filenames sort in natural order, so `pic2` appears before `pic10`. Descriptive names like `private-dashboard.webp` produce descriptive preview labels. No component changes are needed.

To attach an image to an existing certificate entry, use one of these filenames:

- `data-analysis.webp`
- `pc-troubleshooting.webp`
- `english-typewriting.webp`
- `tamil-typewriting.webp`

The dev server detects new and removed files. For a deployed version, build and publish the updated `dist/` after adding assets. Set `project.source` and `project.demo` in `src/data/portfolio.ts` when the exact repository and demo URLs are available.

## Contact

By default, the form validates the fields and opens an email draft addressed to Tamilselvan. The visitor sends it from their own email app.

For direct delivery, copy `.env.example` to `.env.local` and set `VITE_CONTACT_ENDPOINT` to your HTTPS contact endpoint. It receives a JSON POST with `name`, `email`, `subject`, and `message`. The form shows success only on a successful HTTP response with JSON `{ "ok": true }`. Configure your backend to validate inputs, apply rate limits, allow the portfolio origin if cross-origin, and return that response only after accepting the email for delivery. Keep mail service credentials on the backend. Vite variables are public.

## Build and deploy

```powershell
npm run build
npm run preview
```

Set `VITE_SITE_URL` to the final HTTPS URL before building so that social previews use an absolute image URL. Deploy the contents of `dist/` to a static web host. Use the same build command whenever portfolio data, assets, or environment settings change.

## Cinematic background

Run `npm run dev` and open http://localhost:5173/. Use `npm run build` to create the production output.

The arrival plays the opening portion of the existing transparent `home-subject.webm` once while the page is at the top and then follows scroll. The workspace uses a seek-optimized derivative of `v2.mp4` at `public/assets/videos/workspace.mp4`. Its poster comes from that clip. Generated architectural stills provide the arrival and rooftop backdrops. The turntable `ts.mp4` remains character reference footage.

### Add compatible footage

Place MP4 H.264 clips into `public/assets/videos/` using these exact names. A matching WebP poster with the same base name is optional and recommended, especially for reduced-motion mode. Use frequent keyframes for smoother forward and reverse seeking.

| Filename | Chapter |
| --- | --- |
| `introduction.mp4` | Home |
| `walking.mp4` | About |
| `workspace.mp4` | Skills |
| `bike-reveal.mp4` | Experience |
| `bike-mount.mp4` | Dedicated mount passage |
| `riding.mp4` | Dedicated circuit passage |
| `rooftop.mp4` | Contact |

The site inventories assets automatically. Missing clips fall back to the architectural backdrop and missing mount/riding passages are omitted. Background videos are muted for autoplay and scroll seeking. An introduction clip with audio can also be played independently through the Introduction control.
