// Folder/file drop target. The page never sees paths; the host reads them from the dropped File objects.
import { useState, type DragEvent } from "react";
import { drop } from "./host";

/** `fresh`: what is dropped starts a new disc (Başlangıç) instead of joining the open one. */
export function useDrop(fresh = false) {
  const [over, setOver] = useState(false);
  const has = (e: DragEvent) => [...e.dataTransfer.types].includes("Files");
  return {
    over,
    props: {
      onDragOver: (e: DragEvent) => { if (!has(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; setOver(true); },
      onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); },
      onDrop: async (e: DragEvent) => {
        e.preventDefault();
        setOver(false);
        if (e.dataTransfer.files.length === 0) return;
        await drop(e.dataTransfer.files, fresh);
      },
    },
  };
}
