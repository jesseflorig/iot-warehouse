# Component illustration style

Draw a clean, flat, top-down SVG that makes the part recognizable at gallery size. Start with the board outline and the two or three features that distinguish it from neighboring cards. The illustration is for identification only. Use the hardware documentation for wiring and dimensions.

![Feather RP2040, RP2040 Shim and PoE FeatherWing illustrations, left to right](component-art.png)

| Reference | What to carry forward |
| --- | --- |
| [Feather RP2040](../src/client/art/feather.tsx) | Offset header rows, four mounting holes, flat silver hardware and a centered chip label |
| [RP2040 Shim](../src/client/art/shim.tsx) | Open frame, clear negative space and a portrait source rotated into the same viewing angle |
| [PoE FeatherWing](../src/client/art/poe.tsx) | Large silver RJ45 shield, dark transformer with a restrained yellow accent and a legible W5500 |

## Compose the board

1. Identify the exact variant and which face is shown. Prefer a straight-on manufacturer photo or PCB drawing. Note the source, orientation and any approximations in the component file.
2. Draw the true proportions, corner radii, cutouts and connectors that overhang the PCB. Count both header rows independently. Preserve uneven starts, gaps and mounting hole positions. Use an even-odd path for open areas so the background shows through.
3. Center the whole assembly, including overhangs. Orient the long axis **16° counterclockwise** from horizontal, rising to the right. Keep the top view orthographic. Rotate a portrait reference by a quarter turn first if necessary. Never mirror it.
4. Aim for roughly three quarters of the card width on a long board. Leave room on all sides for the existing hover zoom. Keep the SVG background transparent. [The shared CSS](../src/client/style.css) supplies the dotted surface, drop shadow and 1.06× zoom.
5. Place the primary chips, sockets, transformer, switches and LEDs before adding small passives. Use simple rectangles, circles and short strokes. Suggest repeated details with a few accurately spaced groups. Omit trace clutter, texture, gloss and perspective effects.

## Materials and markings

Use solid fills throughout the illustration. Define seams, folds and slots with simple outlines or separate flat shapes. Avoid gradients, reflective highlights and brushed textures. Preserve a distinctive board color when it helps identify the hardware.

| Material | Treatment |
| --- | --- |
| Black solder mask | Charcoal `#24262c` with a thin `#626368` edge |
| ICs and sockets | Near-black `#15151a`, a quiet outline and a small pin-one dot |
| Pads and plated holes | Warm gold `#e4bd79` with a dark or transparent center. Keep unplated holes neutral. |
| Metal shells and leads | Use a uniform silver fill of `#bfc3c8` for connector shells, leads and switch housings. |
| Passives and accents | Muted tan bodies, silver ends and small areas of the reference part’s actual accent color |

Keep the board free of silkscreen text, branding and pin legends. A short chip identifier such as **RP2040** or **W5500** may sit on the IC. Center it on the package, aligned with the board’s long axis. Use Arial or sans-serif, weight 600, fill `#c5c5cb`, no stroke. Leave clear space between lettering and leads.

## Add a render

- Create a dedicated React SVG component alongside the references. Use a centered `viewBox`, `className="art"`, `role="img"` and a descriptive `aria-label`. Generate repeated pads from coordinates and reuse one silver color for metal parts.
- Register the stable product ID in [Art](../src/client/art/art.tsx). Keep the existing [cover selection](../src/client/main.tsx) so an uploaded photograph takes precedence.
- Run `npm run check`. Inspect the card around **280 × 160 px**, at hover scale, and in the larger detail view. Compare side by side with the reference and another catalog card. Check silhouette, connector direction, hole visibility, label contrast, overlaps and clipping.

## Reusable brief

> Draw [part and version] from [reference] as a flat, top-down SVG for IOT Warehouse. Match the Feather examples’ scale and −16° tilt. Preserve [distinctive features], connector orientation, header spacing and cutouts. Use solid fills throughout, with uniform silver (#bfc3c8) for metal. Omit gradients and shine. Label only the main chip. Leave the background transparent and check the result at card size.
