import { ACTS, type StampId } from '../story/scenes';
import type { SceneProps } from './PrologueFermat';

interface EpilogueProps extends SceneProps {
  unlockedStamps: Set<StampId>;
  onJumpAct: (actIndex: number, enterFreeLab: boolean) => void;
  onReplayAll: () => void;
}

const STAMP_CARDS: Array<{ id: StampId; actIndex: number; title: string; takeaway: string }> = [
  { id: 'fermat', actIndex: 0, title: '费马验算印记', takeaway: '整除逻辑 3 秒拆穿 12 次方伪解' },
  { id: 'rope', actIndex: 1, title: '12 节测地绳实验', takeaway: '数学诞生于对现实规律的抽象' },
  { id: 'moser', actIndex: 2, title: '31 块反例猎手', takeaway: '试对一百万次也不等于证明' },
  { id: 'triangle', actIndex: 3, title: '公理大厦工程师', takeaway: '公理 + 逻辑一次性锁死无穷三角形' },
  { id: 'curvature', actIndex: 4, title: '时空弯曲探索者', takeaway: '改掉一条公理，诞生全新的弯曲宇宙' },
  { id: 'wiles', actIndex: 5, title: '跨海大桥见证者', takeaway: '纯数学修通跨大陆桥梁，椭圆曲线也走进现代密码学' },
];

export function EpiloguePassport({
  unlockedStamps,
  onJumpAct,
  onReplayAll,
}: EpilogueProps) {
  const count = unlockedStamps.size;

  return (
    <div className="scene-body">
      {/* Left Closing Letter Parchment */}
      <div
        className="obs-canvas-panel"
        style={{ padding: 22, justifyContent: 'center', gap: 16 }}
      >
        <div className="parchment-card" style={{ width: '100%', maxWidth: 520, padding: '22px 24px' }}>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11.5,
              letterSpacing: '0.16em',
              color: '#8b6324',
              marginBottom: 8,
            }}
          >
            致正在预习八年级「定义与命题」的你
          </div>
          <p className="parchment-quote" style={{ fontSize: 16.5, lineHeight: 1.85 }}>
            物理实验告诉我们，这个世界此时此刻是什么样子；
            <br />
            而<strong>数学的证明</strong>告诉我们：只要地基公理成立，无论在宇宙哪一颗星球上、无论一万年之后，它都依然必然如此。
          </p>
          <p
            style={{
              margin: '14px 0 0',
              fontSize: 14.5,
              lineHeight: 1.75,
              color: '#3f3626',
            }}
          >
            明天再翻开课本上的「定义、命题与基本事实（公理）」时，不必把它们当成枯燥的格式——那是人类花了两千多年才打磨出来的超能力：
            <strong>不被直觉轻易骗倒，敢于追问「真的永远成立吗？」</strong>
          </p>
          <div className="parchment-meta" style={{ marginTop: 14 }}>
            —— 星穹数学剧场 · 献给每一个对世界保持好奇的探索者
          </div>
        </div>

        <div className="opening-actions" style={{ marginTop: 0 }}>
          <button
            type="button"
            className="btn-primary-brass"
            onClick={() => onJumpAct(2, true)}
          >
            进入自由实验室（重玩 31 块反例等实验）
          </button>
          <button type="button" className="btn-ghost-brass" onClick={onReplayAll}>
            从序幕重新完整放映
          </button>
        </div>
      </div>

      {/* Right Mathematician Discovery Passport */}
      <div className="obs-panel" style={{ gap: 12, justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 12, color: 'var(--brass)', letterSpacing: '0.12em' }}>
              我的数学家探索护照（点击任意印章重玩实验）
            </span>
            <span className="mono-num" style={{ fontSize: 13, color: 'var(--emerald)', fontWeight: 700 }}>
              已点亮 {count} / {STAMP_CARDS.length}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            {STAMP_CARDS.map((card) => {
              const unlocked = unlockedStamps.has(card.id);
              const act = ACTS[card.actIndex];
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onJumpAct(card.actIndex, true)}
                  style={{
                    textAlign: 'left',
                    padding: '11px 12px',
                    borderRadius: 12,
                    border: `1px solid ${unlocked ? 'var(--emerald)' : 'var(--border-subtle)'}`,
                    background: unlocked
                      ? 'rgba(79, 209, 165, 0.12)'
                      : 'rgba(255, 255, 255, 0.03)',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: unlocked ? 'var(--emerald)' : 'var(--brass-bright)' }}>
                      {card.title}
                    </span>
                    <span className="mono-num" style={{ fontSize: 11, color: unlocked ? 'var(--emerald)' : 'var(--ink-muted)' }}>
                      {unlocked ? '已获 ✓' : act.numeral}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 4, lineHeight: 1.45 }}>
                    {card.takeaway}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="callout-box brass">
          小提示：如果刚才某一个实验还没点亮印章，直接点击上面的卡片即可立刻进入那一幕的自由沙盘补齐！
        </div>
      </div>
    </div>
  );
}
