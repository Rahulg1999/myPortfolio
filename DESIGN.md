# Rahul.OS design

Use Jaipur’s warm sandstone, pale sky and dark plum shadows across the illustration, navigation and interactive city. The yellow vehicle in the opening illustration leads into a playable view from behind the car. Keep the road, vehicle and upcoming landmarks visible. Reduced motion keeps that framing and removes speed-driven zoom and shake. Overhead is a manual camera option.

Bricolage Grotesque carries headings and the wordmark. DM Sans carries body text and navigation. Reserve monospace for location, telemetry and controls. The palette in `css/site.css` uses plum #291e37, paper #fff9ed and orange #ed5027. Use the darker rust for small active labels against paper.

Keep both primary actions visible on arrival. Visitors can scroll straight into the work. Project screenshots come from the original portfolio. Optional interfaces keep their individual visual styles.

## Cover illustration

The built-in image generation tool created the still cover, exported as [assets/jaipur.webp](assets/jaipur.webp). The interactive city, vehicles, road markings, buildings and physics are rendered independently in code.

### Final image prompt

> Create an original ultra-wide 2:1 landscape illustration, polished stylised 3D indie driving game cover art for a website background. No typography or UI. Layout is critical. The LEFT 47% is almost entirely light, clear, pale cream apricot negative space, open warm morning sky and distant pale atmospheric haze, down to 78% height, for dark text to be added later. All detailed elements clustered on RIGHT HALF and along very bottom edge. Seamless single landscape. Scene on right: a charismatic golden-yellow little boxy offroad rally SUV with black chunky tires, roof rack with luggage, spare wheel, crisp highlights, seen large from REAR three-quarter view on lower RIGHT centered at x74%, y74%, pointing away toward the center on a winding elevated slate asphalt road with white dashed lines, sandstone guardrail, dust puffs. Behind it rises a marvelous miniature Pink City of Jaipur, Rajasthan, layered ornate coral-pink Hawa Mahal-like palace façade with many delicate arches, cream edging and domed chhatris, palm trees, cypress, lively teal greenery, flags, electric poles, a slender radio mast, distant lavender Aravalli hills and a fort. Coral and cream striped hot air balloon floating at 60% x and 27% y. Tiny birds. Top 12% of image clear sky. Sky is luminous apricot cream on left into pastel clear light blue upper right, wispy sculpted ivory clouds. Full bleed. Art direction: premium collectible toy diorama, very tactile matte low-poly faceted forms, sophisticated detailed bevels, warm directional sunlight and cool dark plum shadows, cinematic depth, joyous and inviting, beautiful composition, distinctive shapes, vibrant yet harmonious color, high quality Blender render. No text, no logo, no watermarks, no people, no characters, no frames. Keep everything important on right, left blank pale warm soft sunlight.

## Jaipur at twilight

The switch next to the clock changes only the homepage. It remembers the visitor’s choice locally. Hover, focus or a saved night preference requests [the twilight artwork](assets/jaipur-night.webp). Both illustrations share their crop. The two paper kites, their ribbons, the stars and the meteor are drawn in HTML, SVG and CSS. They settle within five seconds. Reduced motion removes the entrance and decorative movement.

### Final night image prompt

The built-in image generation tool used the daylight artwork as its reference.

> Relight this exact 2:1 Jaipur illustration as a magical blue-hour evening for a website's interactive night switch. Preserve the original 2:1 crop, camera, the exact placement and scale of every detail, including the yellow car, spare wheel, luggage, road, balloon, palace, pink flowers, hills and palms. This will crossfade with the original so composition must match. Deep midnight ink indigo sky at the top blending to rich twilight violet, a sliver of luminous apricot along the distant horizon to the right. Keep the whole left 46% open and dark, a smooth dark indigo twilight gradient behind future cream text. Just a few delicate tiny stars. On the right the Pink City palace glows with magical warm amber window lights, tiny festive golden lights tracing the ornate arches, soft lavender rim light on the domes. The existing striped balloon glows from within like a lantern. The SUV stays a luminous rich golden yellow with red glowing rear lights, pools of warm light on the pavement, deep blue shadows, beautiful reflections. Same high-quality stylised tactile 3D illustration as original. No extra objects, no new vehicles, no text, no logos, no UI.
