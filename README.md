# AR Playground

A console for spatial play: a React/Vite launcher, Three.js scene, pluggable game reducers, a small WebSocket room server, hardware fallbacks, and a spatial web-panel model.

## Requirements

- Node.js 20 or newer and npm
- A modern browser; mobile camera and WebXR require HTTPS (localhost is normally treated as secure for development)
- WebGL for the 3D scene

## Local setup

```sh
npm install
npm run server
npm run dev
```

Open the Vite URL printed in the terminal. The signaling server listens on port 8787. Configure `VITE_SIGNAL_URL=ws://localhost:8787` in `apps/web/.env.local` when the server is not on localhost. For an HTTPS deployment use a secure WebSocket URL (`wss://`). Build with `npm run build`; run tests with `npm test`.

## Self-hosting

The frontend is static output from `apps/web/dist`. Host it on any static web server with HTTPS. Run `server` with Node.js behind a reverse proxy that supports WebSocket upgrades. Set `HOST` and `PORT` as needed. Room state is currently in-memory: use a persistent adapter (for example Supabase) before deploying multi-instance servers or requiring durable rooms. Do not expose a database service key in browser code.

## Hardware and fallback behavior

The device lab includes automatic capability detection and simulated profiles: AR-full, Gyro-only, Touch-only, and Virtual-room. WebXR AR is only advertised when the browser exposes WebXR in a secure context. The scene remains a Three.js virtual-room/grid scene when AR tracking is unavailable. Camera access is requested only after a user gesture; permission denial leaves the virtual scene usable. Orientation permission is requested on demand. Touch/pointer controls remain the baseline input strategy.

A real markerless AR session still needs a browser/device implementation of WebXR hit-test and a physical-world placement workflow. The current scene is an AR-ready visual foundation, not a certified world-tracking implementation. Camera compositing is a preview fallback and does not estimate physical depth or occlusion.

## Multiplayer protocol

The signaling server supports room creation, join-by-code, player presence, host migration, host-authoritative state snapshots, and ping/pong latency probes. Room codes and state are held in memory and disappear when the server restarts. Clients should reconnect and request a fresh snapshot after a network interruption. For public deployment add authentication, rate limits, origin checks, room expiry, message validation, persistence, and abuse controls. The included client is a starter integration and local play remains available without a server.

## Games and extension API

The GameSDK registry uses a manifest, initial-state factory, and pure reducer. Existing manifests cover Mini Golf, Arena Shooter, Party Arcade (Hot Potato Timer Pass, Target Reflex Duel, Coin Rush Collector, Dodge/Wave Survival), Tabletop Tower, and Territory Capture. Register another game with `registerGame(manifest, reducer, initialState)` from `@ar-playground/game-sdk`. The current game mechanics are state/reducer foundations; production physics, authoritative anti-cheat simulation, hit validation, and rich per-game 3D assets remain further implementation work.

## Spatial Browser limitations

SpatialBrowser stores window URL, position, rotation, scale, curve, pin, history, and sync preference metadata. The UI currently exposes basic window creation and transforms. It does not render arbitrary websites as live Three.js textures yet. Many websites prohibit iframe embedding with Content-Security-Policy or X-Frame-Options. Respect those policies: open the page in a normal browser tab or use an official embed/API. Do not build an open proxy to bypass site restrictions. Browser-origin isolation and CORS also limit what can be embedded or inspected.

## Security and production checklist

Before production: terminate TLS, restrict WebSocket origins, authenticate players, validate and size-limit all game actions, persist room snapshots, add reconnect tokens and expiry, rate-limit room creation, add moderation/reporting, and test on target mobile browsers. Use HTTPS for camera and WebXR permissions. Keep secrets server-side.

## License

MIT