# RAHUL.OS

Branch `codex/rahul-os` starts at `b3e8f97` on main. Preserve this baseline. No production deployment.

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

An illustrated morning drive through Jaipur. The city is the setting for a practical question. What happens to three inspections when a phone goes offline? Show the answer through local persistence, visible acknowledgement and the real FireArrest case study. Keep the way to Rahul's work short from every screen.

## Validation

- The root HTML now carries the entire professional read. In the Chrome journey, no Three.js, world module or GLB was requested before entering the drive. The local 1440×900 sample reached DOMContentLoaded in 206 ms, load in 214 ms and first contentful paint in 328 ms. The baseline and current runs used different asset configurations.
- At 1280×800 the local drive started in 2.23 s and averaged 60 frames per second for the first six seconds. A repeat under heavy machine load took 14.89 s and averaged 33 frames per second, with the renderer reducing pixel ratio to 0.85. Startup is sensitive to machine load. These measurements describe the development machine only.
- The recorded guided drive took about 15 seconds from Auto-drive to the first completion dialog. The recording follows the case link into FireArrest. The automated test also stops after collecting an inspection, reloads with the inspection queued and completes all three missions. Replaying from the map keeps the best time and discoveries.
- The keyboard drive covered launch, braking, reversing, boost, drift, jump, landing, wall impact, reset, the camera switch and the garage. Portrait touch checks covered simultaneous steering and boost, jump, map, rotation and the reduced-motion chase camera.
- Tested the résumé download, contact shortcut, eight listing links in the DOM, the two screenshot galleries, the inline queue demo, seven phone apps, store, Back and Forward, parked car, map selection and no-WebGL fallback. Screen widths ranged from 320 to 1440 CSS pixels.
- Checked the chase camera, navigation, portfolio return and FireArrest link in Chrome, Firefox and WebKit. Reduced motion starts behind the vehicle, with no speed zoom or shake. Camera selects overhead and Reset restores the chase view.
- Checked all five alternative interfaces, Classic and Neon Runner at 390 and 1440 pixels in Chrome with external requests blocked. All returned to the expected section without local HTTP errors. The static Neon Runner build uses local saves and its adaptive score. The private profile endpoint and custom music scanning are opt-in.
- Automated axe-core checks on the home page, phone, app, store, driving view and garage reported no violations for the selected WCAG 2.0/2.1 A and AA tags in a 390×844 reduced-motion sample. This is a partial accessibility check.

## Scope

The independent driving simulation stays in Three.js with fixed physics steps and adaptive quality. The portfolio always works separately from the 3D renderer. Local storage supports the mission demo. It has no production sync backend.

The checked-in Chrome suite and setup are in [README](README.md). Physical Android, iOS and Windows hardware, live third-party listing availability, multiplayer servers and production hosting were outside the local checks. No production deployment was performed.
