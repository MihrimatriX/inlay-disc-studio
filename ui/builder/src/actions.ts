// Actions several screens and shortcuts share (Ctrl+O, Ctrl+S, …).
import { call } from "./host";
import { t } from "./i18n";
import type { View } from "./types";

/** `fresh` starts a new disc (Başlangıç); otherwise the content joins the open one. */
async function add(paths: string[], fresh: boolean) {
  if (paths.length === 0) return;
  if (fresh) await call("project.new");
  await call("content.add", { paths });
}

export const pickFolder = async (fresh = false) => add(await call<string[]>("dialog.folder"), fresh);
export const pickFiles = async (fresh = false) => add(await call<string[]>("dialog.files", { filter: t("builder.filter.all") }), fresh);

export async function save(view: View) {
  if (view.project.named) return call("project.save");
  const path = await call<string>("dialog.save", { filter: t("builder.filter.project"), name: view.project.name || t("builder.project.untitled") });
  if (path) await call("project.save", { path });
}

export async function open() {
  const [path] = await call<string[]>("dialog.files", { filter: t("builder.filter.project") });
  if (path) await call("project.open", { path });
  return !!path;
}

export async function saveIsoPath(view: View) {
  return call<string>("dialog.save", { filter: t("builder.filter.iso"), name: view.menu?.label ?? view.project.name });
}
