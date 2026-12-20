import { useEffect, useRef, useState } from 'react';
import { Sheet } from '../components/Sheet';
import { Button, Segmented, Toggle } from '../components/ui';
import { formatExported, useT } from '../i18n';
import type { AppData } from '../state/schema';
import { backupFileName, downloadText, serializeBackup } from '../state/storage';
import { actions, getSnapshot, useStore } from '../state/store';
import { validateData, type ValidationError } from '../state/validate';

type Pending = { data: AppData; exportedAt?: string; dropped: number };

export function Preferences({
  open,
  onClose,
  notify,
}: {
  open: boolean;
  onClose: () => void;
  notify: (message: string) => void;
}) {
  const t = useT();
  const prefs = useStore((s) => s.data.preferences);
  const today = useStore((s) => s.today);
  const [name, setName] = useState(prefs.displayName);
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<ValidationError | 'read-failed' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName(prefs.displayName);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const exportBackup = () => downloadText(backupFileName(today), serializeBackup(getSnapshot().data));

  const onFile = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      setError('read-failed');
      return;
    }
    const result = validateData(text);
    if (!result.ok) {
      setError(result.reason);
      return;
    }
    let exportedAt: string | undefined;
    try {
      exportedAt = (JSON.parse(text) as { exportedAt?: string }).exportedAt;
    } catch {
      /* validated above */
    }
    setPending({ data: result.data, exportedAt, dropped: result.dropped });
  };

  const confirmReplace = () => {
    if (!pending) return;
    exportBackup(); // safeguard copy of what is about to be replaced
    actions.replaceAll(pending.data);
    notify(pending.dropped ? t.preferences.restoredPartial(pending.dropped) : t.preferences.restored);
    setPending(null);
    onClose();
  };

  return (
    <>
      <Sheet open={open && !pending} onClose={onClose} title={t.preferences.title} closeLabel={t.common.close}>
        <div className="divide-y divide-line">
          <label className="block pb-6">
            <span className="eyebrow">{t.preferences.name}</span>
            <input
              value={name}
              maxLength={40}
              autoComplete="given-name"
              placeholder={t.preferences.namePlaceholder}
              onChange={(e) => {
                setName(e.target.value);
                actions.setPreferences({ displayName: e.target.value.trim() });
              }}
              className="field mt-2 font-display text-[1.35rem]"
            />
          </label>

          <div className="py-5">
            <p className="eyebrow mb-1">{t.preferences.language}</p>
            <Segmented
              label={t.preferences.language}
              layoutId="language-choice"
              value={prefs.language}
              onChange={(language) => actions.setPreferences({ language })}
              options={[
                { value: 'en', label: 'English' },
                { value: 'tr', label: 'Türkçe' },
              ]}
            />
          </div>

          <div className="py-5">
            <p className="eyebrow mb-1">{t.preferences.appearance}</p>
            <Segmented
              label={t.preferences.appearance}
              layoutId="theme-choice"
              value={prefs.theme}
              onChange={(theme) => actions.setPreferences({ theme })}
              options={[
                { value: 'obsidian', label: t.preferences.themeObsidian },
                { value: 'burgundy', label: t.preferences.themeBurgundy },
              ]}
            />
          </div>

          <div className="py-1">
            <Toggle
              label={t.preferences.welcome}
              description={t.preferences.welcomeHint}
              checked={prefs.welcomeAnimation}
              onChange={(welcomeAnimation) => actions.setPreferences({ welcomeAnimation })}
            />
          </div>
          <div className="py-1">
            <Toggle
              label={t.preferences.reduceMotion}
              description={t.preferences.reduceMotionHint}
              checked={prefs.reduceMotion}
              onChange={(reduceMotion) => actions.setPreferences({ reduceMotion })}
            />
          </div>

          <div className="pt-6">
            <p className="eyebrow">{t.preferences.data}</p>
            <p className="mt-3 text-meta leading-relaxed text-mute">{t.preferences.dataNote}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button tone="quiet" onClick={exportBackup}>
                {t.preferences.export}
              </Button>
              <Button tone="quiet" onClick={() => fileRef.current?.click()}>
                {t.preferences.import}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  void onFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
            {error ? (
              <p role="alert" className="mt-4 text-meta text-caution">
                {t.preferences.errors[error]}
              </p>
            ) : null}
            <p className="mt-8 flex items-center gap-3 text-meta text-faint">
              <span className="wordmark text-[0.62rem] text-mute">The Standard.</span>
              <span>
                {t.preferences.version} {__APP_VERSION__}
              </span>
            </p>
          </div>
        </div>
      </Sheet>

      <Sheet
        open={!!pending}
        onClose={() => setPending(null)}
        title={t.preferences.replaceTitle}
        closeLabel={t.common.close}
        size="sm"
        footer={
          <>
            <Button tone="quiet" onClick={() => setPending(null)} data-autofocus>
              {t.common.cancel}
            </Button>
            <Button onClick={confirmReplace}>{t.preferences.replaceConfirm}</Button>
          </>
        }
      >
        <p className="text-mute">{t.preferences.replaceBody(formatExported(pending?.exportedAt, t))}</p>
      </Sheet>
    </>
  );
}
