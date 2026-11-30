import { PROFILE_CONFIG } from '../data/portfolio.config.ts';
import { useApp } from '../state/store.ts';
import { dictFor } from '../i18n/index.ts';
import { sfx } from '../audio/sound.ts';

/** Copy the email address, celebrate on success. Returns whether the copy worked. */
export async function copyEmail(): Promise<boolean> {
  const app = useApp.getState();
  const t = dictFor(app.lang);
  try {
    await navigator.clipboard.writeText(PROFILE_CONFIG.email);
    app.dispatch({ type: 'CONTACT_ACTION' });
    app.showToast(`${t.hero.copied} · ${PROFILE_CONFIG.email}`);
    sfx('chime');
    return true;
  } catch {
    app.showToast(t.hero.copyFailed);
    return false;
  }
}

/** Any outbound contact click (mailto, LinkedIn, GitHub) also counts as a contact action. */
export function contactAction(): void {
  useApp.getState().dispatch({ type: 'CONTACT_ACTION' });
  sfx('chime');
}
