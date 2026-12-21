# RAHUL.OS

The Flutter and Jaipur update builds on `849f095` on the `codex/flutter-home` branch.

## Decisions and progress

- [x] 1. Audit. Static HTML, five optional interfaces, classic read, a separate Neon Runner game, original phone shell and a Three.js driving world. Local Chrome at 1400×850 and 393×851, all entrances, phone, car, jump and map. Original desktop DOMContentLoaded 406 ms, mobile 162 ms in a local sample with third-party fonts blocked and Three.js served from npm. The original intro preloads a 1.7 MB GLB, skip is hidden until playback starts, reduced motion disables the game, and garage access requires all 12 discoveries.
- [x] 2. Make the portfolio the root document with direct section links. Offer the drive immediately and the phone as an optional tool. Preserve scroll position and world state across changes.
- [x] 3. Use Jaipur as the visual setting. Put the visitor behind the wheel with one optional guided inspection route. Persist the local queue and let it drain when coverage returns.
- [x] 4. Tune the existing arcade engine, steering, braking, collision recovery, suspension and camera. Keep its tyre and dust effects.
- [x] 5. Connect all 12 places with roads, map routing, additional mission stages and rewards.
- [x] 6. Share app data across the phone, world and professional read. Check original wording, screenshots, résumé, timelines and listings.
- [x] 7. Match the city and vehicle to the illustration. Tune feedback, audio, motion and touch controls.
- [x] 8. Repeat browser journeys and measurements, review screenshots and record limitations.

## Visual direction

Lead with Rahul's work as a Flutter developer and mobile lead. The interactive phone introduces offline sync, on-device AI and geofencing through three different apps. Jaipur appears inside the phone and expands into an optional driving game. The scenic loop and portfolio missions share a city, with independent progress.

## Validation

- No Three.js, world module or GLB was requested before starting the drive. The local 1440×900 Chrome run reached DOMContentLoaded in 210 ms, load in 247 ms and first contentful paint in 444 ms.
- In the 1280×800 Chrome run with the four monuments, the game reported ready 1.99 seconds after clicking Play and averaged 60 drawn frames per second over the first six seconds of Auto-drive. The counter advances once per scene, regardless of post-processing passes. Device pixel ratio was 1 and the effects were enabled. This sample describes one local run.
- The four landmarks were visited on a continuous drive, with each camera framing checked at 1280×800 and 390×844. A reload preserved the four stamps and kept the portfolio total at 12.
- In Chrome, WebKit and Firefox, the project heading progressed from 6 percent opacity through an intermediate state to full opacity. The same heading remained fully visible with reduced motion. The driving scene, wind casters and music control were checked in all three engines.
- The lighting uses a custom bright-pass filter and depth comparisons. The [Three.js bloom](https://threejs.org/docs/pages/UnrealBloomPass.html) and [ambient occlusion](https://threejs.org/docs/pages/SSAONode.html) documentation guided the effects. Portfolio motion follows [web.dev animation guidance](https://web.dev/articles/animations-guide) and the [scroll animation examples](https://scroll-driven-animations.style/). Audio is generated through [Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques).
- The recorded guided drive took about 15 seconds from Auto-drive to the first completion dialog. The recording follows the case link into FireArrest. The automated test also stops after collecting an inspection, reloads with the inspection queued and completes all three missions. Replaying from the map keeps the best time and discoveries.
- The keyboard drive covered launch, braking, reversing, boost, drift, jump, landing, wall impact, reset, the camera switch and the garage. Portrait touch checks covered simultaneous steering and boost, jump, map, rotation and the reduced-motion chase camera.
- Tested the résumé download, contact shortcut, eight listing links in the DOM, the two screenshot galleries, the inline queue demo, seven phone apps, store, Back and Forward, parked car, map selection and no-WebGL fallback. Screen widths ranged from 320 to 1440 CSS pixels.
- Checked the chase camera, navigation, portfolio return and FireArrest link in Chrome, Firefox and WebKit. Reduced motion starts behind the vehicle, with no speed zoom or shake. Camera selects overhead and Reset restores the chase view.
- Checked all five alternative interfaces, Classic and Neon Runner at 390 and 1440 pixels in Chrome with external requests blocked. All returned to the expected section without local HTTP errors. The static Neon Runner build uses local saves and its adaptive score. The private profile endpoint and custom music scanning are opt-in.
- Automated axe-core checks on the home page, phone, app, store, driving view and garage reported no violations for the selected WCAG 2.0/2.1 A and AA tags in a 390×844 reduced-motion sample. This is a partial accessibility check.

## Scope

The independent driving simulation stays in Three.js with fixed physics steps and adaptive quality. The portfolio always works separately from the 3D renderer. Local storage supports the mission demo. It has no production sync backend.

The checked-in Chrome suite and setup are in [README](README.md). Physical Android, iOS and Windows hardware, live third-party listing availability, multiplayer servers and production hosting were outside the local checks. No production deployment was performed.
