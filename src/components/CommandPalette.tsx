import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CornerDownLeft } from 'lucide-react';
import { useApp, selectReducedMotion } from '../state/store.ts';
import { useT } from '../i18n/index.ts';
import { useRouter } from '../hooks/useRouter.tsx';
import { getProjects } from '../data/projects.ts';
import { toggleSound, sfx } from '../audio/sound.ts';
import { copyEmail } from './actions.ts';

interface Item {
  id: string;
  group: 'projects' | 'sections' | 'actions';
  label: string;
  hint?: string;
  keywords: string;
  run: () => void;
}

/**
 * ⌘K / Ctrl+K palette: reach any project, section, contact action or setting in a few keys.
 * Dialog semantics: focus trap, Esc to close, focus returns to the trigger.
 */
export function CommandPalette() {
  const t = useT();
  const open = useApp((s) => s.paletteOpen);
  const setOpen = useApp((s) => s.setPaletteOpen);
  const lang = useApp((s) => s.lang);
  const sound = useApp((s) => s.sound);
  const reduced = useApp(selectReducedMotion);
  const quickView = useApp((s) => s.quickView);
  const { navigate } = useRouter();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const items = useMemo<Item[]>(() => {
    const app = useApp.getState();
    const en = getProjects('en');
    const local = getProjects(lang);
    const projects: Item[] = local.map((p, i) => ({
      id: `p-${p.slug}`,
      group: 'projects',
      label: p.title,
      hint: p.domain,
      keywords: [p.title, p.slug, p.domain, p.role, ...p.primaryStack, en[i].domain, en[i].shortLine].join(' ').toLowerCase(),
      run: () => navigate(`/work/${p.slug}`),
    }));
    const sections: Item[] = [
      { id: 's-work', group: 'sections', label: t.nav.work, keywords: 'work projects 作品', run: () => navigate('/', { hash: 'work' }) },
      { id: 's-stack', group: 'sections', label: t.nav.stack, keywords: 'stack skills tools 技术栈', run: () => navigate('/', { hash: 'stack' }) },
      { id: 's-contact', group: 'sections', label: t.nav.contact, keywords: 'contact email phone 联系', run: () => navigate('/', { hash: 'contact' }) },
      { id: 's-all', group: 'sections', label: t.nav.allProjects, keywords: 'all projects table index 全部', run: () => navigate('/projects') },
      { id: 's-about', group: 'sections', label: t.nav.about, keywords: 'about bio recognition 关于', run: () => navigate('/about') },
    ];
    const actions: Item[] = [
      { id: 'a-email', group: 'actions', label: t.palette.copyEmail, keywords: 'copy email mail 复制 邮箱', run: () => void copyEmail() },
      {
        id: 'a-quick',
        group: 'actions',
        label: quickView ? t.palette.fullView : t.palette.quickView,
        keywords: 'quick view fast text 3d 速览',
        run: () => app.setQuickView(!quickView),
      },
      { id: 'a-lang', group: 'actions', label: t.palette.language, keywords: 'language chinese english 中文 语言', run: () => app.setLang(lang === 'en' ? 'zh' : 'en') },
      { id: 'a-sound', group: 'actions', label: sound ? t.palette.soundOff : t.palette.soundOn, keywords: 'sound audio mute 声音', run: () => void toggleSound() },
      {
        id: 'a-motion',
        group: 'actions',
        label: reduced ? t.palette.motionFull : t.palette.motionReduce,
        keywords: 'motion animation reduce 动效',
        run: () => app.setReducedMotion(!reduced),
      },
      { id: 'a-engine', group: 'actions', label: t.palette.engine, keywords: 'engine debug fps stats quality 引擎', run: () => app.setEngineOpen(true) },
    ];
    return [...projects, ...sections, ...actions];
  }, [t, lang, sound, reduced, quickView, navigate]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((it) => it.label.toLowerCase().includes(needle) || it.keywords.includes(needle));
  }, [q, items]);

  useEffect(() => {
    setActive(0);
  }, [q, open]);

  useEffect(() => {
    if (!open) {
      setQ(''); // reset on close, so a reopen never races fresh keystrokes
      return;
    }
    returnFocus.current = document.activeElement as HTMLElement | null;
    return () => {
      returnFocus.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const run = (it: Item | undefined) => {
    if (!it) return;
    setOpen(false);
    sfx('thump');
    it.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(filtered.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(filtered[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      inputRef.current?.focus();
    }
  };

  const groups: Item['group'][] = ['projects', 'sections', 'actions'];
  const groupLabel = { projects: t.palette.projects, sections: t.palette.sections, actions: t.palette.actions };
  let flatIndex = -1;

  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t.nav.search} onKeyDown={onKeyDown} data-testid="palette">
        <input
          ref={inputRef}
          autoFocus
          className="palette__input"
          placeholder={t.palette.placeholder}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={filtered[active] ? `pi-${filtered[active].id}` : undefined}
          aria-autocomplete="list"
        />
        <div className="palette__list" id="palette-list" role="listbox">
          {filtered.length === 0 && <p className="t-body" style={{ padding: 16 }}>{t.palette.empty}</p>}
          {groups.map((g) => {
            const list = filtered.filter((it) => it.group === g);
            if (list.length === 0) return null;
            return (
              <div key={g} role="group" aria-label={groupLabel[g]}>
                <p className="palette__group t-mono">{groupLabel[g]}</p>
                {list.map((it) => {
                  flatIndex++;
                  const idx = flatIndex;
                  return (
                    <button
                      key={it.id}
                      id={`pi-${it.id}`}
                      role="option"
                      aria-selected={idx === active}
                      className="palette__item"
                      onMouseMove={() => setActive(idx)}
                      onClick={() => run(it)}
                      tabIndex={-1}
                      type="button"
                    >
                      <span>{it.label}</span>
                      {idx === active ? (
                        <CornerDownLeft size={15} aria-hidden="true" />
                      ) : it.hint ? (
                        <span className="t-mono">{it.hint}</span>
                      ) : (
                        <ArrowRight size={15} aria-hidden="true" style={{ opacity: 0.4 }} />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
        <p className="palette__foot t-mono">{t.palette.hint}</p>
      </div>
    </div>
  );
}
