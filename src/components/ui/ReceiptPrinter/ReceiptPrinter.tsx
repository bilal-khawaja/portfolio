/**
 * Receipt Printer. Designed & built by Aakash Mehra.
 *
 * A thermal printer seen from above, its paper slot facing down the screen. Press the red PRINT
 * button and the feed motor whirs while a receipt feeds smoothly down out of the slot, header first.
 * The paper is one continuous strip: press PRINT mid-print and it stops where it is; press it again
 * (or after it finishes) and a whole new receipt prints on, joined to what's already out. Pull the
 * strip (down or sideways) and it tears off along a zigzag edge and flies away.
 *
 * Every size is a multiple of --u, so the whole thing scales with the viewport. Sounds are
 * synthesized with WebAudio, so there are no asset files.
 *
 * Adapted for this portfolio: it prints a resume, which downloads when torn off, and the stage is
 * see-through so it can stand in the middle of the footer.
 */
"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  MotionConfig,
  animate,
  motion,
  motionValue,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

export type ReceiptPrinterProps = {
  /** Picture of the page that is printed, and its width / height */
  page: string;
  pageRatio: number;
  /** File handed to the visitor when the paper is torn off */
  file: string;
  fileName: string;
  className?: string;
};

/** One design unit. The stage is 440 units wide and as tall as its parent. */
const u = (n: number) => `calc(var(--u) * ${n})`;
const W = 560;
const PRINTER_TOP = 290;
const SLOT_Y = PRINTER_TOP + 190; // where the paper comes out
const PAPER_W = 360;
const PAPER_X = (W - PAPER_W) / 2;
/** Room left under the paper for what sits at the bottom of the parent */
const FLOOR = "10rem";

type Receipt = {
  id: number;
  frac: MotionValue<number>;
};
type Phase = "idle" | "printing" | "stopped";

