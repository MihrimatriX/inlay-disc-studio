import { useEffect, useRef, useState } from "react";
import { call } from "./host";
import { t } from "./i18n";
import type { Setting } from "./types";
import ui from "./ui.module.css";
import css from "./SettingsForm.module.css";

/** §7.3 level 1: a form generated from theme.json → settings, grouped by `group`. */
export function SettingsForm({ settings }: { settings: Setting[] }) {
  const groups = [...new Set(settings.map((s) => s.group ?? ""))];
  const set = (key: string, value: unknown) => call("theme.setting", { key, value });
  return (
    <div className={css.form}>
      {groups.map((g) => (
        <section key={g} className={css.group}>
          <span className={ui.label}>{g || t("builder.settings.theme")}</span>
          {settings.filter((s) => (s.group ?? "") === g).map((s) => <Field key={s.key} s={s} set={(v) => set(s.key, v)} />)}
        </section>
      ))}
    </div>
  );
}

function Field({ s, set }: { s: Setting; set: (v: unknown) => void }) {
  const id = `set-${s.key}`;
  switch (s.type) {
    case "bool":
      return (
        <label className={css.row}><span>{s.label}</span>
          <input type="checkbox" className={ui.check} checked={s.value === true} onChange={(e) => set(e.target.checked)} /></label>
      );
    case "select":
    case "font":
      return s.options ? (
        <label className={css.field}><span className={css.name}>{s.label}</span>
          <select className={ui.select} value={String(s.value ?? "")} onChange={(e) => set(e.target.value)}>
            {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select></label>
      ) : <Text s={s} set={set} />;
    case "range":
      return <Range s={s} id={id} set={set} />;
    case "color": {
      const auto = typeof s.value !== "string" || s.value.startsWith("auto");
      return (
        <div className={css.field}><span className={css.name}>{s.label}</span>
          <span className={css.color}>
            <label className={css.row}><input type="checkbox" className={ui.check} checked={auto}
              onChange={(e) => set(e.target.checked ? "auto" : "#f6f2ec")} />{t("builder.settings.auto")}</label>
            {!auto && <Swatch label={s.label} value={String(s.value)} set={set} />}
          </span></div>
      );
    }
    case "image":
      return (
        <div className={css.field}><span className={css.name}>{s.label}</span>
          <span className={css.color}>
            <button className={ui.toolLined} onClick={async () => {
              const [p] = await call<string[]>("dialog.files", { filter: t("builder.filter.images") });
              if (p) await call("theme.image", { key: s.key, path: p });
            }}>{s.value ? t("builder.settings.imageChange") : t("builder.settings.imagePick")}</button>
            {Boolean(s.value) && <button className={ui.tool} onClick={() => set(null)}>{t("builder.settings.reset")}</button>}
          </span></div>
      );
    default:
      return <Text s={s} set={set} />;
  }
}

function Text({ s, set }: { s: Setting; set: (v: unknown) => void }) {
  return (
    <label className={css.field}><span className={css.name}>{s.label}</span>
      <input className={ui.input} defaultValue={String(s.value ?? "")} key={String(s.value ?? "")}
        onBlur={(e) => e.target.value !== String(s.value ?? "") && set(e.target.value)} /></label>
  );
}

/** Follows the committed value from the host unless the user is mid-change. */
function useDraft<T>(value: T) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return [draft, setDraft] as const;
}

/** Calls `commit` on the native change event: the end of a drag, a keyboard step, or the colour picker closing.
 *  React's onChange is the input event, which fired a full theme render and preview reload for every pixel dragged. */
function useCommit(commit: (el: HTMLInputElement) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const latest = useRef(commit);
  latest.current = commit;
  useEffect(() => {
    const el = ref.current!;
    const fn = () => latest.current(el);
    el.addEventListener("change", fn);
    return () => el.removeEventListener("change", fn);
  }, []);
  return ref;
}

function Range({ s, id, set }: { s: Setting; id: string; set: (v: unknown) => void }) {
  const [v, setV] = useDraft(typeof s.value === "number" ? s.value : Number(s.value ?? s.min ?? 0));
  const ref = useCommit((el) => set(Number(el.value)));
  return (
    <label className={css.field} htmlFor={id}><span className={css.name}>{s.label} <span className="num">{v}{s.unit ?? ""}</span></span>
      <input ref={ref} id={id} type="range" className={css.range} min={s.min} max={s.max} step={s.step ?? 1} value={v}
        onChange={(e) => setV(Number(e.target.value))} /></label>
  );
}

function Swatch({ label, value, set }: { label: string; value: string; set: (v: unknown) => void }) {
  const [v, setV] = useDraft(value);
  const ref = useCommit((el) => el.value !== value && set(el.value));
  return <input ref={ref} type="color" aria-label={label} className={css.swatch} value={v} onChange={(e) => setV(e.target.value)} />;
}
