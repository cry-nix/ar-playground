# AR Playground

A browser-based spatial console for multiplayer AR-inspired games, shared play spaces, hardware diagnostics, and spatial browser panels.

## Monorepo

- `apps/web`: React + Vite console with Three.js scene preview
- `packages/game-sdk`: game manifests, lifecycle, reducers, and tests
- `packages/spatial-browser`: spatial window state and URL validation
- `server`: self-hosted Node.js WebSocket room signaling and state relay

## Requirements

Node.js 20+, npm 10+, and a modern browser with WebGL. Camera access and WebXR on mobile require HTTPS (localhost is generally treated as secure by browsers).

## Local setup

```sh
npm install
npm run server
```

In another terminal run `npm run dev`. Set `VITE_SIGNAL_URL=ws://localhost:8787` in `apps/web/.env.local` for local signaling. Use `wss://` when deployed.

## Tests and build

```sh
npm test
npm run build
```

GitHub Actions runs tests and the Vite production build on pushes and pull requests to `main`.

## Self-hosting

Serve the Vite production output from a static host and run the signaling server as a separate Node service. Set `PORT` for the WebSocket listener. Terminate TLS at a reverse proxy and forward WebSocket upgrades. Configure the frontend with the public secure WebSocket URL. Rooms and snapshots are in memory and are lost when the server restarts. Supabase authentication and durable room persistence can be added as optional adapters; neither is required here.

## Device fallback behavior

The Device Lab provides simulated AR-full, Gyro-only, Touch-only, and Virtual-room profiles. Runtime detection reports WebXR, orientation, camera, touch, pointer, and secure-context support. If WebXR is absent, the Three.js scene remains available for virtual/manual interaction. Without motion sensors, use touch or pointer controls. If camera access is unavailable or denied, the virtual grid remains playable.

The WebXR check reports browser API availability; it does not guarantee that a device can start an immersive AR session. Full markerless hit-test placement requires a compatible AR runtime, permissions, and a user gesture. This console currently provides calibration states and a virtual scene, not guaranteed world-locked tracking on unsupported devices.

## Multiplayer

Create or join a room code. The signaling service assigns a host, broadcasts membership, relays game state, and elects a replacement host when the current host disconnects. Joining clients receive the latest in-memory state. The included transport uses WebSockets for signaling and state relay. WebRTC data channels can be layered on for peer-to-peer transport.

Before public deployment, add authenticated identities, rate limits, strict message schemas, persistence, room/player limits, and server-authoritative validation for competitive actions. The included server is a reference implementation, not hardened public matchmaking infrastructure.

## Games and plugins

The shared GameSDK exposes a registration function accepting a manifest, reducer, and initial-state factory. Included state foundations cover Mini Golf, Arena Shooter, Party Arcade (Hot Potato Timer Pass, Target Reflex Duel, Coin Rush Collector, and Dodge/Wave Survival), Tabletop Tower, and Territory Capture. Game-specific physics, collision, hit validation, rich rendering, and polished game rules remain extension points.

## Spatial Browser limitations

Spatial windows track position, rotation, scale, curvature, pinning, and local/sync metadata. Browser iframe embedding is often blocked by Content Security Policy or X-Frame-Options. This app does not bypass those restrictions. Open blocked sites in a new tab or use a site-approved embed. A same-origin proxy may serve content you own and are authorized to serve, but must not circumvent authentication, access controls, or site security.

## Security

Use HTTPS/WSS, validate all messages server-side, authenticate users, enforce resource limits, and persist room snapshots if required. Never trust client-submitted scores, hits, or game state in a competitive deployment.