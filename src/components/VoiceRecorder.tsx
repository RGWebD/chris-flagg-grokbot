import { useEffect, useRef, useState } from "react";

type Props = {
  onRecorded: (blob: Blob) => void;
  label?: string;
};

export function VoiceRecorder({ onRecorded, label = "Record a voice memo" }: Props) {
  const [status, setStatus] = useState<"idle" | "recording" | "paused" | "denied">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [preview, setPreview] = useState<string>("");
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const timer = useRef<number>(0);
  const startedAt = useRef(0);
  const pausedAccum = useRef(0);

  useEffect(() => () => cleanup(), []);

  const cleanup = () => {
    cancelAnimationFrame(raf.current);
    window.clearInterval(timer.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioCtx.current?.close().catch(() => undefined);
  };

  const drawWave = () => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const data = new Uint8Array(analyser.fftSize);
    const loop = () => {
      analyser.getByteTimeDomainData(data);
      ctx.fillStyle = "#FBF7EF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#9C5A3C";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < data.length; i += 1) {
        const x = (i / data.length) * canvas.width;
        const y = (data[i] / 255) * canvas.height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      raf.current = requestAnimationFrame(loop);
    };
    loop();
  };

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "";
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      mediaRef.current = recorder;
      chunks.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: recorder.mimeType || "audio/webm" });
        const url = URL.createObjectURL(blob);
        setPreview(url);
        onRecorded(blob);
        cleanup();
      };
      const ctx = new AudioContext();
      audioCtx.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      analyserRef.current = analyser;
      recorder.start();
      setStatus("recording");
      startedAt.current = Date.now();
      pausedAccum.current = 0;
      timer.current = window.setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAt.current - pausedAccum.current) / 1000));
      }, 250);
      drawWave();
    } catch {
      setStatus("denied");
    }
  };

  const pause = () => {
    mediaRef.current?.pause();
    setStatus("paused");
    pausedAccum.current -= Date.now();
  };

  const resume = () => {
    mediaRef.current?.resume();
    setStatus("recording");
    pausedAccum.current += Date.now();
  };

  const stop = () => {
    mediaRef.current?.stop();
    setStatus("idle");
    window.clearInterval(timer.current);
  };

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="recorder">
      <div className="recorder-head">
        <strong>{label}</strong>
        <span className="mono">
          {mm}:{ss}
        </span>
      </div>
      <canvas ref={canvasRef} width={640} height={72} className="wave" />
      {status === "denied" && (
        <p className="notice">
          Microphone access was not granted. You can still type, attach a file, or try recording again after allowing the mic.
        </p>
      )}
      <div className="row wrap">
        {status === "idle" && (
          <button type="button" className="btn" onClick={start}>
            Start recording
          </button>
        )}
        {status === "recording" && (
          <>
            <button type="button" className="btn ghost" onClick={pause}>
              Pause
            </button>
            <button type="button" className="btn" onClick={stop}>
              Stop
            </button>
          </>
        )}
        {status === "paused" && (
          <>
            <button type="button" className="btn" onClick={resume}>
              Resume
            </button>
            <button type="button" className="btn ghost" onClick={stop}>
              Stop
            </button>
          </>
        )}
        {status === "denied" && (
          <button type="button" className="btn ghost" onClick={start}>
            Try microphone again
          </button>
        )}
      </div>
      {preview && (
        <div className="audio-preview">
          <audio controls src={preview} />
          <a className="text-btn" href={preview} download="flagg-voice-memo.webm">
            Download memo
          </a>
        </div>
      )}
    </div>
  );
}
