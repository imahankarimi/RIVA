import { accountColors } from "./account-colors";
export { accountColors };
import { DURATION } from "./motion";

const turn = Math.PI * 2;
const width = 340;
const height = 214;
const radius = 121;
const tilt = 0.555;
const resolution = 152;

type Balance = { id: string; type: keyof typeof accountColors; balance: number };
type Sector = { id: string; type: Balance["type"]; index: number; start: number; share: number; available: boolean };

// Normalize only for relative geometry. Display amounts come from the ledger.
export function balanceSectors(accounts: readonly Balance[]): Sector[] {
  const scale = accounts.reduce((max, { balance }) =>
    Number.isFinite(balance) ? Math.max(max, Math.abs(balance)) : max, 0);
  const weights = accounts.map(({ balance }) =>
    scale && Number.isFinite(balance) ? Math.abs(balance) / scale : 0);
  const sum = weights.reduce((total, weight) => total + weight, 0);
  let start = 0;
  return weights.map((weight, index) => {
    const share = sum ? weight / sum : 0;
    const sector = { index, id: accounts[index]!.id, type: accounts[index]!.type, start, share, available: Number.isFinite(accounts[index]!.balance) };
    start += share;
    return sector;
  });
}

// Type groups are a view of the same absolute-balance denominator, not
// financial totals. Zero and unavailable accounts stay discoverable via count.
export function groupBalanceSectors(sectors: readonly Sector[]) {
  const groups = new Map<Balance["type"], { type: Balance["type"]; share: number; count: number; available: number }>();
  for (const sector of sectors) {
    const group = groups.get(sector.type) ?? { type: sector.type, share: 0, count: 0, available: 0 };
    group.share += sector.share;
    group.count++;
    if (sector.available) group.available++;
    groups.set(sector.type, group);
  }
  return [...groups.values()].sort((a, b) => b.share - a.share);
}

// Sample sector boundaries cumulatively so a large ledger still draws a fixed
// number of plates. An account narrower than a plate retains its exact share.
function buildBlades(sectors: Sector[]) {
  const blades = [];
  for (const { index, type, start, share } of sectors) {
    const count = Math.round((start + share) * resolution) - Math.round(start * resolution);
    const gap = share === 1 ? 0 : Math.min(share * 0.15, 0.009);
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) / count;
      blades.push({
        index, type, angle: turn * (start + gap + (share - gap * 2) * along),
        crest: Math.sin(Math.PI * along), lift: 0, depth: 0, side: 0,
      });
    }
  }
  return blades;
}

type Blade = ReturnType<typeof buildBlades>[number];

// Precompute the shaded edges and highlights from RIVA's financial tokens.
function materials(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  const color = (token: string) => style.getPropertyValue("--c-" + token).trim().split(/\s+/).map(Number);
  const navy = color("brand-deep-navy");
  const steel = color("brand-steel-blue");
  const white = color("brand-warm-ivory");
  const mix = (a: number[], b: number[], t: number) => a.map((n, k) => n + (b[k]! - n) * t);
  const tones = new Map<Balance["type"], string[]>();
  for (const type of Object.keys(accountColors) as Balance["type"][]) {
    const pigment = color(accountColors[type]);
    const shade = mix(steel, pigment, 0.48);
    tones.set(type, Array.from({ length: 101 }, (_, i) => {
      const rgb = i < 32 ? mix(navy, shade, i / 32)
        : i < 60 ? mix(shade, pigment, (i - 32) / 28)
        : mix(pigment, white, (i - 60) / 40);
      return "rgb(" + rgb.map(Math.round).join(",") + ")";
    }));
  }
  return tones;
}

function paintBlade(ctx: CanvasRenderingContext2D, blade: Blade, reveal: number, palette: string[]) {
  const { side, depth, lift, crest } = blade;
  const wave = Math.min(1, Math.max(0, reveal * 1.65 - (side + 1) * 0.325));
  if (!wave) return;
  const open = 1 - (1 - wave) ** 3;
  const rise = lift * (0.25 + 0.75 * crest);
  const breadth = (21 + 9 * rise) * open;
  const thickness = (10 + 7 * rise) * open;
  const twist = 1.14 * side + 0.16 * depth + (1 - open) * 1.5;
  const cos = Math.cos(twist);
  const sin = Math.sin(twist);
  const x = (radius + 4 * rise) * side;
  const y = (radius + 4 * rise) * depth * tilt - rise;

  // Project a rounded plate spanning the radial and vertical axes. Stroke
  // after restoring the projection so even an edge-on plate stays visible.
  ctx.save();
  ctx.translate(x, y);
  const projected = side || 0.0001;
  ctx.transform(projected * cos, depth * tilt * cos + sin, -projected * sin, cos - depth * tilt * sin, 0, 0);
  const sheen = Math.pow(Math.abs(side * 0.83 - depth * 0.55), 6);
  const light = 14 + 4 * depth + 12 * sheen + lift * (38 + sheen * 6);
  const tone = (delta: number) => palette[Math.min(100, Math.max(0, Math.round(light + delta)))]!;
  const face = ctx.createLinearGradient(-breadth, -thickness, breadth, thickness);
  face.addColorStop(0, tone(-9));
  face.addColorStop(0.25, tone(22));
  face.addColorStop(0.48, tone(4));
  face.addColorStop(0.78, tone(-10));
  face.addColorStop(1, tone(-43));
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-breadth, -thickness, breadth * 2, thickness * 2, 6);
  else ctx.rect(-breadth, -thickness, breadth * 2, thickness * 2);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 1 + 1.7 * (1 - Math.abs(side)) ** 6;
  ctx.strokeStyle = tone(18 + 7 * lift);
  ctx.stroke();
}

