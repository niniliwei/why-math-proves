import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine, type AudioCacheStats } from './audio/SoundEngine';
import { BottomCinemaDeck, TopStarRail, type PlaybackMode } from './components/CinemaChrome';
import { PlayIcon, SparkleIcon, GitHubIcon } from './components/Icons';
import { Act1NileRope } from './scenes/Act1NileRope';
import { Act2CircleParadox } from './scenes/Act2CircleParadox';
import { Act3AxiomTower } from './scenes/Act3AxiomTower';
import { Act4HistoryCurvature } from './scenes/Act4HistoryCurvature';
import { Act5WilesBridge } from './scenes/Act5WilesBridge';
import { EpiloguePassport } from './scenes/EpiloguePassport';
import { PrologueFermat } from './scenes/PrologueFermat';
import { ACTS, FLAT_BEATS, GITHUB_REPO_URL, getActFirstBeatIndex, type StampId } from './story/scenes';

const SPEEDS = [0.85, 1, 1.25] as const;
const ORDERED_BEAT_IDS = FLAT_BEATS.map((b) => b.id);

export function App() {
  const [started, setStarted] = useState(false);
  const [beatIdx, setBeatIdx] = useState(0);
  const [mode, setMode] = useState<PlaybackMode>('paused');
  const [pureCinemaMode, setPureCinemaMode] = useState(false);
  const [freeLabMode, setFreeLabMode] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [narrationMuted, setNarrationMuted] = useState(false);
  const [beatProgress, setBeatProgress] = useState(0);
  const [hasRealAudio, setHasRealAudio] = useState(false);
  const [audioBuffering, setAudioBuffering] = useState(false);
  const [audioCacheStats, setAudioCacheStats] = useState<AudioCacheStats>({ cached: 0, total: 0 });
  const [unlockedStamps, setUnlockedStamps] = useState<Set<StampId>>(() => new Set());

  const shellRef = useRef<HTMLDivElement | null>(null);
  const timerRafRef = useRef<number>(0);
  const autoDemoTimerRef = useRef<number>(0);
  const playbackEpochRef = useRef(0);
  const beatProgressRef = useRef(0);
  const lastActiveBeatIdRef = useRef<string | null>(null);

  const speed = SPEEDS[speedIdx];
  const speedRef = useRef<number>(speed);
  const currentBeat = FLAT_BEATS[beatIdx] ?? FLAT_BEATS[0];
  const currentAct = ACTS[currentBeat.actIndex];

  // Preload audio manifest + start background prefetch on mount
  useEffect(() => {
    const unsubscribe = soundEngine.subscribeCacheStats(setAudioCacheStats);
    soundEngine.loadManifest().then((m) => {
      if (m && Object.keys(m.tracks).length > 0) {
        setHasRealAudio(true);
        soundEngine.prefetchBeats(ORDERED_BEAT_IDS, 0);
      }
    });
    return unsubscribe;
  }, []);

  // Re-prioritize upcoming beats in prefetch queue whenever beatIdx changes
  useEffect(() => {
    if (hasRealAudio) {
      soundEngine.prefetchBeats(ORDERED_BEAT_IDS, beatIdx);
    }
  }, [hasRealAudio, beatIdx]);

  // Sync speed & mute to soundEngine
  useEffect(() => {
    speedRef.current = speed;
    soundEngine.setPlaybackRate(speed);
  }, [speed]);

  useEffect(() => {
    soundEngine.setMuted(narrationMuted);
  }, [narrationMuted]);

  const clearTimers = useCallback(() => {
    if (timerRafRef.current) {
      cancelAnimationFrame(timerRafRef.current);
      timerRafRef.current = 0;
    }
    if (autoDemoTimerRef.current) {
      window.clearTimeout(autoDemoTimerRef.current);
      autoDemoTimerRef.current = 0;
    }
  }, []);

  const unlockStamp = useCallback((stamp: StampId) => {
    setUnlockedStamps((prev) => {
      if (prev.has(stamp)) return prev;
      const next = new Set(prev);
      next.add(stamp);
      return next;
    });
  }, []);

  const advanceAfterBeat = useCallback(() => {
    setBeatProgress(1);
    const beat = FLAT_BEATS[beatIdx];
    const isLast = beatIdx >= FLAT_BEATS.length - 1;

    if (beat?.isExploreStop) {
      if (pureCinemaMode && !isLast) {
        // Pure cinema mode: gently pause 4.5s at explore stop then continue automatically
        setMode('explore_stop');
        autoDemoTimerRef.current = window.setTimeout(() => {
          setBeatIdx((i) => Math.min(FLAT_BEATS.length - 1, i + 1));
          setMode('playing');
        }, 4500);
      } else {
        setMode('explore_stop');
      }
      return;
    }

    if (isLast) {
      setMode('explore_stop');
      return;
    }

    setBeatIdx((i) => Math.min(FLAT_BEATS.length - 1, i + 1));
  }, [beatIdx, pureCinemaMode]);

  // Master Timeline Effect: drives MP3 audio sync OR smooth reading fallback timer
  useEffect(() => {
    clearTimers();
    if (!started || mode !== 'playing' || freeLabMode) {
      setAudioBuffering(false);
      if (mode !== 'playing') {
        soundEngine.pauseNarration();
      }
      return;
    }

    const epoch = ++playbackEpochRef.current;
    const isSameBeatResume =
      lastActiveBeatIdRef.current === currentBeat.id &&
      beatProgressRef.current > 0 &&
      beatProgressRef.current < 0.99;
    const canResumeAudio = !narrationMuted && soundEngine.canResumeBeat(currentBeat.id);
    lastActiveBeatIdRef.current = currentBeat.id;

    if (!isSameBeatResume && !canResumeAudio) {
      beatProgressRef.current = 0;
      setBeatProgress(0);
    }
    setAudioBuffering(false);
    let cancelled = false;

    const updateProgress = (ratio: number) => {
      beatProgressRef.current = ratio;
      setBeatProgress(ratio);
    };

    const startFallbackTimer = () => {
      const durationMs = currentBeat.fallbackDurationSec * 1000;
      let elapsedVirtualMs = isSameBeatResume ? beatProgressRef.current * durationMs : 0;
      let lastNow = performance.now();
      const tick = (now: number) => {
        if (cancelled || epoch !== playbackEpochRef.current) return;
        const dt = Math.max(0, now - lastNow);
        lastNow = now;
        elapsedVirtualMs += dt * speedRef.current;
        const ratio = Math.min(1, elapsedVirtualMs / durationMs);
        updateProgress(ratio);
        if (ratio >= 1) {
          advanceAfterBeat();
          return;
        }
        timerRafRef.current = requestAnimationFrame(tick);
      };
      timerRafRef.current = requestAnimationFrame(tick);
    };

    const startPlaybackPromise = canResumeAudio
      ? soundEngine.resumeBeatNarration(
          currentBeat.id,
          () => {
            if (cancelled || epoch !== playbackEpochRef.current) return;
            advanceAfterBeat();
          },
          (ratio) => {
            if (!cancelled && epoch === playbackEpochRef.current) {
              updateProgress(ratio);
            }
          },
        )
      : soundEngine.playBeatNarration(
          currentBeat.id,
          () => {
            if (cancelled || epoch !== playbackEpochRef.current) return;
            advanceAfterBeat();
          },
          (ratio) => {
            if (!cancelled && epoch === playbackEpochRef.current) {
              updateProgress(ratio);
            }
          },
          (status) => {
            if (!cancelled && epoch === playbackEpochRef.current) {
              setAudioBuffering(status === 'loading');
            }
          },
        );

    startPlaybackPromise.then((startedRealAudio) => {
      if (cancelled || epoch !== playbackEpochRef.current) return;
      setAudioBuffering(false);
      if (startedRealAudio) {
        setHasRealAudio(true);
      } else {
        startFallbackTimer();
      }
    });

    return () => {
      cancelled = true;
      setAudioBuffering(false);
      clearTimers();
    };
  }, [started, beatIdx, mode, freeLabMode, narrationMuted, currentBeat.id, currentBeat.fallbackDurationSec, advanceAfterBeat, clearTimers]);

  const handleStartCinema = () => {
    soundEngine.stopNarration();
    soundEngine.playChime();
    beatProgressRef.current = 0;
    lastActiveBeatIdRef.current = null;
    setStarted(true);
    setFreeLabMode(false);
    setBeatIdx(0);
    setMode('playing');
  };

  const handleStartFreeLab = () => {
    soundEngine.playChime();
    setStarted(true);
    setFreeLabMode(true);
    setBeatIdx(getActFirstBeatIndex(2)); // Open directly on Moser's 31-region lab!
    setMode('sandbox');
  };

  const handleInteract = useCallback(() => {
    if (mode === 'playing') {
      soundEngine.pauseNarration();
      clearTimers();
      setMode('sandbox');
    }
  }, [mode, clearTimers]);

  const handleTogglePlay = useCallback(() => {
    if (freeLabMode) {
      setFreeLabMode(false);
      setMode('playing');
      return;
    }
    if (mode === 'playing') {
      soundEngine.pauseNarration();
      clearTimers();
      setMode('paused');
    } else if (mode === 'explore_stop' && beatIdx < FLAT_BEATS.length - 1) {
      setBeatIdx((i) => i + 1);
      setMode('playing');
    } else {
      setMode('playing');
    }
  }, [mode, freeLabMode, beatIdx, clearTimers]);

  const handlePrevBeat = useCallback(() => {
    soundEngine.stopNarration();
    clearTimers();
    beatProgressRef.current = 0;
    lastActiveBeatIdRef.current = null;
    setFreeLabMode(false);
    setBeatIdx((i) => Math.max(0, i - 1));
    setMode('playing');
  }, [clearTimers]);

  const handleNextBeat = useCallback(() => {
    soundEngine.stopNarration();
    clearTimers();
    beatProgressRef.current = 0;
    lastActiveBeatIdRef.current = null;
    setFreeLabMode(false);
    if (beatIdx < FLAT_BEATS.length - 1) {
      setBeatIdx((i) => i + 1);
      setMode('playing');
    }
  }, [beatIdx, clearTimers]);

  const handleSelectAct = useCallback(
    (actIndex: number, enterFreeLab = false) => {
      soundEngine.stopNarration();
      clearTimers();
      beatProgressRef.current = 0;
      lastActiveBeatIdRef.current = null;
      const targetIdx = enterFreeLab
        ? (() => {
            const act = ACTS[actIndex];
            const stopIdx = FLAT_BEATS.findIndex(
              (b) => b.actIndex === actIndex && b.isExploreStop,
            );
            return stopIdx >= 0 ? stopIdx : getActFirstBeatIndex(act.index);
          })()
        : getActFirstBeatIndex(actIndex);
      setBeatIdx(targetIdx);
      setFreeLabMode(enterFreeLab);
      setMode(enterFreeLab ? 'sandbox' : 'playing');
    },
    [clearTimers],
  );

  const handleToggleFullscreen = useCallback(() => {
    const el = shellRef.current ?? document.documentElement;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts: Space, Left/Right, M, F
  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleNextBeat();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrevBeat();
      } else if (e.key.toLowerCase() === 'm') {
        setNarrationMuted((m) => !m);
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, handleTogglePlay, handleNextBeat, handlePrevBeat, handleToggleFullscreen]);

  const sceneProps = {
    visualCue: currentBeat.visualCue,
    onInteract: handleInteract,
    onUnlockStamp: unlockStamp,
    freeLabMode,
    beatProgress,
    isPlaying: mode === 'playing',
  };

  return (
    <div ref={shellRef} className="cinema-shell">
      {!started ? (
        <main className="opening-curtain">
          {/* Animated Brass Astrolabe Emblem */}
          <div className="opening-emblem" aria-hidden="true">
            <svg viewBox="0 0 160 160" width="152" height="152">
              <g className="opening-ring-spin">
                <circle
                  cx="80"
                  cy="80"
                  r="70"
                  fill="none"
                  stroke="rgba(229, 184, 105, 0.52)"
                  strokeWidth="1.4"
                  strokeDasharray="6 6"
                />
                <circle cx="80" cy="10" r="3.5" fill="#e5b869" />
                <circle cx="150" cy="80" r="2.5" fill="#4fd1a5" />
              </g>
              <g className="opening-ring-counter">
                <circle
                  cx="80"
                  cy="80"
                  r="52"
                  fill="none"
                  stroke="rgba(79, 209, 165, 0.4)"
                  strokeWidth="1.2"
                />
                <polygon
                  points="80,32 122,104 38,104"
                  fill="rgba(229, 184, 105, 0.08)"
                  stroke="#f5d48f"
                  strokeWidth="1.8"
                />
              </g>
              <circle cx="80" cy="80" r="5" fill="#f5d48f" />
            </svg>
          </div>

          <span className="opening-kicker">星穹手稿 · 交互式数学演说剧场</span>

          <h1 className="opening-title">为什么数学家总在证明？</h1>

          <p className="opening-subtitle">
            从八年级上册「定义与命题」中的基本事实（公理）和费马书页空白处跨越三百五十余年的猜想出发。
            <br />
            一部可自动播放、也能随时伸手做实验的 7 幕数学探索短片：揭开数学为什么诞生、直觉为何会骗人，以及数学家到底在为人类建造什么。
          </p>

          <div className="opening-actions">
            <button type="button" className="btn-primary-brass" onClick={handleStartCinema}>
              <PlayIcon />
              <span>开始放映（自动演说 + 互动实验）</span>
            </button>
            <button type="button" className="btn-ghost-brass" onClick={handleStartFreeLab}>
              <SparkleIcon />
              <span>直接进入自由实验室</span>
            </button>
          </div>

          <div className="opening-meta-row">
            <span>全片 7 幕 · 约 10 分钟</span>
            <span>·</span>
            <span>6 个可亲手拖拽的数学微实验</span>
            <span>·</span>
            <span>支持电脑 & 平板横屏全屏观看</span>
            {hasRealAudio && audioCacheStats.total > 0 && (
              <>
                <span>·</span>
                <span>
                  {audioCacheStats.cached >= audioCacheStats.total
                    ? '全片旁白已缓存就绪 ✓'
                    : `旁白预加载 ${audioCacheStats.cached}/${audioCacheStats.total}`}
                </span>
              </>
            )}
          </div>

          <a
            className="opening-repo-link"
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHubIcon />
            <span>GitHub</span>
          </a>
        </main>
      ) : (
        <>
          <TopStarRail
            currentActIndex={currentAct.index}
            unlockedStamps={unlockedStamps}
            pureCinemaMode={pureCinemaMode}
            freeLabMode={freeLabMode}
            onSelectAct={(idx) => handleSelectAct(idx, freeLabMode)}
            onTogglePureCinema={() => setPureCinemaMode((v) => !v)}
            onToggleFreeLab={() => {
              if (!freeLabMode) {
                soundEngine.stopNarration();
                clearTimers();
                setFreeLabMode(true);
                setMode('sandbox');
              } else {
                setFreeLabMode(false);
                setMode('playing');
              }
            }}
            onReturnOpening={() => {
              soundEngine.stopNarration();
              clearTimers();
              setStarted(false);
              setMode('paused');
            }}
          />

          <main className="stage-viewport">
            {freeLabMode && (
              <div className="freelab-banner">
                <span>
                  <strong>自由实验室模式</strong>：演说已暂停，点击顶部星轨可任意切换 6 个数学实验反复操作。
                </span>
                <button
                  type="button"
                  className="choice-chip emerald"
                  onClick={() => {
                    setFreeLabMode(false);
                    setMode('playing');
                  }}
                >
                  恢复自动放映
                </button>
              </div>
            )}

            <div className="scene-header">
              <div className="scene-title-group">
                <span className="scene-numeral">ACT {currentAct.numeral}</span>
                <h2 className="scene-title">{currentAct.title}</h2>
              </div>
              <span className="scene-beat-pill">
                第 {currentBeat.beatInAct + 1} / {currentBeat.totalBeatsInAct} 节拍 ·{' '}
                {currentBeat.title}
              </span>
            </div>

            {currentAct.id === 'prologue' && <PrologueFermat {...sceneProps} />}
            {currentAct.id === 'act1' && <Act1NileRope {...sceneProps} />}
            {currentAct.id === 'act2' && <Act2CircleParadox {...sceneProps} />}
            {currentAct.id === 'act3' && <Act3AxiomTower {...sceneProps} />}
            {currentAct.id === 'act4' && <Act4HistoryCurvature {...sceneProps} />}
            {currentAct.id === 'act5' && <Act5WilesBridge {...sceneProps} />}
            {currentAct.id === 'epilogue' && (
              <EpiloguePassport
                {...sceneProps}
                unlockedStamps={unlockedStamps}
                onJumpAct={(idx, lab) => handleSelectAct(idx, lab)}
                onReplayAll={() => {
                  setFreeLabMode(false);
                  setBeatIdx(0);
                  setMode('playing');
                }}
              />
            )}
          </main>

          <BottomCinemaDeck
            beat={currentBeat}
            totalBeats={FLAT_BEATS.length}
            mode={mode}
            beatProgress={beatProgress}
            speed={speed}
            narrationMuted={narrationMuted}
            hasRealAudio={hasRealAudio}
            audioBuffering={audioBuffering}
            onTogglePlay={handleTogglePlay}
            onPrevBeat={handlePrevBeat}
            onNextBeat={handleNextBeat}
            onCycleSpeed={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
            onToggleMute={() => setNarrationMuted((m) => !m)}
            onToggleFullscreen={handleToggleFullscreen}
          />
        </>
      )}
    </div>
  );
}

export default App;
