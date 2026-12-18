"use client";

import { useEffect, useId, useRef, useState } from "react";

const MAX_DEPTH = 113;
const MIN_DEPTH = 12;
const DESCEND_MS = 14000;
const TURN_MS = 2000;
const ASCEND_MS = 14000;
const TOTAL_MS = DESCEND_MS + TURN_MS + ASCEND_MS;

const MARKS = [0, 20, 40, 60, 80, 100, 120] as const;

type Phase = "descend" | "turn" | "ascend";

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/** Premium hero depth tape + CWT diver with turnaround (desktop HUD). */
export function HeroDepthHud() {
  const [depth, setDepth] = useState(18);
  const [progress, setProgress] = useState(0.12);
  /** 0° = head-down (descent); 180° = head-up (ascent). */
  const [orientDeg, setOrientDeg] = useState(0);
  const [phase, setPhase] = useState<Phase>("descend");
  const reduceMotion = useRef(false);

  useEffect(() => {
    reduceMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion.current) {
      setDepth(MAX_DEPTH);
      setProgress(0.72);
      setOrientDeg(0);
      setPhase("descend");
      return;
    }

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) % TOTAL_MS;

      if (elapsed < DESCEND_MS) {
        const local = elapsed / DESCEND_MS;
        const p = easeInOutCubic(local);
        setPhase("descend");
        setProgress(p);
        setOrientDeg(0);
        setDepth(Math.round(MIN_DEPTH + p * (MAX_DEPTH - MIN_DEPTH)));
      } else if (elapsed < DESCEND_MS + TURN_MS) {
        const local = (elapsed - DESCEND_MS) / TURN_MS;
        const turned = easeInOutQuad(local);
        setPhase("turn");
        setProgress(1);
        setOrientDeg(turned * 180);
        setDepth(MAX_DEPTH);
      } else {
        const local = (elapsed - DESCEND_MS - TURN_MS) / ASCEND_MS;
        const p = easeInOutCubic(1 - local);
        setPhase("ascend");
        setProgress(p);
        setOrientDeg(180);
        setDepth(Math.round(MIN_DEPTH + p * (MAX_DEPTH - MIN_DEPTH)));
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const travelerTop = `calc(8% + ${progress * 68}%)`;

  return (
    <div className="hero-hud" aria-hidden="true">
      <div className="hero-hud__glow" />
      <div className="hero-hud__haze" />

      <div className="hero-hud__tape">
        <div className="hero-hud__cable" />
        <div className="hero-hud__cable-core" />
        <ul className="hero-hud__marks">
          {MARKS.map((m) => (
            <li
              key={m}
              className="hero-hud__mark"
              style={{ top: `${(m / 120) * 100}%` }}
            >
              <span className="hero-hud__tick hero-hud__tick--major" />
              <span className="hero-hud__label">{m}</span>
            </li>
          ))}
          {Array.from({ length: 24 }, (_, i) => {
            const m = (i + 1) * 5;
            if (m % 20 === 0 || m > 120) return null;
            return (
              <li
                key={`m-${m}`}
                className="hero-hud__mark hero-hud__mark--minor"
                style={{ top: `${(m / 120) * 100}%` }}
              >
                <span className="hero-hud__tick" />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="hero-hud__traveler" style={{ top: travelerTop }}>
        <span
          className={`hero-hud__wake${phase === "ascend" ? " hero-hud__wake--up" : ""}`}
        />
        <span className="hero-hud__bubble hero-hud__bubble--a" />
        <span className="hero-hud__bubble hero-hud__bubble--b" />
        <span className="hero-hud__bubble hero-hud__bubble--c" />
        <div
          className={`hero-hud__diver-orient${phase === "turn" ? " is-turning" : ""}`}
          style={{ transform: `rotate(${orientDeg}deg)` }}
        >
          <HeroDiverSilhouette className="hero-hud__diver" />
        </div>
        <div className="hero-hud__readout">
          <div className="hero-hud__readout-depth">
            <b className="num">{depth}</b>
            <span>m</span>
          </div>
          <div className="hero-hud__readout-meta">
            <span className="hero-hud__pill">CWT</span>
            <span>Roatan · Diveye</span>
          </div>
          <span className="hero-hud__needle" />
        </div>
      </div>

      <div className="hero-hud__caption">
        <span>Depth</span>
        <span>0 — 120 m</span>
      </div>
    </div>
  );
}

/**
 * Illustrated CWT freediver (head-down along +Y): suit, arms, monofin, hood/mask.
 * Opaque graphic — not a glowing ghost blob.
 */
function HeroDiverSilhouette({ className = "" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const suit = `hd-suit-${uid}`;
  const fin = `hd-fin-${uid}`;
  const skin = `hd-skin-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 88 210"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={suit} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#3a4a56" />
          <stop offset="45%" stopColor="#1e2a34" />
          <stop offset="100%" stopColor="#121a22" />
        </linearGradient>
        <linearGradient id={fin} x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stopColor="#2aa8bc" />
          <stop offset="55%" stopColor="#5fd0e0" />
          <stop offset="100%" stopColor="#b8eef6" />
        </linearGradient>
        <linearGradient id={skin} x1="30%" y1="0%" x2="70%" y2="100%">
          <stop offset="0%" stopColor="#e8c4a8" />
          <stop offset="100%" stopColor="#c99572" />
        </linearGradient>
      </defs>

      {/* Monofin blade (trailing toward surface) */}
      <path
        d="M44 6c-16 4-28 18-30 36 10-6 20-10 30-12 10 2 20 6 30 12-2-18-14-32-30-36Z"
        fill={`url(#${fin})`}
      />
      <path
        d="M44 14c-10 3-18 12-19 24 6-3 12-6 19-7 7 1 13 4 19 7-1-12-9-21-19-24Z"
        fill="#e7f9fc"
        opacity="0.35"
      />
      <path
        d="M44 16v28"
        stroke="#1a7a8a"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Foot pocket / ankles */}
      <path
        d="M37 40c1.2 10 1.6 18 1.8 24h12.4c.2-6 .6-14 1.8-24-2.8-1.2-13.4-1.2-16 0Z"
        fill={`url(#${suit})`}
      />

      {/* Legs (together) */}
      <path
        d="M35 62c1.4 20 2 36 2.4 48h13.2c.4-12 1-28 2.4-48-3-1.6-15-1.6-17.8 0Z"
        fill={`url(#${suit})`}
      />
      {/* Suit seam */}
      <path
        d="M44 64v44"
        stroke="#4a5c6a"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.5"
      />

      {/* Hips + torso */}
      <path
        d="M31 106c2 18 3 32 3.4 44h21.2c.4-12 1.4-26 3.4-44-4-2.6-24-2.6-28 0Z"
        fill={`url(#${suit})`}
      />
      {/* Chest panel highlight */}
      <path
        d="M37 110c1 14 1.5 26 1.8 36h12.4c.3-10 .8-22 1.8-36-2.4-1.2-13.6-1.2-16 0Z"
        fill="#2c3a46"
      />

      {/* Arms tucked in streamline along the flanks */}
      <path
        d="M32 116c-3.5 12-4.5 24-3.5 34 2.5 1 5.5-1 7-5 .5-10 .2-20-.5-29Z"
        fill={`url(#${suit})`}
      />
      <ellipse cx="30" cy="152" rx="2.8" ry="3.2" fill={`url(#${skin})`} />
      <path
        d="M56 116c3.5 12 4.5 24 3.5 34-2.5 1-5.5-1-7-5-.5-10-.2-20 .5-29Z"
        fill={`url(#${suit})`}
      />
      <ellipse cx="58" cy="152" rx="2.8" ry="3.2" fill={`url(#${skin})`} />

      {/* Neck */}
      <path
        d="M39 148c.4 6 .6 10 .8 13h8.4c.2-3 .4-7 .8-13-1.8-.9-8.2-.9-10 0Z"
        fill={`url(#${suit})`}
      />

      {/* Hood */}
      <path
        d="M33 158c2-7 7-12 11-13 4 1 9 6 11 13-3.2 2.4-15.6 2.4-22 0Z"
        fill={`url(#${suit})`}
      />
      {/* Face / head (pointing to depth) */}
      <ellipse cx="44" cy="172" rx="10" ry="13" fill={`url(#${skin})`} />
      {/* Hood edge over forehead */}
      <path
        d="M34.5 164c2.5-4 6-6.5 9.5-7 3.5.5 7 3 9.5 7-3 1.6-13 1.6-19 0Z"
        fill="#1a2530"
      />
      {/* Low-volume mask */}
      <path
        d="M36 170c1.5 6 4.8 10 8 11 3.2-1 6.5-5 8-11-2.8-2.2-10.4-2.2-16 0Z"
        fill="#0a1218"
      />
      <ellipse cx="44" cy="171.5" rx="5.5" ry="4" fill="#3cc8dc" opacity="0.55" />
      <path
        d="M40.5 170h7"
        stroke="#e8f7fb"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Nose tip toward depth */}
      <ellipse cx="44" cy="182" rx="2.2" ry="2.8" fill={`url(#${skin})`} />
    </svg>
  );
}