export function ReceiptPrinter({
  page,
  pageRatio,
  file,
  fileName,
  className,
}: ReceiptPrinterProps) {
  // The paper is one continuous strip: every print joins a new receipt onto the end of it.
  const [strip, setStrip] = useState([] as Receipt[]);
  const [flying, setFlying] = useState(
    null as null | {
      /** Size of the torn-off paper, in px */
      width: number;
      height: number;
      x: number;
      y: number;
      vx: number;
      vy: number;
    },
  );
  const [phase, setPhase] = useState("idle" as Phase);
  const [pressed, setPressed] = useState(false);
  const [soundOff, setSoundOff] = useState(false);
  const nextId = useRef(0);
  const feeding = useRef(null as null | { stop: () => void });

  const pullX = useMotionValue(0);
  const pullY = useMotionValue(0);
  const pullR = useTransform(pullX, (x) => x * -0.04);
  const drag = useRef(
    null as null | {
      x0: number;
      y0: number;
      lx: number;
      ly: number;
      lt: number;
      vx: number;
      vy: number;
    },
  );

  // Once the strip is longer than the room under the slot, it slides up under the printer,
  // so the end that is printing stays in view
  const roomRef = useRef(null as HTMLDivElement | null);
  const stripRef = useRef(null as HTMLDivElement | null);
  const shift = useMotionValue(0);
  const stripY = useTransform(() => shift.get() + pullY.get());
  const hasStrip = strip.length > 0;
  useLayoutEffect(() => {
    const room = roomRef.current;
    const el = stripRef.current;
    if (!hasStrip || !room || !el) {
      shift.set(0);
      return;
    }
    const ro = new ResizeObserver(() =>
      shift.set(Math.min(0, room.offsetHeight - el.offsetHeight)),
    );
    ro.observe(room);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasStrip, shift]);

  const feedSeconds = 3;

  useEffect(() => () => feeding.current?.stop(), []);

  /** Print a whole new receipt onto the end of the strip. */
  const printOne = () => {
    const r: Receipt = { id: nextId.current++, frac: motionValue(0) };
    setStrip((s) => [...s, r]);
    setPhase("printing");

    const dur = feedSeconds;
    const stopSound = sfx.feed(dur);
    // a steady feed: it eases off the line for a beat, runs at an even speed, then stops
    const a = animate(r.frac, 1, { duration: dur, ease: [0.4, 0, 0.9, 1] });
    feeding.current = {
      stop: () => {
        a.stop();
        stopSound();
      },
    };
    a.then(() => {
      if (r.frac.get() < 0.999) return; // stopped early
      feeding.current = null;
      setPhase("stopped");
      sfx.done();
    });
  };

  const stopFeed = () => {
    feeding.current?.stop();
    feeding.current = null;
    setPhase("stopped");
  };

  /** Rip the whole strip off at the slot; it flies away with the given velocity. */
  const tear = (vx: number, vy: number) => {
    if (!strip.length) return;
    feeding.current?.stop();
    feeding.current = null;
    sfx.rip();
    download(file, fileName);
    const el = stripRef.current;
    setFlying({
      width: el?.offsetWidth ?? 0,
      height: el?.offsetHeight ?? 0,
      x: pullX.get(),
      y: stripY.get(),
      vx,
      vy,
    });
    setStrip([]);
    setPhase("idle");
    pullX.set(0);
    pullY.set(0);
  };

  // PRINT: stops the feed if it's running, otherwise prints another receipt onto the strip.
  const print = () => {
    sfx.unlock();
    sfx.button();
    setPressed(true);
    setTimeout(() => setPressed(false), 140);
    if (phase === "printing") stopFeed();
    else setTimeout(printOne, 160);
  };

  /* Pulling the strip: it gives a little (it's still attached), then rips. */
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    sfx.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      x0: e.clientX,
      y0: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
      lt: e.timeStamp,
      vx: 0,
      vy: 0,
    };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dt = Math.max(1, e.timeStamp - d.lt);
    d.vx = ((e.clientX - d.lx) / dt) * 1000;
    d.vy = ((e.clientY - d.ly) / dt) * 1000;
    d.lx = e.clientX;
    d.ly = e.clientY;
    d.lt = e.timeStamp;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    // stretch with resistance; pushing it back into the printer does nothing
    pullX.set(dx * 0.3);
    pullY.set(Math.max(0, dy) * 0.3);
    if (Math.hypot(dx, Math.max(0, dy)) > 80) {
      drag.current = null;
      tear(d.vx || dx * 8, Math.max(d.vy, 300));
    }
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    animate(pullX, 0, { type: "spring", stiffness: 500, damping: 22 });
    animate(pullY, 0, { type: "spring", stiffness: 500, damping: 22 });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      tear(0, 900);
    }
  };

  const paper = { page, pageRatio };
  const hint =
    phase === "printing"
      ? "Printing… press print to stop"
      : strip.length
        ? "Pull to tear off and download"
        : "Press print to see my resume";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          // the thick lower edge of the printer, darker at night
          "pointer-events-none relative h-full w-full overflow-hidden font-sans text-[#2b2a27] [--printer-side:#c4b397] dark:[--printer-side:#a8967b]",
          className,
        )}
        style={
          {
            "--u": "min((100vw - 24px) * 0.75 / 560, 100svh / 1200)",
          } as CSSProperties
        }
      >
        {/* sound on / off */}
        <button
          type="button"
          onClick={() => {
            const next = !soundOff;
            setSoundOff(next);
            setMuted(next);
            if (!next) {
              sfx.unlock();
              sfx.button();
            }
          }}
          aria-label={soundOff ? "Turn sound on" : "Turn sound off"}
          aria-pressed={soundOff}
          className="pointer-events-auto absolute right-4 bottom-4 z-40 grid size-10 cursor-pointer place-items-center rounded-full bg-white/70 text-[#2b2a27] shadow-[0_1px_2px_rgb(0_0_0/0.08),0_6px_16px_-8px_rgb(0_0_0/0.3)] ring-1 ring-black/5 backdrop-blur transition-[transform,background-color] duration-200 hover:bg-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4231a]"
        >
          {soundOff ? (
            <VolumeX className="size-[18px]" strokeWidth={2} />
          ) : (
            <Volume2 className="size-[18px]" strokeWidth={2} />
          )}
        </button>

        <div
          className="absolute inset-y-0 left-1/2 -translate-x-1/2"
          style={{ width: u(W) }}
        >
          {/* the strip, feeding down out of the slot; clipped at the slot so it comes from inside */}
          <div
            ref={roomRef}
            className="pointer-events-none absolute z-10 overflow-hidden"
            style={{
              left: u(PAPER_X - 40),
              width: u(PAPER_W + 80),
              top: u(SLOT_Y),
              height: `calc(100% - ${u(SLOT_Y)} - ${FLOOR})`,
            }}
          >
            {hasStrip && (
              <motion.div
                ref={stripRef}
                role="button"
                tabIndex={0}
                aria-label="Resume. Pull it, or press Enter, to tear it off and download it."
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                onKeyDown={onKey}
                className="pointer-events-auto absolute top-0 cursor-grab touch-none outline-none focus-visible:ring-2 focus-visible:ring-[#d4231a]/60 active:cursor-grabbing"
                style={{
                  left: u(40),
                  width: u(PAPER_W),
                  x: pullX,
                  y: stripY,
                  rotate: pullR,
                  transformOrigin: "50% 0%",
                }}
              >
                <Strip strip={strip} paper={paper} />
              </motion.div>
            )}
          </div>

          {/* the strip that got torn off */}
          {flying && (
            <motion.div
              className="pointer-events-none absolute z-30"
              style={{
                left: u(PAPER_X),
                width: u(PAPER_W),
                top: u(SLOT_Y),
                transformOrigin: "50% 0%",
              }}
              initial={{
                x: flying.x,
                y: flying.y,
                rotate: flying.x * -0.04,
                opacity: 1,
              }}
              animate={{
                x: flying.x + flying.vx * 0.2,
                // a short drift: thrown far, it would be gone before the wave showed
                y: flying.y + Math.min(flying.vy * 0.12, 160) + 60,
                rotate:
                  flying.x * -0.04 -
                  flying.vx * 0.03 +
                  (flying.vx >= 0 ? -14 : 14),
                // stays solid long enough to be seen waving
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 1.8,
                ease: [0.2, 0.7, 0.3, 1],
                opacity: { duration: 1.8, times: [0, 0.65, 1] },
              }}
              onAnimationComplete={() => setFlying(null)}
            >
              <WavingPaper
                width={flying.width}
                height={flying.height}
                {...paper}
              />
            </motion.div>
          )}

          {/* ---- the printer, from above ---- */}
          <div
            className="absolute"
            style={{ left: u(20), top: u(PRINTER_TOP), width: u(520), height: u(240) }}
          >
            {/* body */}
            <div
              className="absolute inset-0"
              style={{
                // not quite even, as if shaped by hand
                borderRadius: `${u(58)} ${u(50)} ${u(62)} ${u(52)} / ${u(52)} ${u(60)} ${u(50)} ${u(58)}`,
                background: `${SPECKLE}, radial-gradient(120% 130% at 25% 15%, #fbf3e4 0%, #f1e6d4 45%, #dfd0b8 100%)`,
                boxShadow: clay(12, "var(--printer-side)"),
              }}
            />
            {/* lid seam */}
            <div
              className="absolute"
              style={{
                left: u(24),
                right: u(24),
                top: u(146),
                height: u(5),
                borderRadius: u(5),
                // a groove pressed into the clay with a tool
                background: "#d6c6ab",
                boxShadow: `inset 0 ${u(2)} ${u(2)} rgb(92 66 44 / 0.4), 0 ${u(2)} ${u(1)} rgb(255 248 232 / 0.9)`,
              }}
            />
            {/* paper slot */}
            <div
              className="absolute"
              style={{
                left: u(PAPER_X - 20 - 18),
                width: u(PAPER_W + 36),
                top: u(SLOT_Y - PRINTER_TOP - 7),
                height: u(18),
                borderRadius: u(9),
                background: "#4a3a34",
                boxShadow: `inset 0 ${u(5)} ${u(6)} rgb(20 12 10 / 0.75), 0 ${u(3)} ${u(2)} rgb(255 248 232 / 0.9)`,
              }}
            />
            {/* paper lip waiting in the slot */}
            {!strip.length && (
              <div
                className="absolute bg-[#fbfaf6]"
                style={{
                  left: u(PAPER_X - 20),
                  width: u(PAPER_W),
                  top: u(SLOT_Y - PRINTER_TOP),
                  height: u(9),
                  WebkitMask: ZIGZAG_BOTTOM,
                  mask: ZIGZAG_BOTTOM,
                }}
              />
            )}
            {/* status light */}
            <div
              className="absolute flex items-center"
              style={{ left: u(370), top: u(65), gap: u(8) }}
            >
              <motion.span
                className="block rounded-full"
                style={{ width: u(16), height: u(16), boxShadow: clay(2.5, "#1f7a36", 0.35) }}
                animate={
                  phase === "printing"
                    ? { backgroundColor: ["#ffab1f", "#9a6200", "#ffab1f"] }
                    : { backgroundColor: "#2fd35c" }
                }
                initial={false}
                transition={
                  phase === "printing"
                    ? { duration: 0.5, repeat: Infinity }
                    : { duration: 0.3 }
                }
              />
            </div>

            {/* PRINT button */}
            <button
              type="button"
              onClick={print}
              aria-label="Print resume"
              className="pointer-events-auto absolute grid cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4231a]"
              style={{
                left: u(420),
                top: u(40),
                width: u(72),
                height: u(72),
                background: "#d6c6ab",
                boxShadow: `inset 0 ${u(5)} ${u(7)} rgb(92 66 44 / 0.5), 0 ${u(2)} ${u(1)} rgb(255 248 232 / 0.9)`,
              }}
            >
              <span
                className="grid place-items-center rounded-full font-bold tracking-[0.14em] text-white transition-[transform,box-shadow,filter] duration-100"
                style={{
                  width: u(60),
                  height: u(60),
                  fontSize: u(12),
                  background: `${SPECKLE}, radial-gradient(circle at 35% 28%, #ff6a55 0%, #e5301f 55%, #bd1d10 100%)`,
                  boxShadow: clay(pressed ? 2 : 6, "#8e140b", 0.3),
                  transform: pressed ? `translateY(${u(4)}) scale(0.97)` : "none",
                  textShadow: `0 ${u(1.5)} 0 rgb(90 20 16 / 0.55)`,
                }}
              >
                PRINT
              </span>
            </button>

            {/* maker's mark */}
            <span
              aria-hidden
              className="absolute font-bold tracking-[-0.02em]"
              style={{
                left: u(34),
                top: u(62),
                fontSize: u(18),
                color: "#a8957a",
                textShadow: `0 ${u(1.5)} 0 rgb(255 248 232 / 0.95)`,
              }}
            >
              skyrmo
            </span>
          </div>

          {/* serrated tear bar over the slot, above the paper */}
          <div
            className="absolute z-20"
            style={{
              left: u(PAPER_X - 22),
              width: u(PAPER_W + 44),
              top: u(SLOT_Y + 5),
              height: u(9),
              background: "linear-gradient(180deg, #d9cdb8, #b9a78b)",
              WebkitMask: ZIGZAG_BOTTOM_SMALL,
              mask: ZIGZAG_BOTTOM_SMALL,
              filter: `drop-shadow(0 ${u(2.5)} ${u(1.5)} rgb(60 40 30 / 0.4))`,
            }}
          />

          {/* hint */}
          <motion.p
            key={hint}
            aria-live="polite"
            initial={{ opacity: 0, y: 4, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            className="absolute inset-x-0 text-center font-medium whitespace-nowrap text-[#f8f5ec] drop-shadow-[0_1px_3px_rgb(0_0_0/0.55)] drop-shadow-[0_2px_10px_rgb(0_0_0/0.6)]"
            style={{ top: u(PRINTER_TOP - 62), fontSize: u(24) }}
          >
            {hint}
          </motion.p>
        </div>
      </div>
    </MotionConfig>
  );
}

