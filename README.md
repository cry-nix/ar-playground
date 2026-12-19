# AR Playground

AR Playground is a spatial game console for browsers. It combines a React + Vite launcher, a Three.js world preview, optional WebXR hit testing, a camera-composited fallback, a multiplayer room service, an optional WebRTC data-channel mesh, and placeable browser panels.

## Monorepo

- `apps/web`: React console, device lab, Three.js scene, spatial game HUD
- `packages/game-sdk`: game manifests, shared lifecycle, reducers, registry and tests
- `packages/spatial-browser`: safe URL validation and spatial browser-window state
- `server`: self-hostable WebSocket signaling, room state, host election and relay

## Requirements

- Node.js 20 or newer and npm
- A modern browser with WebGL
- HTTPS for mobile camera permissions, DeviceOrientation permission and WebXR (localhost is generally treated as a secure context for development)

## Local setup

```sh
npm install
npm run server
```

In a second terminal:

```sh
cp apps/web/.env.example apps/web/.env.local
npm run dev
```

Open the Vite URL printed in the terminal. The WebSocket service listens on port 8787 by default.

## Production build and tests

```sh
npm test
npm run build
```

GitHub Actions runs the test suite and Vite production build on pushes and pull requests targeting `main`.

## Self-hosting

The frontend is static output from `apps/web/dist`. Host it on an HTTPS static host. Run `server` as a separate Node service behind a reverse proxy that supports WebSocket upgrades. Configure `VITE_SIGNAL_URL=wss://your-domain.example/ws` in `apps/web/.env.local` before building. The server reads:

- `HOST` (default `0.0.0.0`)
- `PORT` (default `8787`)
- `ALLOWED_ORIGINS` (comma-separated browser origins; configure this for a public deployment)

The default room store is in-memory, so room state is lost on a server restart and does not replicate across multiple server processes. Add a persistent room-store adapter, such as Supabase, before deploying multi-instance or durable rooms. No Supabase credentials are required by this project.

## Hardware and spatial calibration

The Device Lab detects WebXR, orientation sensors, camera access, touch, pointer and secure-context availability. Simulated profiles are available for AR-full, Gyro-only, Touch-only and Virtual-room testing. Permissions are requested after a user action.

When immersive AR is supported, **Start AR** requests a WebXR immersive session with hit-test. A hit-test reticle appears over detected surfaces and the select action records a shared logical origin. When WebXR is missing, the Three.js scene can be viewed over an authorized live camera feed and the room can be calibrated manually. A printed/displayed QR anchor is also available: the marker encodes `ARPG:ANCHOR:0,0,0` and is scanned through the browser Barcode Detection API where supported. On devices without camera access, the virtual grid scene remains available.

A shared coordinate origin is room state, not guaranteed identical physical tracking. WebXR implementations, camera geometry and sensor calibration differ by device. The QR flow aligns a logical origin; it is not a full visual-inertial tracking or image-target SLAM system. If DeviceOrientation is unavailable or denied, pointer/touch drag, pinch-to-zoom and desktop WASD orbit controls remain available.

## Multiplayer protocol

Create a room or join by code or QR invite. The WebSocket service manages room membership, room snapshots, host-authoritative state, player presence, ping/pong latency probes, host migration and state recovery on reconnect. Clients send bounded action proposals to the room host; the host runs the GameSDK reducer and broadcasts the resulting authoritative snapshot. Non-host clients cannot publish full game-state snapshots. Room membership is limited to eight participants and incoming messages are rate- and payload-limited. The test suite includes an end-to-end WebSocket flow for join, action relay, state synchronization, anchor authority, and host migration.

The optional peer mesh uses WebRTC data channels for direct peer messages and the WebSocket server for offer/answer/ICE signaling. If direct peer connectivity fails (for example, because a network requires a TURN relay), WebSocket state relay remains available. The project currently uses a public STUN endpoint; configure a TURN service for broader production reachability.

The current server has no built-in identity provider. For public rooms, add authentication, abuse reporting, room expiry and a persistent state adapter. Configure `ALLOWED_ORIGINS` to your frontend origin(s); the empty default is intended for local development only.

## Game catalog and SDK

The shared GameSDK exposes a manifest registry, initial-state factory and reducer lifecycle for:

