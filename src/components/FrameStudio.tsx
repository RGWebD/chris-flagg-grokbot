import { useEffect, useState } from "react";
import { extractPigments, type Swatch } from "../lib/pigments";

const FRAMES = [
  { id: "walnut", label: "Warm Walnut" },
  { id: "gold", label: "Antique Gold Leaf" },
  { id: "white", label: "Gallery White" },
  { id: "oak", label: "Raw Oak" },
] as const;

const LIGHTS = [
  { id: "spot", label: "Warm Gallery Spot" },
  { id: "day", label: "Natural Daylight" },
  { id: "evening", label: "Evening Studio" },
] as const;

type Props = {
  src: string;
  title: string;
  onClose: () => void;
};

export function FrameStudio({ src, title, onClose }: Props) {
  const [frame, setFrame] = useState<(typeof FRAMES)[number]["id"]>("walnut");
  const [light, setLight] = useState<(typeof LIGHTS)[number]["id"]>("spot");
  const [zoom, setZoom] = useState(1);
  const [swatches, setSwatches] = useState<Swatch[]>([]);

  useEffect(() => {
    extractPigments(src).then(setSwatches).catch(() => setSwatches([]));
  }, [src]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`framer light-${light}`}
        role="dialog"
        aria-label={`Frame ${title} in studio`}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="framer-head">
          <div>
            <p className="eyebrow">Frame in Studio</p>
            <h2>{title}</h2>
          </div>
          <button type="button" className="text-btn" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="framer-body">
        <div className="framer-stage">
          <div className={`museum-frame frame-${frame}`}>
            <div className="museum-mat">
              <img
                src={src}
                alt={title}
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
          </div>
        </div>
        <div className="framer-controls">
          <fieldset>
            <legend>Frame</legend>
            <div className="row wrap">
              {FRAMES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip ${frame === f.id ? "on" : ""}`}
                  onClick={() => setFrame(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Lighting</legend>
            <div className="row wrap">
              {LIGHTS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`chip ${light === l.id ? "on" : ""}`}
                  onClick={() => setLight(l.id)}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="zoom-label">
            Brushwork zoom
            <input
              type="range"
              min={1}
              max={2.4}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
          </label>
          <div>
            <p className="eyebrow">Watercolor Pigment Swatches</p>
            <div className="swatches">
              {swatches.map((s) => (
                <div key={s.hex} className="swatch">
                  <span style={{ background: s.hex }} />
                  <small>
                    {s.name}
                    <br />
                    {s.hex}
                  </small>
                </div>
              ))}
              {!swatches.length && <p className="muted">Reading pigment from the painting…</p>}
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
