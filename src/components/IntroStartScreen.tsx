import React, { useEffect, useRef, useState } from 'react';
import { Gamepad2, Maximize2, Minimize2, Play, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  getConnectedGamepads,
  isGamepadButtonPressed,
  isGamepadStartPressed,
} from '../utils/gamepadInput';
import { loadGameSettings, saveGameSettings } from '../utils/gameSettings';
import { soundEngine } from '../utils/soundEngine';
import { isNativeFullscreen, requestAppFullscreen, useAppFullscreen } from '../utils/fullscreen';

interface IntroStartScreenProps {
  onStart: () => void;
}

const INTRO_ARTWORK_URL = '/assets/aistudio/WhatsApp_Image_2026-12-14_at_21.27.20_7f40ce1b.jpeg';

export const IntroStartScreen: React.FC<IntroStartScreenProps> = ({ onStart }) => {
  const [stage, setStage] = useState<'intro' | 'start'>('intro');
  const [padLabel, setPadLabel] = useState<string>('');
  const [audioMuted, setAudioMuted] = useState<boolean>(
    () => !loadGameSettings().musicEnabled && !loadGameSettings().sfxEnabled
  );
  const { isFullscreen, toggleFullscreen } = useAppFullscreen();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startedRef = useRef(false);
  const userToggledFsRef = useRef(false);
  const stageRef = useRef<'intro' | 'start'>('intro');
  stageRef.current = stage;

  const ensureNativeFullscreenIfWanted = () => {
    if (userToggledFsRef.current || isNativeFullscreen()) return;
    void requestAppFullscreen(document.documentElement, { cssFallback: false });
  };

  const commitStart = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    ensureNativeFullscreenIfWanted();
    soundEngine.unlockAndStartMusicIfEnabled();
    soundEngine.playMenuConfirm();
    onStart();
  };

  const skipIntroToStart = () => {
    ensureNativeFullscreenIfWanted();
    if (stageRef.current === 'intro') {
      soundEngine.unlockAndStartMusicIfEnabled();
      soundEngine.playTabSwitch();
      setStage('start');
    }
  };

  // Attempt fullscreen immediately on mount and seamlessly on the very first user interaction
  useEffect(() => {
    void requestAppFullscreen(document.documentElement, { cssFallback: false });

    const onFirstGesture = () => {
      if (!userToggledFsRef.current && !isNativeFullscreen()) {
        void requestAppFullscreen(document.documentElement, { cssFallback: false });
      }
    };

    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  // Automatic transition from ~4.3s cinematic intro sequence to the Start Screen
  // (NEVER auto-enters the main menu — always waits for user input on the Start Screen)
  useEffect(() => {
    if (stage !== 'intro') return;
    const timer = window.setTimeout(() => {
      setStage('start');
    }, 4300);
    return () => window.clearTimeout(timer);
  }, [stage]);

  // Lightweight 60fps Canvas stadium floodlights, night pitch, particles & flying soccer ball trail
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');

    let rafId = 0;
    let disposed = false;
    const startTime = performance.now();

    const particles = Array.from({ length: 44 }, (_, i) => ({
      xNorm: ((i * 73) % 100) / 100,
      yNorm: ((i * 37) % 100) / 100,
      speed: 0.014 + (i % 5) * 0.005,
      size: 1.2 + (i % 3) * 0.9,
      color:
        i % 4 === 0
          ? 'rgba(250, 204, 21, 0.68)'
          : i % 4 === 1
            ? 'rgba(16, 185, 129, 0.62)'
            : i % 4 === 2
              ? 'rgba(56, 189, 248, 0.58)'
              : 'rgba(255, 255, 255, 0.5)',
    }));

    let beamGrads: CanvasGradient[] = [];
    let beamLen = 1000;
    let cachedBallGlow: CanvasGradient | null = null;
    let cachedBallRadius = 12;

    const rebuildStaticBackdrop = (w: number, h: number) => {
      bgCanvas.width = w;
      bgCanvas.height = h;
      beamLen = Math.hypot(w, h) * 1.1;

      const beamColors = [
        'rgba(255, 255, 255, 0.18)',
        'rgba(250, 204, 21, 0.14)',
        'rgba(16, 185, 129, 0.11)',
        'rgba(56, 189, 248, 0.12)',
      ];
      beamGrads = beamColors.map((colorInner) => {
        const g = ctx.createLinearGradient(0, 0, beamLen, 0);
        g.addColorStop(0, colorInner);
        g.addColorStop(0.55, 'rgba(186, 230, 253, 0.06)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        return g;
      });

      cachedBallRadius = Math.max(9, Math.min(w, h) * 0.018);
      const ballGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, cachedBallRadius * 2.4);
      ballGlow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      ballGlow.addColorStop(0.45, 'rgba(56, 189, 248, 0.45)');
      ballGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      cachedBallGlow = ballGlow;

      if (!bgCtx) return;

      // Night stadium sky gradient (blue -> deep emerald night)
      const skyGrad = bgCtx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#020714');
      skyGrad.addColorStop(0.55, '#071834');
      skyGrad.addColorStop(0.84, '#082c2b');
      skyGrad.addColorStop(1, '#04120c');
      bgCtx.fillStyle = skyGrad;
      bgCtx.fillRect(0, 0, w, h);

      // Floodlight tower halos
      const drawTowerGlow = (tx: number, ty: number, r: number, color: string) => {
        const g = bgCtx.createRadialGradient(tx, ty, 0, tx, ty, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.22, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bgCtx.fillStyle = g;
        bgCtx.beginPath();
        bgCtx.arc(tx, ty, r, 0, Math.PI * 2);
        bgCtx.fill();
      };
      drawTowerGlow(w * 0.08, h * 0.08, w * 0.11, 'rgba(186, 230, 253, 0.35)');
      drawTowerGlow(w * 0.92, h * 0.08, w * 0.11, 'rgba(253, 224, 71, 0.32)');

      // Stadium crowd silhouette bowl along horizon
      const horizonY = h * 0.76;
      bgCtx.fillStyle = 'rgba(3, 8, 20, 0.85)';
      bgCtx.beginPath();
      bgCtx.moveTo(0, horizonY);
      bgCtx.quadraticCurveTo(w * 0.5, horizonY - h * 0.08, w, horizonY);
      bgCtx.lineTo(w, h);
      bgCtx.lineTo(0, h);
      bgCtx.closePath();
      bgCtx.fill();

      // Illuminated emerald turf strip & crisp white pitch perspective lines
      const turfGrad = bgCtx.createLinearGradient(0, horizonY, 0, h);
      turfGrad.addColorStop(0, '#0a3d24');
      turfGrad.addColorStop(0.5, '#0f5c35');
      turfGrad.addColorStop(1, '#062616');
      bgCtx.fillStyle = turfGrad;
      bgCtx.fillRect(0, horizonY, w, h - horizonY);

      bgCtx.strokeStyle = 'rgba(241, 245, 249, 0.25)';
      bgCtx.lineWidth = Math.max(1.2, h * 0.0022);
      bgCtx.beginPath();
      bgCtx.moveTo(0, horizonY + 1);
      bgCtx.lineTo(w, horizonY + 1);
      bgCtx.stroke();

      // Center circle in perspective
      bgCtx.beginPath();
      bgCtx.ellipse(w * 0.5, h * 0.88, w * 0.14, h * 0.055, 0, 0, Math.PI * 2);
      bgCtx.stroke();
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(640, Math.floor(window.innerWidth * dpr));
      const h = Math.max(360, Math.floor(window.innerHeight * dpr));
      canvas.width = w;
      canvas.height = h;
      rebuildStaticBackdrop(w, h);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      rafId = 0;
      if (disposed || document.hidden) return;
      const w = canvas.width;
      const h = canvas.height;
      const t = (now - startTime) * 0.001;

      if (bgCtx) {
        ctx.drawImage(bgCanvas, 0, 0);
      } else {
        ctx.clearRect(0, 0, w, h);
      }

      // Sweeping stadium floodlight cones from top-left and top-right towers
      const drawBeam = (
        ox: number,
        oy: number,
        angle: number,
        spread: number,
        grad: CanvasGradient
      ) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(angle);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(beamLen, -spread);
        ctx.lineTo(beamLen, spread);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      if (beamGrads.length === 4) {
        drawBeam(w * 0.08, h * 0.08, 0.56 + Math.sin(t * 0.75) * 0.14, h * 0.24, beamGrads[0]);
        drawBeam(w * 0.92, h * 0.08, Math.PI - 0.56 + Math.cos(t * 0.65) * 0.14, h * 0.24, beamGrads[1]);
        drawBeam(w * 0.22, h * 0.04, 0.88 + Math.sin(t * 0.55 + 1) * 0.1, h * 0.16, beamGrads[2]);
        drawBeam(w * 0.78, h * 0.04, Math.PI - 0.88 + Math.cos(t * 0.55 + 2) * 0.1, h * 0.16, beamGrads[3]);
      }

      // Animated flying soccer ball + golden/blue comet trail during the opening bicycle kick arc
      const cycle = Math.min(1, (t % 4.5) / 2.6);
      const bx = w * (0.14 + cycle * 0.74);
      const by = h * (0.48 - Math.sin(cycle * Math.PI) * 0.27);
      const ballRadius = cachedBallRadius;

      if (t < 4.5 || stageRef.current === 'intro') {
        for (let k = 8; k >= 1; k--) {
          const prevC = Math.max(0, cycle - k * 0.025);
          const px = w * (0.14 + prevC * 0.74);
          const py = h * (0.48 - Math.sin(prevC * Math.PI) * 0.27);
          ctx.fillStyle = `rgba(250, 204, 21, ${(1 - k / 9) * 0.28})`;
          ctx.beginPath();
          ctx.arc(px, py, ballRadius * (1 - k * 0.07), 0, Math.PI * 2);
          ctx.fill();
        }
        // Highlighted spinning soccer ball
        if (cachedBallGlow) {
          ctx.save();
          ctx.translate(bx, by);
          ctx.fillStyle = cachedBallGlow;
          ctx.beginPath();
          ctx.arc(0, 0, ballRadius * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(bx, by, ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Floating green/yellow/blue/gold stadium lights & particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const py = ((p.yNorm - t * p.speed) % 1 + 1) % 1;
        const px = p.xNorm + Math.sin(t * 0.9 + i) * 0.012;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px * w, py * h, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    const handleVisibility = () => {
      if (!document.hidden && !disposed && !rafId) {
        rafId = requestAnimationFrame(draw);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    rafId = requestAnimationFrame(draw);
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Keyboard (ESPAÇO / Enter) & Gamepad (START / ✕) listener
  useEffect(() => {
    const mountedAt = performance.now();

    const onKeyDown = (e: KeyboardEvent) => {
      if (performance.now() - mountedAt < 180) return;
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (stageRef.current === 'intro') {
          skipIntroToStart();
        } else {
          commitStart();
        }
      }
    };

    let prevStart = true;
    let prevConfirm = true;
    const poll = window.setInterval(() => {
      if (document.hidden) return;
      const pads = getConnectedGamepads();
      const pad = pads[0];
      if (!pad) {
        setPadLabel('');
        prevStart = false;
        prevConfirm = false;
        return;
      }
      setPadLabel(pad.id);
      if (performance.now() - mountedAt < 250) {
        const b = loadGameSettings().gamepadBindings;
        prevStart = isGamepadStartPressed(pad, b);
        prevConfirm = isGamepadButtonPressed(pad, b.uiConfirm ?? 0);
        return;
      }
      const b = loadGameSettings().gamepadBindings;
      const startNow = isGamepadStartPressed(pad, b);
      const confirmNow = isGamepadButtonPressed(pad, b.uiConfirm ?? 0);
      if ((startNow && !prevStart) || (confirmNow && !prevConfirm)) {
        if (stageRef.current === 'intro') {
          skipIntroToStart();
        } else {
          commitStart();
        }
      }
      prevStart = startNow;
      prevConfirm = confirmNow;
    }, 45);

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearInterval(poll);
    };
  }, []);

  const handleToggleAudio = (e: React.MouseEvent) => {
    e.stopPropagation();
    const cur = loadGameSettings();
    const enable = audioMuted;
    const next = { ...cur, musicEnabled: enable, sfxEnabled: enable };
    saveGameSettings(next);
    soundEngine.syncSettings(next);
    setAudioMuted(!enable);
    if (enable) {
      soundEngine.unlockAndStartMusicIfEnabled();
      soundEngine.playTabSwitch();
    }
  };

  const handleToggleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    userToggledFsRef.current = true;
    soundEngine.playMenuConfirm();
    void toggleFullscreen();
  };

  return (
    <div
      data-gp-custom="active"
      onContextMenu={(e) => {
        e.preventDefault();
        if (stage === 'intro') {
          skipIntroToStart();
        } else {
          commitStart();
        }
      }}
      onClick={() => {
        ensureNativeFullscreenIfWanted();
        if (stage === 'intro') {
          skipIntroToStart();
        }
      }}
      className="fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#020714] text-white select-none flex flex-col items-center justify-between px-4 py-5 sm:py-7"
    >
      {/* Animated Night Stadium Backdrop */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 h-full w-full"
      />

      {/* Subtle PS2 Scanlines + Brazilian Color Vignette */}
      <div className="pointer-events-none fixed inset-0 ps2-scanlines opacity-55" />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(250, 204, 21, 0.12) 0%, rgba(16, 185, 129, 0.10) 36%, rgba(2, 7, 20, 0.78) 85%)',
        }}
      />

      {/* Top Broadcast Strip */}
      <div className="relative z-20 w-full max-w-5xl flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-sm border border-amber-400/50 bg-[#07152b]/90 px-3 py-1.5 shadow-lg">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span className="font-mono text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-200">
            Edição Clássica PS2 · Brasil
          </span>
        </div>

        <div className="flex items-center gap-2">
          {padLabel && (
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-sm border border-emerald-400/45 bg-[#061822]/90 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>Controle Conectado</span>
            </div>
          )}
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
              isFullscreen
                ? 'border-amber-400/70 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                : 'border-slate-600/80 bg-[#081326]/90 text-slate-200 hover:border-amber-400 hover:text-white'
            }`}
            title={isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Sair Tela Cheia' : 'Tela Cheia'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleAudio}
            className="inline-flex items-center gap-1.5 rounded-sm border border-slate-600/80 bg-[#081326]/90 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-400 hover:text-white cursor-pointer"
            title={audioMuted ? 'Ativar Áudio' : 'Silenciar Áudio'}
          >
            {audioMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span className="hidden sm:inline">{audioMuted ? 'Mudo' : 'Som'}</span>
          </button>
        </div>
      </div>

      {/* Center Hero: Animated Bicycle Kick Logo Showcase + Title Entrance */}
      <div className="relative z-20 flex flex-col items-center justify-center text-center max-w-3xl w-full my-auto py-3">
        {/* Animated Stadium Spotlight Ring + Bicycle Kick Artwork */}
        <div className="relative flex items-center justify-center mb-4 sm:mb-5">
          {/* Outer Gold/Green/Blue Aura */}
          <div className="intro-aura-spin pointer-events-none absolute -inset-4 sm:-inset-5 rounded-2xl opacity-85" />

          {/* Main Animated Artwork Card */}
          <div className="intro-bicycle-motion relative overflow-hidden rounded-xl border-2 border-amber-400/85 bg-[#061224] shadow-[0_0_55px_rgba(250,204,21,0.34),0_0_95px_rgba(16,185,129,0.22)]">
            <img
              src={INTRO_ARTWORK_URL}
              alt="Futebol Manager Brasil - Bicicleta Acrobática"
              className="w-[240px] h-[240px] sm:w-[310px] sm:h-[310px] object-cover block"
            />
            {/* Live Shimmering Floodlight Sweep across the artwork */}
            <div className="intro-light-sweep pointer-events-none absolute inset-0" />
            {/* Animated Flying Ball Highlight Pulse over upper right corner */}
            <div className="intro-ball-glint pointer-events-none absolute top-[6%] right-[6%] h-10 w-10 rounded-full" />
          </div>
        </div>

        {/* Animated Brand Title */}
        <div className="intro-title-reveal space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-sm bg-gradient-to-r from-emerald-600/35 via-amber-500/25 to-sky-600/35 border border-amber-300/45 mb-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            <span className="h-2 w-2 rounded-full bg-sky-400" />
            <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.26em] text-amber-200">
              Abertura Oficial
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-black italic uppercase tracking-wider leading-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]">
            <span className="text-white">FUTEBOL </span>
            <span className="text-amber-300">MANAGER </span>
            <span className="text-emerald-400">BRASIL</span>
          </h1>
        </div>

        {/* Start Screen Call-To-Action (Shown immediately after intro or skip — never auto-starts!) */}
        {stage === 'intro' ? (
          <div className="mt-5 flex flex-col items-center gap-2.5 ps2-screen-enter">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase tracking-[0.22em] text-sky-200">
              <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
              <span>Preparando Entrada no Estádio...</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  skipIntroToStart();
                }}
                className="rounded-sm border border-white/25 bg-black/55 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-200 hover:border-amber-300 hover:text-white cursor-pointer"
              >
                Pular Intro (ESPAÇO / Clique)
              </button>
              <button
                type="button"
                data-gp-start="true"
                onClick={(e) => {
                  e.stopPropagation();
                  commitStart();
                }}
                className="ps2-action-gold inline-flex items-center gap-1.5 rounded-sm px-5 py-1.5 text-xs font-black uppercase tracking-widest cursor-pointer shadow-xl"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                INICIAR
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex flex-col items-center gap-3 ps2-screen-enter">
            <div className="ps2-start-pulse rounded-sm border-2 border-amber-300/90 bg-gradient-to-r from-[#071a33]/95 via-[#0a2a24]/95 to-[#071a33]/95 px-6 sm:px-9 py-2.5 shadow-[0_0_32px_rgba(250,204,21,0.3)]">
              <p className="font-display text-2xl sm:text-3xl font-black italic uppercase tracking-[0.16em] text-amber-300 drop-shadow">
                APERTE START PARA COMEÇAR
              </p>
            </div>

            <button
              type="button"
              data-gp-default="true"
              data-gp-start="true"
              onClick={(e) => {
                e.stopPropagation();
                commitStart();
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                commitStart();
              }}
              className="ps2-action-gold inline-flex items-center justify-center gap-2.5 rounded-sm px-10 py-3 font-display text-xl sm:text-2xl font-black uppercase tracking-[0.18em] text-slate-950 shadow-[0_8px_30px_rgba(250,204,21,0.48)] ring-2 ring-amber-200/70 cursor-pointer"
            >
              <Play className="h-5 w-5 fill-current" />
              INICIAR
            </button>

            <p className="text-[11px] sm:text-xs font-semibold text-slate-200 bg-black/60 border border-white/15 rounded-sm px-3.5 py-1">
              <span className="text-amber-300 font-bold">START</span> no controle ·{' '}
              <span className="text-emerald-300 font-bold">ESPAÇO</span> no teclado ·{' '}
              Clique em <span className="text-amber-300 font-bold">INICIAR</span> ou{' '}
              <span className="text-sky-300 font-bold">Botão Direito</span> do mouse
            </p>
          </div>
        )}
      </div>

      {/* Footer Classic PS2 Copyright/Edition Ribbon */}
      <div className="relative z-20 text-center text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400">
        Futebol Manager Brasil · Motor 3D Clássico PS2 · Todos os modos preservados
      </div>
    </div>
  );
};