- **Mini Golf:** hole placement, aim/power shots, bank-shot metadata, moving-hazard state, turn-based or simultaneous ghost-ball state and stroke counts.
- **Arena Shooter:** cover placement, health/shields, dash/reload, projectile and hitscan event state, round timer.
- **Party Arcade:** Hot Potato Timer Pass, Target Reflex Duel, Coin Rush Collector and Dodge/Wave Survival state.
- **Tabletop Tower:** block placement/pull, stability estimate and collapse state.
- **Territory Capture:** zone ownership and tagger/runner state.

Register another game with `registerGame(manifest, reducer, initialState)` from `@ar-playground/game-sdk`. Game logic is represented as deterministic shared state reducers, ready to be paired with specialized scene modules. Full commercial-grade rigid-body simulation, anti-cheat hit validation, polished game assets and gameplay balancing still require dedicated game-specific work.

## Spatial Browser

Spatial windows support safe HTTP(S) URL normalization, position/rotation/scale/curve metadata, drag controls, pinning, back/forward history, reload, and optional room synchronization. In the non-immersive spatial stage, sandboxed iframe DOM panels are placed into the Three.js world through CSS3DRenderer, with corresponding 3D backplates. During immersive WebXR presentation, the live DOM layer is hidden because CSS3DRenderer does not provide stereo WebXR composition; the spatial backplates remain visible. Website panels are flat DOM surfaces rather than curved DOM-to-WebGL textures. Many sites block embedding with Content-Security-Policy or X-Frame-Options. The console does not bypass those rules; open blocked sites in a normal tab or use an official embed/API.

## Security and limitations

Before a public production launch, enable an explicit origin allowlist, add identity/authentication and persistence, configure TURN, validate game actions server-side, add moderation and room expiry, and load-test expected concurrency. Never put service-role keys or private credentials in frontend environment variables. Browser-based AR remains constrained by browser support, secure-context requirements, physical-world tracking quality and cross-device alignment.

## GitHub Pages deployment

The repository includes a GitHub Actions Pages workflow. Every push to `main` builds the frontend and deploys `apps/web/dist` to GitHub Pages. The project-site base path is configured as `/ar-playground/`, so the expected URL is:

`https://cry-nix.github.io/ar-playground/`

In **Settings → Secrets and variables → Actions → Variables**, add a repository variable named `VITE_SIGNAL_URL` with the public secure WebSocket URL of your separately hosted signaling server, for example `wss://your-service.example/ws` (use the actual WebSocket path your host exposes). Then rerun the **Deploy GitHub Pages** workflow so the frontend build includes it. Without this variable the static console still loads, but online rooms are disabled until a WebSocket URL is entered in Settings. Never put passwords or private keys in a `VITE_*` variable.

## End-to-end device test checklist

1. Open the Pages URL on a phone over HTTPS. Confirm the console loads and the Device Lab reports camera, orientation, touch, pointer, WebXR and secure-context capabilities.
2. Switch the simulated profile through **AR-full**, **Gyro-only**, **Touch-only** and **Virtual-room**. Confirm each profile changes the reported capabilities and the scene remains usable.
3. Test camera permission allow and deny paths. When camera access is denied, verify the virtual grid still works. Test touch drag, pinch, two-finger pan and desktop mouse/WASD controls where available.
4. Test the WebXR button only on a supported AR browser/device. Confirm unsupported devices stay in the camera-composite or virtual-room path rather than crashing.
5. For multiplayer, deploy the Node server separately, configure `VITE_SIGNAL_URL`, rebuild/redeploy Pages, then open the site on two devices. Create a room on device A, scan/copy the invite, join on device B, launch a game as host, and verify both clients see the same reducer state. Test latency, disconnect/reconnect and host migration by closing the host tab.
6. Open every game from the catalog and exercise its HUD actions: golf placement/putts, arena cover/actions/rematch, all four party modes, tower block placement/pull, and territory zone/tag actions. Confirm the other connected player receives the same state.
7. Spawn a Spatial Browser panel, try navigation/back/forward/reload, drag/scale/rotate/pin it, and share it. Test a site that permits iframe embedding and one that blocks it; blocked sites should show the browser's normal refusal, not a bypass.
8. Check audio/haptics toggles, room QR, player names, narrow mobile layout, refresh/reconnect and the browser console for errors.

Automated checks are `npm test` and `npm run build`. They verify reducers, capability detection, room behavior and the server protocol; they do not replace real-device AR, browser-permission or two-device manual testing.

## License

MIT. See [LICENSE](LICENSE).
