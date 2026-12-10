# Test notes (from earlier work; old test files were lost)
- Playwright + chromium pre-installed: require('playwright'); chromium.launch() needs no options. Use swiftshader defaults.
- Load file://<your copy>; ALWAYS take the path from env FILE (no hardcoded __dirname/index.html - that caused false passes).
- Freeze the real clock and step manually: set window.__drive.DTMAX.paused=true (or equivalent) and drive frames with __drive.tick(); virtual network clock via NET.now=()=>window.__vt.
- Start game with a script click: document.getElementById('go').click() (p.click times out under load).
- Mock multiplayer room: build a tiny harness that stubs claude.use('room') with an in-page bus shared between two pages (via page.exposeFunction relay) to test 2-player behaviour.
- Room limits: presence <= 4 KiB, <= 64 top-level keys.
- Syntax check: extract <script> blocks and run `node --check`.
- Run heavy browser tests ONE AT A TIME; several agents share 4 CPU cores.