/* ---------------------------------------------------------------------------
 * The paper
 * ------------------------------------------------------------------------- */

const ZIGZAG_TOP =
  "conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) 50% / calc(var(--u) * 12) 100%";
const ZIGZAG_BOTTOM =
  "conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / calc(var(--u) * 12) 100%";

const ZIGZAG_BOTTOM_SMALL =
  "conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / calc(var(--u) * 6) 100%";

const SPECKLE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .32 0 0 0 0 .22 0 0 0 .35 -.08'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Surface of a lump of modelling clay: rounded light and shade, plus a thick lower side */
const clay = (depth: number, side: string, shine = 0.85) =>
  [
    `inset ${u(depth * 0.5)} ${u(depth * 0.6)} ${u(depth * 1.4)} rgb(255 248 232 / ${shine})`,
    `inset ${u(-depth * 0.5)} ${u(-depth * 0.8)} ${u(depth * 1.6)} rgb(92 66 44 / 0.3)`,
    `0 ${u(depth)} 0 ${side}`,
    `${u(depth * 1.2)} ${u(depth * 2.6)} ${u(depth * 3)} ${u(-depth * 0.4)} rgb(40 26 30 / 0.45)`,
  ].join(", ");

function download(file: string, fileName: string) {
  const a = document.createElement("a");
  a.href = file;
  a.download = fileName;
  a.click();
}

