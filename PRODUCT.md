# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React + TypeScript, Three.js, @react-three/fiber and @react-three/drei, as explicitly requested for this greenfield project.

## Users

Visitors of the fictional premium furniture workshop demonstration site who want to explore a kitchen configuration on desktop and mobile devices.

## Product Purpose

Provide a reusable, data-driven 3D kitchen editor for furniture websites. Success is precise object editing, valid placement, reversible actions, persistent projects and a working standalone embed module.

## Positioning

A proportionate, warm, premium kitchen editor built entirely from Three.js geometry rather than external models, with a deliberately restrained furniture-studio interface and a public mount API for host websites.

## Operating Context

The current deliverable is a standalone development and verification page, not the complete workshop website. The future cost-calculation form is outside this stage.

## Capabilities and Constraints

- Start in a guided simple mode: room dimensions, independent wall runs, ten adaptive ready-made kitchens, modules, coordinated materials, electrical planning and saving. Preview presets without committing or moving to the next step, then confirm explicitly. A shared scene dock works on desktop and mobile, and walls blocking the camera are automatically hidden. Auto sockets follow appliances, remain editable and do not create false furniture collisions. Modern fronts support flat/frame/fluted details, handleless profiles, push-to-open and electric opening. Switch to the full editor at any point without losing project state. Straight, L-shaped and U-shaped projects support independent back/side run lengths and refitting after size changes, with clear errors when a layout physically does not fit. Compact rooms from 100 × 70 cm are supported, including 300 × 100 cm; tall units join the back row on narrow kitchens and optional decor is omitted when it has no valid space.
- Use a 52-item catalog of furniture, appliances and decor with realistic dimensions, including one/two-door cabinets, mixed drawer/door modules, lift-up fronts and a ventilated boiler cabinet with an embedded boiler.
- Add, select, drag, rotate, resize, duplicate, replace, hide, lock and delete independent objects.
- Preview valid and invalid placements with green/red ghosts, grid/wall/neighbour snapping and collision warnings. Use subtle alignment guides for cabinet centres, edges, fronts, bottom and countertop height, with close-range seam joining and a separate free-placement option.
- Swap object positions with validation and move sinks or ovens without duplicate appliances.
- Move single objects or groups with the mouse or keyboard and edit exact dimensions/coordinates in centimetres.
- Raise and lower objects with Alt+drag or the dedicated «По высоте» mode; in walk mode use PageUp/PageDown or the «Выше»/«Ниже» buttons while Esc exits pointer lock without clearing selection. Add columns, wall protrusions and pilasters for non-rectangular rooms and use invisible interaction boxes for reliable selection of open shelves.
- Edit room dimensions, door/window positions, surface colours, materials and lighting.
- Switch between orbit, orthographic 2D, top-down design and first-person walk modes; leaving walk automatically releases pointer lock for editing.
- Try the public demo at https://lalalyr1999-art.github.io/forma-kitchen-editor/ and publish updates through the gh-pages branch.
- Save multiple projects in localStorage, autosave changes, generate a quantity/size specification and export a clean HD PNG at up to 2.5× pixel ratio with 4096px shadow maps and selection outlines temporarily hidden.
- Select one of twelve facade materials: wood, veneer, laminate, matte MDF, gloss, lacquer, acrylic, stone, ceramic, concrete, metal and glass, with smooth colour and material transitions.
- Use procedural wood planks, tile and stone for the floor, paint or wallpaper for the walls, procedural stone countertops and a local CC0 photographed wood texture with bump detail for wooden facades; selections persist in the project.
- See which named object blocks placement and optionally disable collision checks for free placement while room boundaries remain enforced.
- Use precise free dragging by default with optional 5 cm snapping, reduced magnetic threshold and drag undo; center previews and selection outlines on the actual cabinet body and keep the original object mounted during drag so pointer capture is never lost.
- Migrate the original 27-object layout to remove wall violations and appliance/cabinet intersections, so every initial position is valid for dragging back.
- Delete any object directly from the project list without first selecting it, including dependent built-in appliances.
- Open a complete editable starter kitchen with 27 objects including tall fridge, pantry, microwave and built-in appliances.
- Distinguish catalog items with inline SVG icons and avoid decorative door/window placeholders in the scene and room panel.
- Embed the editor into furniture websites through `mountKitchenEditor`, initial project and `onChange` callback, `getProject` and `unmount`, using standalone ES/UMD builds from `npm run build:embed`.
- Orbit and zoom within bounded camera limits and reset the camera.
- Respect reduced-motion preferences and stop optional automatic rotation after the first interaction.
- Limit device pixel ratio and pause rendering while the tab is inactive.
- Release Three.js resources and provide loading and no-WebGL states.
- Avoid horizontal overflow at a mobile viewport of 390 px. A fixed bottom panel keeps selected-object rotation, opening, dimensions, XYZ coordinates, individual colours, same-place replacement, deletion and the complete catalog accessible without scrolling. Short tap selects an object; a 380ms long press starts touch dragging without stealing camera rotation.
- Do not use heavy videos, Base64 images, external kitchen models, real testimonials, invented orders, or third-party logos.

## Brand Commitments

The fictional brand is «ФОРМА», a premium furniture workshop. The required visual constraints are warm milk background `#F3F0E9`, graphite text `#191918`, muted brass accents, large restrained typography, no neon colours, and no game-like effects.

## Evidence on Hand

Only the user's functional and visual brief. There are no real customer, project, pricing, or testimonial assets to display.

## Product Principles

- Present believable furniture geometry and materials before decoration.
- Keep the interface subordinate to the 3D kitchen.
- Make every visible control perform a real, understandable action.
- Preserve accessibility, mobile usability, and rendering performance.

## Accessibility & Inclusion

Respect `prefers-reduced-motion`, provide keyboard-operable interface controls, readable contrast, and a static fallback when WebGL is unavailable.
