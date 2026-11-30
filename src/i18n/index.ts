import { useEffect } from 'react';
import { en } from './en.ts';
import { zh, type Dict } from './zh.ts';
import { useApp } from '../state/store.ts';
import type { Lang } from '../data/projects.ts';

export type UiDict = Dict<typeof en>;

const DICTS: Record<Lang, UiDict> = { en, zh };

export function dictFor(lang: Lang): UiDict {
  return DICTS[lang];
}

/** Current UI dictionary. Re-renders only when the language changes. */
export function useT(): UiDict {
  const lang = useApp((s) => s.lang);
  return DICTS[lang];
}

/** Keeps <html lang> in sync and notifies layout listeners (camera anchors) on change. */
export function useHtmlLang(): void {
  const lang = useApp((s) => s.lang);
  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
    window.dispatchEvent(new Event('langchange'));
  }, [lang]);
}
