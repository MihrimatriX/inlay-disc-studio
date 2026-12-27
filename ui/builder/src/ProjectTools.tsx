import { call } from "./host";
import { t } from "./i18n";
import { save } from "./actions";
import { Icon } from "./icons";
import type { View } from "./types";
import ui from "./ui.module.css";

/** Undo, redo and save, beside their shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S). */
export function ProjectTools({ view }: { view: View }) {
  const p = view.project;
  return (
    <>
      <button className={ui.toolIcon} onClick={() => call("undo")} disabled={!p.canUndo} aria-label={t("builder.undo")} title={`${t("builder.undo")} (Ctrl+Z)`}><Icon name="undo" size={17} /></button>
      <button className={ui.toolIcon} onClick={() => call("redo")} disabled={!p.canRedo} aria-label={t("builder.redo")} title={`${t("builder.redo")} (Ctrl+Y)`}><Icon name="redo" size={17} /></button>
      <button className={ui.tool} onClick={() => save(view)} disabled={view.phase === "empty"} title="Ctrl+S">{t("builder.save")}</button>
      <span className={ui.divider} />
    </>
  );
}
