import { ACTS, GITHUB_REPO_URL, type FlatBeat, type StampId } from '../story/scenes';
import {
  CompassIcon,
  FullscreenIcon,
  GitHubIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  SparkleIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from './Icons';

export type PlaybackMode = 'playing' | 'explore_stop' | 'sandbox' | 'paused';

interface TopStarRailProps {
  currentActIndex: number;
  unlockedStamps: Set<StampId>;
  pureCinemaMode: boolean;
  freeLabMode: boolean;
  onSelectAct: (actIndex: number) => void;
  onTogglePureCinema: () => void;
  onToggleFreeLab: () => void;
  onReturnOpening: () => void;
}

export function TopStarRail({
  currentActIndex,
  unlockedStamps,
  pureCinemaMode,
  freeLabMode,
  onSelectAct,
  onTogglePureCinema,
  onToggleFreeLab,
  onReturnOpening,
}: TopStarRailProps) {
  return (
    <header className="top-star-rail">
      <button
        type="button"
        className="brand-chip"
        onClick={onReturnOpening}
        title="返回片头封面"
      >
        <CompassIcon />
        <span>星穹数学剧场</span>
      </button>

      <nav className="star-nodes" aria-label="章节星轨导航">
        {ACTS.map((act) => {
          const isActive = act.index === currentActIndex;
          const isDone = act.stampId ? unlockedStamps.has(act.stampId) : false;
          return (
            <button
              key={act.id}
              type="button"
              className={`star-node-btn ${isActive ? 'active' : ''} ${isDone ? 'completed' : ''}`}
              onClick={() => onSelectAct(act.index)}
              aria-current={isActive ? 'step' : undefined}
            >
              <span className="star-dot" />
              <span>{act.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <div className="top-right-tools">
        <button
          type="button"
          className={`pill-toggle ${pureCinemaMode ? 'is-on' : ''}`}
          onClick={onTogglePureCinema}
          title="开启后到达交互节点会自动停留片刻后继续放映"
        >
          <span>{pureCinemaMode ? '纯观影自动' : '互动缓停'}</span>
        </button>
        <button
          type="button"
          className={`pill-toggle ${freeLabMode ? 'is-on' : ''}`}
          onClick={onToggleFreeLab}
        >
          <SparkleIcon />
          <span>自由实验</span>
        </button>
        <a
          className="pill-toggle repo-link-pill"
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
        >
          <GitHubIcon />
          <span className="repo-link-label">GitHub</span>
        </a>
      </div>
    </header>
  );
}

interface BottomCinemaDeckProps {
  beat: FlatBeat;
  totalBeats: number;
  mode: PlaybackMode;
  beatProgress: number;
  speed: number;
  narrationMuted: boolean;
  hasRealAudio: boolean;
  audioBuffering?: boolean;
  onTogglePlay: () => void;
  onPrevBeat: () => void;
  onNextBeat: () => void;
  onCycleSpeed: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

export function BottomCinemaDeck({
  beat,
  totalBeats,
  mode,
  beatProgress,
  speed,
  narrationMuted,
  hasRealAudio,
  audioBuffering = false,
  onTogglePlay,
  onPrevBeat,
  onNextBeat,
  onCycleSpeed,
  onToggleMute,
  onToggleFullscreen,
}: BottomCinemaDeckProps) {
  const isLastBeat = beat.globalIndex >= totalBeats - 1;
  const showExplorePrompt = mode === 'explore_stop' || mode === 'sandbox';

  return (
    <footer className="cinema-deck">
      <div className="subtitle-bar">
        <p className="subtitle-text" aria-live="polite">
          {showExplorePrompt && beat.explorePrompt ? beat.explorePrompt : beat.subtitle}
        </p>

        {showExplorePrompt && !isLastBeat && (
          <button
            type="button"
            className="explore-resume-btn"
            onClick={onNextBeat}
          >
            <PlayIcon />
            <span>继续放映</span>
          </button>
        )}
      </div>

      <div className="beat-progress-track" aria-hidden="true">
        <div
          className="beat-progress-fill"
          style={{ width: `${Math.round(Math.max(0, Math.min(1, beatProgress)) * 100)}%` }}
        />
      </div>

      <div className="controls-row">
        <div className="controls-group">
          <button
            type="button"
            className="ctrl-btn"
            onClick={onPrevBeat}
            disabled={beat.globalIndex === 0}
            aria-label="上一节拍"
          >
            <PrevIcon />
            <span>上一步</span>
          </button>

          <button
            type="button"
            className="ctrl-btn primary"
            onClick={onTogglePlay}
            aria-label={mode === 'playing' ? '暂停放映' : '继续放映'}
          >
            {mode === 'playing' ? <PauseIcon /> : <PlayIcon />}
            <span>{mode === 'playing' ? '暂停' : '播放'}</span>
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onNextBeat}
            disabled={isLastBeat}
            aria-label="下一节拍"
          >
            <span>下一步</span>
            <NextIcon />
          </button>

          <span
            className={`status-badge ${
              mode === 'playing' ? 'playing' : showExplorePrompt ? 'explore' : ''
            }`}
          >
            {mode === 'playing'
              ? audioBuffering
                ? '正在缓冲旁白…'
                : hasRealAudio && !narrationMuted
                  ? '旁白声画同步中'
                  : '自动演说中'
              : mode === 'explore_stop'
                ? '探索节点 · 动手试一试'
                : mode === 'sandbox'
                  ? '自由探索态'
                  : '已暂停'}
          </span>
        </div>

        <div className="controls-group">
          <button
            type="button"
            className="ctrl-btn mono-num"
            onClick={onCycleSpeed}
            title="切换演说节奏"
          >
            {speed === 0.85 ? '慢 0.85×' : speed === 1 ? '标准 1.0×' : '快 1.25×'}
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onToggleMute}
            aria-label={narrationMuted ? '开启旁白语音' : '静音旁白'}
          >
            {narrationMuted ? <VolumeMuteIcon /> : <VolumeIcon />}
            <span>{narrationMuted ? '已静音' : '旁白开'}</span>
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onToggleFullscreen}
            aria-label="全屏放映"
          >
            <FullscreenIcon />
            <span>全屏</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