type PaperProps = {
  page: string;
  pageRatio: number;
};

const SLICES = 24;

/**
 * Torn-off paper, cut into thin bands that sway one after another, so a wave runs down the
 * sheet. It grows towards the free end. The animation is `paper-wave` in index.css
 */
function WavingPaper({
  width,
  height,
  page,
  pageRatio,
}: PaperProps & { width: number; height: number }) {
  const band = height / SLICES;
  return (
    <div style={{ height }}>
      {Array.from({ length: SLICES }, (_, i) => (
        <div
          key={i}
          className="paper-wave bg-white"
          style={
            {
              // a hair taller than its share, so no gaps show between bands
              height: band + 1,
              marginBottom: -1,
              backgroundImage: `url(${page})`,
              backgroundSize: `${width}px ${width / pageRatio}px`,
              backgroundPositionY: -i * band,
              animationDelay: `${(i / SLICES) * -1.1}s`,
              "--sway": `${4 + (i / SLICES) * 22}px`,
              ...(i === 0 && { WebkitMask: ZIGZAG_TOP, mask: ZIGZAG_TOP }),
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** The strip: receipts joined end to end, each shown as far as it has printed. */
function Strip({ strip, paper }: { strip: Receipt[]; paper: PaperProps }) {
  return (
    <div
      className="overflow-hidden"
      style={{
        boxShadow: `0 ${u(7)} 0 #d4d4d4, ${u(12)} ${u(22)} ${u(30)} ${u(-6)} rgb(40 26 30 / 0.4)`,
      }}
    >
      {strip.map((r, i) => (
        <Segment key={r.id} receipt={r} first={i === 0} paper={paper} />
      ))}
    </div>
  );
}

function Segment({
  receipt,
  first,
  paper,
}: {
  receipt: Receipt;
  first: boolean;
  paper: PaperProps;
}) {
  const inner = useRef(null as HTMLDivElement | null);
  const full = useMotionValue(0); // the whole receipt's height, measured
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    full.set(el.offsetHeight);
    const ro = new ResizeObserver(() => full.set(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [full]);
  // only the printed part exists yet; as it grows, everything above it rises out of the slot
  const height = useTransform(() => receipt.frac.get() * full.get());
  return (
    <motion.div className="relative overflow-hidden" style={{ height }}>
      <div ref={inner}>
        <Paper first={first} {...paper} />
      </div>
    </motion.div>
  );
}

function Paper({
  first,
  page,
  pageRatio,
}: PaperProps & { first?: boolean }) {
  return (
    <div className="relative bg-white">
      {/* sized before it loads, so the feed knows how far to run */}
      <img
        src={page}
        alt=""
        draggable={false}
        className="block w-full select-none"
        style={{ aspectRatio: pageRatio }}
      />
      {/* the top end of the strip curls a touch */}
      {first && (
        <div
          className="pointer-events-none absolute inset-x-0 top-0"
          style={{
            height: u(26),
            background:
              "linear-gradient(180deg, rgb(0 0 0 / 0.07), transparent)",
          }}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Sound: tiny WebAudio synth, created on the first touch
 * ------------------------------------------------------------------------- */

let audio: AudioContext | null = null;
const ac = () => (audio ??= new AudioContext());
let master: GainNode | null = null;
let muted = false;
/** Where every sound goes: one gain node, so muting silences everything at once. */
const globalOut = () => {
  const c = ac();
  if (!master) {
    master = c.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(c.destination);
  }
  return master;
};
const setMuted = (m: boolean) => {
  muted = m;
  if (master) master.gain.value = m ? 0 : 1;
};

function tone(
  freq: number,
  dur: number,
  o: { type?: OscillatorType; gain?: number; at?: number; to?: number } = {},
) {
  const c = ac();
  const t = c.currentTime + (o.at ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(freq, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.gain ?? 0.15, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(globalOut());
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(
  dur: number,
  o: {
    at?: number;
    gain?: number;
    freq?: number;
    type?: BiquadFilterType;
  } = {},
) {
  const c = ac();
  const t = c.currentTime + (o.at ?? 0);
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = o.type ?? "lowpass";
  f.frequency.value = o.freq ?? 800;
  const g = c.createGain();
  g.gain.setValueAtTime(o.gain ?? 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(globalOut());
  src.start(t);
}

const sfx = {
  unlock: () => void ac().resume(),
  button: () => {
    noise(0.02, { freq: 1300, type: "bandpass", gain: 0.6 });
    tone(230, 0.05, { gain: 0.08, to: 160 });
  },
  /** The print head and stepper: a fast buzzing chatter over a low motor hum. */
  /**
   * The feed motor: a filtered sawtooth whine, chopped fast like a stepper advancing line by line,
   * with a little paper hiss on top. Fades in and out. Returns a stop for when the feed is cut short.
   */
  feed: (dur: number) => {
    const c = ac();
    const t = c.currentTime;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.06, t + 0.06);
    out.gain.setValueAtTime(0.06, t + Math.max(0.07, dur - 0.1));
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(globalOut());

    const chop = c.createGain(); // swings 0.16..1 at the line rate
    chop.gain.value = 0.58;
    const lfo = c.createOscillator();
    lfo.type = "square";
    lfo.frequency.value = 34;
    const depth = c.createGain();
    depth.gain.value = 0.42;
    lfo.connect(depth).connect(chop.gain);
    chop.connect(out);

    const motor = c.createOscillator();
    motor.type = "sawtooth";
    motor.frequency.setValueAtTime(290, t);
    motor.frequency.linearRampToValueAtTime(320, t + dur);
    const body = c.createBiquadFilter();
    body.type = "bandpass";
    body.frequency.value = 1300;
    body.Q.value = 1.4;
    motor.connect(body).connect(chop);

    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const hiss = c.createBufferSource();
    hiss.buffer = buf;
    const air = c.createBiquadFilter();
    air.type = "bandpass";
    air.frequency.value = 5200;
    air.Q.value = 0.8;
    const hissGain = c.createGain();
    hissGain.gain.value = 0.35;
    hiss.connect(air).connect(hissGain).connect(chop);

    for (const n of [lfo, motor, hiss]) {
      n.start(t);
      n.stop(t + dur + 0.05);
    }
    return () => {
      const now = c.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(Math.max(out.gain.value, 0.0001), now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    };
  },
  done: () => {
    tone(1568, 0.09, { gain: 0.03 });
    tone(2093, 0.14, { at: 0.08, gain: 0.025 });
  },
  /** Paper tearing across the serrated bar: a quick run of uneven crackles. */
  rip: () => {
    for (let i = 0; i < 12; i++)
      noise(0.018 + Math.random() * 0.02, {
        at: i * 0.02 + Math.random() * 0.01,
        freq: 2200 + Math.random() * 3000,
        type: "highpass",
        gain: 0.25 + Math.random() * 0.3,
      });
  },
  cut: () => {
    noise(0.04, { freq: 3000, type: "highpass", gain: 0.5 });
    tone(900, 0.04, { gain: 0.05 });
  },
};
