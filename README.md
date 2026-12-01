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

Run `npm run dev` and open http://localhost:5173/. Run `npm run build` for the production output.

Three.js renders seven connected environments behind the semantic React content: arrival, corridor, workspace, motorcycle reveal, fictional closed-city circuit, gallery and rooftop. The camera and staged character animation follow native scroll, with a brief opening walk, idle motion, and a chase camera during the circuit. The WebGL world has text-free architecture, generated stone materials, and adaptive desktop planar reflections. Reduced-motion mode freezes the world. The CSS scene and character poster remain available without WebGL.

The source `ts.mp4` is H.264/AAC, 720 ? 1280 at 24 fps, approximately 10 seconds long. Its front, profile and rear views informed a procedural articulated actor. The facial texture samples the supplied front-view image and follows a 3D head; the geometry, hairstyle, limbs, clothing and helmet are approximations. No turntable video plays in the foreground.

The actor uses joint targets for walking, reaching, mounting, riding and dismounting. The motorcycle uses a shared route, wheel roll derived from distance, and procedural steering, lean and suspension. The optional English introduction reads the existing script through a compatible installed local system voice. Speech boundaries drive an approximate mouth-opening envelope; there is no calibrated phoneme-to-viseme mapping or cloned personal voice.

### Adding future character assets

1. Export an identity-matching rigged character as `public/assets/models/ts-character.glb` with a neutral stance, root origin at the feet and scale in meters. Name baked clips `Idle`, `Walk`, `Turn`, `Sit`, `Mount`, `Ride` and `Dismount` according to what is available. Include separately authored motorcycle mount and ride poses aligned to the motorcycle's attachment points.
2. In a separate module under `src/cinema/`, import `GLTFLoader` from `three/addons/loaders/GLTFLoader.js` and call `loadAsync(asset('models/ts-character.glb'))` using the existing asset helper. For a rigged FBX, store it as `public/assets/models/ts-character.fbx`, import `FBXLoader` from `three/addons/loaders/FBXLoader.js` and call `loadAsync(asset('models/ts-character.fbx'))`. FBX often needs an explicit centimeter-to-meter scale correction.
3. Attach the loaded GLB scene or FBX group to the desired environment zone in `environment.ts`. Associate the rig with a Three.js `AnimationMixer` and select only verified clips by name. Update the mixer with the frame delta in `world.ts`, crossfade authored clips at scene boundaries, and sync root motion to the authored walking or motorcycle path. Keep the procedural actor or poster visible until the alternative model finishes loading. For spoken animation, supply a clean recording of the scripted English introduction and a synchronized viseme track or authored mouth-animation clip matched to the rig.
4. On disposal, stop the mixer actions, uncache the model root and dispose loaded geometry, materials and textures. Keep the existing poster fallback for asset errors and reduced-motion users.

The reveal and rooftop use the same procedural H2R-inspired motorcycle that travels through the circuit. Replacing the approximation with a licensed detailed model requires separately pivoted wheels, steering, suspension and rider attachment points. Authored character and vehicle clips would improve physical contact and realism. GravityVault remains the featured project. Its project-specific source and demo links activate once their verified URLs are supplied in `src/data/portfolio.ts`.