function paintDial(ctx: CanvasRenderingContext2D, blades: Blade[], rotation: number, reveal: number, tones: ReturnType<typeof materials>) {
  ctx.setTransform(ctx.canvas.width / width, 0, 0, ctx.canvas.height / height, ctx.canvas.width / 2, ctx.canvas.height / 2);
  ctx.clearRect(-width / 2, -height / 2, width, height);
  for (const blade of blades) {
    blade.depth = Math.cos(blade.angle + rotation);
    blade.side = Math.sin(blade.angle + rotation);
  }
  blades.sort((a, b) => a.depth - b.depth);
  for (const blade of blades) paintBlade(ctx, blade, reveal, tones.get(blade.type)!);
}

// Keep animation outside React. The canvas only needs frames while the plates
// are opening, moving under the pointer or settling into a new selection.
export function createBalanceDial(canvas: HTMLCanvasElement, select: (id: string) => void, preview?: (index: number) => void) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const tones = materials(canvas);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let sectors: Sector[] = [];
  let blades: Blade[] = [];
  let active = 0;
  let hover = -1;
  function setHover(next: number) {
    if (hover === next) return;
    hover = next;
    preview?.(next);
    schedule();
  }
  let direction = 1;
  let pointer: { id: number; x: number } | null = null;
  let drag = 0;
  let rotation = 0;
  let target = 0;
  let reveal = 0;
  let lastTime = 0;
  let frame = 0;
  let visible = false;

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frame = 0;
    if (!visible || !ctx) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.06) : 1 / 60;
    lastTime = now;
    const still = reduced.matches;
    reveal = still ? 1 : Math.min(1, reveal + dt / DURATION.chart);
    const difference = target + drag - rotation;
    const moving = !still && Math.abs(difference) > 0.001;
    const rate = pointer ? DURATION.fast : DURATION.slow;
    rotation += difference * (moving ? 1 - Math.exp(-dt * 6 / rate) : 1);

    let settling = false;
    const ease = 1 - Math.exp(-dt * 6 / DURATION.moderate);
    for (const blade of blades) {
      const lift = Number(blade.index === active) + (!still && blade.index === hover ? 0.15 : 0);
      if (still || Math.abs(lift - blade.lift) < 0.003) {
        blade.lift = lift;
      } else {
        blade.lift += (lift - blade.lift) * ease;
        settling = true;
      }
    }
    paintDial(ctx, blades, rotation, reveal, tones);
    if (reveal < 1 || moving || settling) schedule();
    else lastTime = 0;
  }

  function update(next: Sector[], selected: number, rtl: boolean) {
    direction = rtl ? -1 : 1;
    const initial = !sectors.length;
    if (sectors !== next) {
      sectors = next;
      blades = buildBlades(next);
      for (const blade of blades) blade.lift = Number(blade.index === selected);
    }
    active = selected;
    setHover(-1);
    const sector = sectors[active]!;
    if (sector.share) {
      const angle = 0.32 - turn * (sector.start + sector.share / 2);
      if (initial) rotation = angle + 0.85;
      // Take the short path, including when wrapping past the last account.
      target = angle + turn * Math.round((rotation - angle) / turn);
    }
    schedule();
  }

  function hit(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.x) * width / rect.width - width / 2;
    const y = ((event.clientY - rect.y) * height / rect.height - height / 2) / tilt;
    if (Math.abs(Math.hypot(x, y) - radius) > 52) return -1;
    const position = (Math.atan2(x, y) - rotation) / turn;
    const fraction = position - Math.floor(position);
    return sectors.findIndex(({ start, share }) => fraction >= start && fraction < start + share);
  }

  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || sectors.length < 2) return;
    setHover(-1);
    pointer = { id: event.pointerId, x: event.clientX };
    canvas.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent) {
    if (pointer) {
      if (pointer.id !== event.pointerId || reduced.matches) return;
      drag = direction * Math.tanh((event.clientX - pointer.x) / 130);
      setHover(-1);
      schedule();
    } else if (event.pointerType === "mouse") {
      setHover(hit(event));
    }
  }
  function clearHover() {
    setHover(-1);
  }
  function end(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return;
    const delta = event.clientX - pointer.x;
    pointer = null;
    drag = 0;
    setHover(-1);
    schedule();
    if (event.type !== "pointerup") return;
    const step = Math.abs(delta) >= 26 ? -Math.sign(delta) * direction : 0;
    const index = step ? (active + step + sectors.length) % sectors.length : hit(event);
    if (index >= 0) select(sectors[index]!.id);
  }

  const sizing = new ResizeObserver(([entry]) => {
    if (!entry?.contentRect.width) return;
    const ratio = Math.min(devicePixelRatio, 2.5);
    canvas.width = Math.round(entry.contentRect.width * ratio);
    canvas.height = Math.round(entry.contentRect.height * ratio);
    schedule();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    schedule();
  });
  sizing.observe(canvas);
  visibility.observe(canvas);
  const events = new AbortController();
  const options = { signal: events.signal };
  reduced.addEventListener("change", schedule, options);
  document.addEventListener("visibilitychange", schedule, options);
  canvas.addEventListener("pointerdown", start, options);
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("pointerleave", clearHover, options);
  canvas.addEventListener("pointerup", end, options);
  canvas.addEventListener("pointercancel", end, options);
  canvas.addEventListener("lostpointercapture", end, options);
  return {
    update,
    dispose() {
      cancelAnimationFrame(frame);
      sizing.disconnect();
      visibility.disconnect();
      events.abort();
    },
  };
}
