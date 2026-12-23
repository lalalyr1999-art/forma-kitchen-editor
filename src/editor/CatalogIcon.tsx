import type { ReactElement } from 'react';

interface CatalogIconProps {
  kind: string;
}

export function CatalogIcon({ kind }: CatalogIconProps) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const cabinet = <><rect x="9" y="8" width="30" height="31" rx="1.5" {...common} /><path d="M24 8v31M12 23h7M29 23h7" {...common} /></>;
  const drawers = <><rect x="9" y="8" width="30" height="31" rx="1.5" {...common} /><path d="M9 18h30M9 29h30M19 13h10M19 23h10M19 34h10" {...common} /></>;
  const tall = <><rect x="14" y="4" width="20" height="40" rx="1.5" {...common} /><path d="M14 16h20M14 29h20M24 4v40M18 21h4M26 35h4" {...common} /></>;
  const shelves = <><path d="M10 8h28M10 19h28M10 30h28M10 41h28M12 8v33M36 8v33" {...common} /><path d="M18 14h6M26 25h6M18 36h6" {...common} /></>;
  const fridge = <><rect x="13" y="4" width="23" height="40" rx="2" {...common} /><path d="M13 23h23M18 10v7M18 28v7" {...common} /></>;
  const oven = <><rect x="8" y="10" width="32" height="28" rx="1.5" {...common} /><rect x="13" y="19" width="22" height="13" rx="1" {...common} /><path d="M12 14h4M22 14h4M32 14h4M17 36h14" {...common} /></>;
  const sink = <><path d="M8 24h32v8H8zM16 24V12c0-8 16-8 16 0v8M24 32v5" {...common} /><path d="M24 20h8" {...common} /></>;
  const hob = <><rect x="7" y="12" width="34" height="24" rx="1.5" {...common} /><circle cx="16" cy="20" r="4" {...common} /><circle cx="32" cy="20" r="4" {...common} /><circle cx="16" cy="30" r="4" {...common} /><circle cx="32" cy="30" r="4" {...common} /></>;
  const hood = <><path d="M10 29h28l-4 8H14zM20 29V12h8v17M18 12h12" {...common} /><path d="M17 33h14" {...common} /></>;
  const microwave = <><rect x="7" y="11" width="34" height="26" rx="1.5" {...common} /><rect x="11" y="15" width="19" height="18" rx="1" {...common} /><path d="M34 17v12M16 20h9M16 28h9" {...common} /></>;
  const coffee = <><rect x="11" y="8" width="26" height="25" rx="2" {...common} /><path d="M16 33h16v6H16zM18 14h14M18 20h14M24 20v8M30 28h5v5h-5" {...common} /></>;
  const dishwasher = <><rect x="9" y="7" width="30" height="34" rx="1.5" {...common} /><path d="M9 15h30M16 22h16M16 29h16M20 11h8" {...common} /></>;
  const wine = <><rect x="10" y="5" width="28" height="38" rx="1.5" {...common} /><path d="M10 18h28M10 31h28M17 10v6M24 23v6M30 35v5" {...common} /></>;
  const washer = <><rect x="9" y="7" width="30" height="34" rx="1.5" {...common} /><circle cx="24" cy="26" r="9" {...common} /><circle cx="24" cy="26" r="5" {...common} /><path d="M14 12h6M30 12h4" {...common} /></>;
  const small = <><rect x="12" y="13" width="24" height="24" rx="2" {...common} /><path d="M18 13V8h12v5M18 21h12M18 28h12" {...common} /></>;
  const vase = <><path d="M20 6h8l-2 8c8 7 8 22 0 28h-4c-8-6-8-21 0-28zM18 42h12" {...common} /><path d="M24 14V3M24 3l5 5M24 3l-5 5" {...common} /></>;
  const pendant = <><path d="M24 4v14M14 30l10-12 10 12zM18 34h12" {...common} /></>;
  const socket = <><rect x="8" y="14" width="32" height="20" rx="2" {...common} /><circle cx="18" cy="24" r="4" {...common} /><circle cx="30" cy="24" r="4" {...common} /></>;
  const led = <><path d="M8 18h32v8H8zM14 26v8M24 26v8M34 26v8" {...common} /></>;
  const column = <><path d="M17 6h14v36H17zM13 6h22M13 42h22M15 12h18M15 36h18" {...common} /></>;
  const pillar = <><path d="M12 8h24v34H12zM9 8h30M9 42h30M17 15h14M17 23h14M17 31h14" {...common} /></>;
  const niche = <><path d="M16 5h16v38H16zM12 5h24M12 42h24M20 12h8M20 20h8M20 28h8M20 36h8" {...common} /></>;
  const island = <><rect x="5" y="14" width="38" height="23" rx="1.5" {...common} /><path d="M5 14l5-5h28l5 5M12 22h24M18 22v9M30 22v9" {...common} /></>;
  const bar = <><path d="M9 12h30v26H9zM9 12l4-5h22l4 5M15 20h18M15 27h18M15 34h18" {...common} /></>;
  const countertop = <><path d="M6 18h36v10H6zM6 18l4-5h28l4 5M11 23h26" {...common} /></>;
  const drawer = <><rect x="9" y="14" width="30" height="20" rx="1.5" {...common} /><path d="M9 14h30v7H9zM18 24h12" {...common} /></>;
  const door = <><rect x="14" y="5" width="20" height="38" rx="1.5" {...common} /><path d="M29 23h4" {...common} /></>;
  const handle = <><path d="M10 20h28v8H10zM15 20v-4M33 20v-4" {...common} /></>;
  const panel = <><rect x="12" y="7" width="24" height="34" rx="1" {...common} /><path d="M18 14h12M18 21h12M18 28h12M18 35h12" {...common} /></>;

  const icons: Record<string, ReactElement> = {
    base: cabinet,
    'base-double': cabinet,
    'base-mixed': drawers,
    'base-pullout': drawers,
    'drawers-2': drawers,
    'drawers-4': drawers,
    corner: cabinet,
    wall: cabinet,
    'wall-glass': cabinet,
    'wall-corner': cabinet,
    'wall-double': cabinet,
    'wall-lift': cabinet,
    'boiler-cabinet': tall,
    boiler: small,
    drawers,
    tall: tall,
    ceiling: tall,
    'tall-oven': oven,
    open: shelves,
    fridge,
    'fridge-small': fridge,
    'fridge-built': fridge,
    sink,
    'sink-double': sink,
    faucet: sink,
    hob,
    'induction-large': hob,
    oven,
    hood,
    'hood-hidden': hood,
    microwave,
    coffee,
    dishwasher,
    wine,
    washer,
    small,
    vase,
    pendant,
    socket,
    led,
    plinth: panel,
    backsplash: panel,
    column,
    pillar,
    niche,
    island,
    bar,
    countertop,
    'drawer-front': drawer,
    'door-front': door,
    handle,
    panel,
  };

  return <svg className="catalog-icon-svg" viewBox="0 0 48 48" aria-hidden="true">{icons[kind] ?? cabinet}</svg>;
}
