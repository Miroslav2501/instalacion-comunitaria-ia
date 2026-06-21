"use client";

import { Trash2 } from "lucide-react";

export function DeleteCommunityButton({ action }: { action: (formData: FormData) => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm("Confirma que quieres eliminar esta comunidad. Esta accion no se puede deshacer.")) {
          event.preventDefault();
        }
      }}
    >
      <button className="inline-flex items-center gap-2 rounded-md border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50">
        <Trash2 size={16} />
        Eliminar
      </button>
    </form>
  );
}