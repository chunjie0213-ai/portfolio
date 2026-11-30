import { useApp } from '../state/store.ts';
import { useSlot } from '../hooks/useSlot.ts';
import { useT } from '../i18n/index.ts';
import { sfx } from '../audio/sound.ts';

const poseSrc = (pose: string) => `/avatar/avatar-${pose}.jpeg`;

/** True when the 3D layer is drawing the avatar, so the DOM image can step back. */
export function useGlReady(key: string): boolean {
  return useApp((s) => s.webgl === 'ready' && !!s.ready[key] && s.tier !== 'static' && !s.quickView);
}

/**
 * The display case. In 3D it is the render slot for the avatar; without WebGL it shows the
 * same pose as a plain image. The <img> is also the accessible mirror of the pose FSM.
 */
export function Vitrine({
  wireLine,
  className = '',
}: {
  /** About page: manual seam position (0.5..1) for the static split fallback. */
  wireLine?: number;
  className?: string;
}) {
  const t = useT();
  const pose = useApp((s) => s.pose);
  const bootDone = useApp((s) => s.bootDone);
  const dispatch = useApp((s) => s.dispatch);
  const glReady = useGlReady('avatar');
  const ref = useSlot(wireLine !== undefined ? 'about' : 'vitrine', {
    onAvatarClick: () => {
      dispatch({ type: 'AVATAR_CLICK' });
      sfx('thump');
    },
  });

  const split = wireLine !== undefined && pose === 'idle' && wireLine > 0.5;

  return (
    <div
      ref={ref}
      className={`vitrine ${className}`}
      data-gl-ready={glReady ? 'true' : 'false'}
      data-testid="vitrine"
    >
      <div className="vitrine__fallback">
        <img
          key={pose}
          id="avatar-mirror"
          src={poseSrc(pose)}
          alt={t.a11y.poses[pose]}
          data-avatar-state={pose}
          width={1024}
          height={1024}
          decoding="async"
          fetchPriority={pose === 'idle' ? 'high' : 'auto'}
          draggable={false}
        />
      </div>
      {split && !glReady && (
        <div
          className="vitrine__fallback"
          aria-hidden="true"
          style={{ clipPath: `inset(0 ${(1 - wireLine) * 100}% 0 50%)` }}
        >
          <img src={poseSrc('wireframe')} alt="" width={1024} height={1024} draggable={false} />
        </div>
      )}
      <span className="vitrine__tick vitrine__tick--tl" aria-hidden="true" />
      <span className="vitrine__tick vitrine__tick--tr" aria-hidden="true" />
      <span className="vitrine__tick vitrine__tick--bl" aria-hidden="true" />
      <span className="vitrine__tick vitrine__tick--br" aria-hidden="true" />
      <div className="vitrine__caption t-mono" aria-hidden="true">
        <span>
          {t.vitrine.pose} · {pose}
        </span>
        <span className={bootDone || !glReady ? '' : 'accent'}>{bootDone || !glReady ? t.vitrine.rendered : t.vitrine.rendering}</span>
      </div>
    </div>
  );
}
