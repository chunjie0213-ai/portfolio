import { useEffect, useState } from 'react';
import { Menu, Search, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../state/store.ts';
import { useT } from '../i18n/index.ts';
import { useLinkHandler, useRouter } from '../hooks/useRouter.tsx';
import { toggleSound, sfx } from '../audio/sound.ts';
import { PROFILE_CONFIG } from '../data/portfolio.config.ts';

export function TopBar() {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const setLang = useApp((s) => s.setLang);
  const sound = useApp((s) => s.sound);
  const audioRunning = useApp((s) => s.audioRunning);
  const setPaletteOpen = useApp((s) => s.setPaletteOpen);
  const onLink = useLinkHandler();
  const { route } = useRouter();

  const soundLabel = sound ? (audioRunning ? t.nav.soundOn : t.nav.soundResume) : t.nav.soundOff;
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  return (
    <header className={`topbar${scrolled ? ' is-scrolled' : ''}`}>
      <div className="shell topbar__inner">
        <a href="/" onClick={onLink} className="topbar__name" aria-label={`${PROFILE_CONFIG.name} — ${t.nav.home}`}>
          <span className="topbar__dot" aria-hidden="true" />
          <span>{PROFILE_CONFIG.name}</span>
        </a>
        <nav className="topbar__nav" aria-label="Primary">
          <a className="btn-ghost" href="/#work" onClick={onLink} onMouseEnter={() => sfx('tick')}>
            {t.nav.work}
          </a>
          <a className="btn-ghost" href="/#stack" onClick={onLink} onMouseEnter={() => sfx('tick')}>
            {t.nav.stack}
          </a>
          <a
            className="btn-ghost"
            href="/about"
            onClick={onLink}
            aria-current={route.kind === 'about' ? 'page' : undefined}
            onMouseEnter={() => sfx('tick')}
          >
            {t.nav.about}
          </a>
          <a className="btn-ghost" href="/#contact" onClick={onLink} onMouseEnter={() => sfx('tick')}>
            {t.nav.contact}
          </a>
        </nav>
        <div className="topbar__right">
          <button
            type="button"
            className="btn-ghost btn-line"
            onClick={() => setPaletteOpen(true)}
            aria-label={`${t.nav.menu} (${isMac ? '⌘' : 'Ctrl'}+K)`}
            data-testid="palette-trigger"
          >
            {/* Below 900px the page links are hidden, so this button is the menu. */}
            <Search size={16} aria-hidden="true" className="max-[899px]:hidden" />
            <Menu size={16} aria-hidden="true" className="min-[900px]:hidden" />
            <span className="min-[900px]:hidden">{t.nav.menuShort}</span>
            <span className="hidden min-[900px]:inline">{t.nav.searchHint}</span>
            <span className="kbd hidden min-[900px]:inline" aria-hidden="true">
              {isMac ? '⌘K' : 'Ctrl K'}
            </span>
          </button>
          <button
            type="button"
            className="btn-ghost btn-line"
            onClick={() => {
              setLang(lang === 'en' ? 'zh' : 'en');
              sfx('tick');
            }}
            aria-label={`${t.nav.language}: ${t.nav.switchTo}`}
            data-testid="lang-toggle"
            lang={lang === 'en' ? 'zh-Hans' : 'en'}
          >
            {t.nav.switchTo}
          </button>
          <button
            type="button"
            className="btn-ghost btn-line"
            aria-pressed={sound}
            onClick={() => void toggleSound()}
            data-testid="sound-toggle"
            aria-label={soundLabel}
            title={`${soundLabel} (M)`}
          >
            {sound ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
            <span className="hidden md:inline">{soundLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
