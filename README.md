# Rahul.OS

Rahul Gupta’s portfolio is a static site. Serve the repository root over HTTP so the browser can load JavaScript modules. Cloudflare Pages publishes the root directory from `main`, with no build command. `_redirects` keeps working notes and tests off the live site, and `404.html` handles wrong addresses.

    python3 -m http.server 8173 --bind 127.0.0.1

Open [the local preview](http://127.0.0.1:8173/).

## Visitor paths

- View my work leads to the full project list. The three phone rows open examples of offline sync, on-device AI and geofencing. Inspect UI shows short Dart examples for three Flutter widgets. Use `#about`, `#experience`, `#projects`, `#firearrest` and `#contact` for direct links. The résumé is in [assets](assets/Rahul-Gupta-CV.pdf).
- Play the game opens `#world`. Only this route loads Three.js and the city. Portfolio returns to the previous reading position. The logo goes home. The day and night switch saves the homepage preference locally.
- Open my phone leads to `#phone`. Individual apps also have links, such as `#phone/fa`. The app gallery and the phone share data from `js/content.js`.
- More ways to view my work opens `#interfaces`. The older OS, Studio, fieldops, Field Notes, Drawing and Classic pages remain available. Neon Runner lives in `game/`, and its first version, a wave shooter with LAN multiplayer, is kept whole in `game/classic/`.

## Driving

Use WASD or the arrows to steer, accelerate, brake and reverse. Space jumps, Shift boosts, E drifts, M opens the map, G opens the garage and R resets the car and camera. On touch screens the joystick and action buttons stay on screen. The three-dot menu contains the camera, map and reset controls.

Choose Auto-drive to follow the next objective. Steering takes control back. Pick a map pin or a destination in the list for a detour. Camera switches between the rear chase view and overhead.

Choose **Map → Landmarks** to visit Hawa Mahal, Jantar Mantar, Amber Fort and Jal Mahal. Auto-drive turns the camera towards each landmark on arrival. Use **Next sight** to continue the loop or steer to take back control. The stylised route uses the game's street grid. The four sightseeing stamps are saved separately from the 12 portfolio stops and garage unlocks.

Open **Garage → Graphics** with G or the driving menu. **Auto** adjusts the resolution to the measured frame rate and recovers detail after a slowdown. **Max** locks the highest supported resolution and enables bloom and contact shading on WebGL 2. The garage shows render resolution, FPS and effects status. **Show FPS** adds a counter on larger screens. Choices are saved in this browser.

Use [Max](http://127.0.0.1:8173/?quality=max#world) or [Auto](http://127.0.0.1:8173/?quality=auto#world) for a temporary preview. The older `?pin#world` link also selects Max. Choosing a mode in the garage replaces the link override. Max can run slower. It uses up to 2× display density and 6 million pixels. Touch devices and systems reporting four or fewer logical processors keep the lighter scene and a 3.6 million pixel budget.

**Garage → Sky** picks the weather. **Auto** checks for a festival first: snow and a lit tree from 18 to 30 December, sky shots from 31 December to 2 January, kites around 14 January, gulal at Holi and sky shots at Diwali. On other days it follows the live weather in Jaipur, with rain, storms, mist or cloud. Clear, Snow, Rain and Sky shots stay on until you pick Auto again. Add `?sky=` with `christmas`, `newyear`, `holi`, `diwali`, `kites`, `rain`, `storm`, `mist`, `cloud`, `snow` or `clear` to preview one, for example [New Year](http://127.0.0.1:8173/?sky=newyear#world).

Sound starts muted. Turn on **Sound** for the engine, road, skids and music. **Garage → Driving music** lets you keep the vehicle effects while turning the score off. Each vehicle has its own Web Audio engine profile. The stereo loop is composed locally once on demand.

The game demonstrates offline queueing, retrying after a lost acknowledgement, and shipping a build. All three are local simulations. No inspection data is sent anywhere. Progress, paint, discoveries, parking position and the best sync time are saved in this browser when storage is available. Replay missions appears in the map after the third mission and keeps discoveries and records.

## Maintenance

- Edit professional copy in `index.html`. Keep store URLs and app details in `js/content.js`. Client app screenshots are left out on purpose. The FireArrest launcher icon came from the original Android project.
- `js/site.js` manages navigation, activation and fallback. `js/drive.js`, `js/city.js`, `js/world.js` and `js/missions.js` handle vehicle physics, city rendering, world interactions and progression.
- `js/atlas.js` draws from the road centre lines and defines the scenic viewpoints. The four original models in `js/hawa.js`, `js/jantar.js`, `js/amer.js` and `js/jal.js` share the city's instanced geometry. The attraction descriptions use [Rajasthan Tourism's guide to Jaipur](https://www.tourism.rajasthan.gov.in/jaipur.html) as a reference.
- `js/surface.js` adds the shader detail: slab and sandstone tones, blown sand, rooms behind windows, haze, the lake reflection, and the whole day to night change. Materials opt in with `userData.surface`. Phones compile a lighter version, and the reflection only runs while the full-screen effects do.
- `js/season.js` works out the festival and reads the weather from [Open-Meteo](https://open-meteo.com/), which needs no key for non-commercial sites and asks for credit (the link in the garage). The request goes out from the home page (on days without a festival) and from the drive, at most every 30 minutes, and sends Jaipur's coordinates, never the visitor's. Without a reply the sky stays clear. Holi and Diwali are worked out from the moon, so there is no list of dates to update. `js/weather.js` draws snow, rain, sky shots, kites and the tree in the drive. `js/festive.js` draws the season on the home page, with a button beside the day and night switch to turn it off, and a 20-second flurry on the other portfolio pages. Settled snow, wet roads and grey light are uniforms in `js/surface.js`. Reduced motion keeps the settled snow and wet roads, and leaves out the falling snow and rain.
- `js/rides.js` builds the Racer, Hauler and Hover. The Rover stays in `js/world.js`.
- `js/blueprint.js` draws the loading screen in a worker. `js/world.js` reports real progress to it through `stage()`.
- The drive hides the site bar. The logo button (`#wdSite`) brings it back.
- `js/wind.js` animates leaves in the vertex shader and reuses the deformation for their shadows. `js/view.js` handles camera obstructions and garage framing. `js/finish.js` adds highlight bloom and depth-based contact shading on supported WebGL 2 screens. Touch devices and low quality settings retain the baked lighting, soft tree shadows and lamp glows. Reduced motion holds foliage and water still.
- Scroll reveals use IntersectionObserver. Navigation, keyboard focus, printing and reading without JavaScript work independently of those transitions.
- The main page uses local fonts and Three.js r160. Neon Runner uses the same copy. Its first version uses its own compatible r128. Licenses are in `assets/fonts`, `js/vendor` and `game/classic/js/vendor`. Some older views use external fonts or scripts.
- Neon Runner’s last level climbs from Jaigarh and the Jaivana cannon to Nahargarh, with Amer and Maota Lake below. A dal baati thali in every level but the first gives eight seconds of full hearts, extra speed and kites that burst on contact. After two quick deaths the game waits for the movement keys to be let go, so a held key can’t cause a run of deaths.
- Neon Runner’s first screen has one button. Endless and Weapons join it after the first clear, and the seven levels hang on a string that names only the picked one. Shots get a little faster on every level (`heat` in `game/js/game.js`), but the 0.45-second wind-up before a shot never gets shorter, and the boss’s guards stay at the first level’s pace. On slow devices the extra shading in `game/js/ink.js` switches off before the picture loses sharpness.
- Neon Runner dresses for the next festival on Jaipur’s calendar: Sankranti, Holi, Akha Teej, Teej, Dussehra, Diwali, Christmas and New Year. `upcoming()` in `js/season.js` picks it from the date, and Holi, both Teejs, Dussehra and Diwali follow the moon, so there is no table to update. Each look is one file in `game/js/fests/`, and `kites.js` explains every field. A festival changes enemies’ looks, the sky, decorations, surfaces, light, words and sound. It may not change a hit size, a speed, an enemy or the city itself, and the `festivals` test checks that. Settings has a picker, and `game/?fest=diwali` opens any of them.
- Neon Runner uses local saves and a built-in score made in code. Test it with `node tests/runner.cjs [levels|endless|input|touch|phone|weapons|buttons|menus|steady|hits|diyas|pause|festivals|calendar|solid]`, which needs Playwright and the site on port 8173. `game/?bot` lets the test player run a level on screen.
- For the first version, only enable `data-profile-server` on its html element when hosting with a compatible private profile service. [Custom music instructions](game/classic/music/README.md).
- See [the plan and QA notes](PROJECT_PLAN.md) and [art direction](DESIGN.md).

## Regression checks

With the preview running and Google Chrome installed, run these commands from the repository root. Test dependencies and screenshots stay outside the site.

    node tests/quality.mjs
    npm install --prefix /tmp/rahul-os-qa playwright@1.66.1
    NODE_PATH=/tmp/rahul-os-qa/node_modules node tests/journeys.cjs

Set `URL` for a different preview and `OUTPUT` for another screenshot directory. The default is `/tmp/rahul-os`. Append one or more scenario names to select specific checks.

    NODE_PATH=/tmp/rahul-os-qa/node_modules node tests/journeys.cjs driving mobile phone landmarks graphics

Use the desktop and mobile screenshots to inspect camera framing, touch targets and card placement. Timings are samples from the test browser.
