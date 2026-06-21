/* eslint-disable @next/next/no-img-element */
"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxFileSize = 5 * 1024 * 1024;

type Preview = { name: string; url: string; size: number };

export function IncidentPhotoInput({ name = "photos" }: { name?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("Sin imagenes seleccionadas");

  const totalSize = useMemo(() => previews.reduce((sum, file) => sum + file.size, 0), [previews]);

  function syncFiles(files: File[]) {
    const dataTransfer = new DataTransfer();
    files.forEach((file) => dataTransfer.items.add(file));
    if (inputRef.current) inputRef.current.files = dataTransfer.files;
    setPreviews(files.map((file) => ({ name: file.name, size: file.size, url: URL.createObjectURL(file) })));
    setStatus(files.length ? `${files.length} imagen(es) listas para subir` : "Sin imagenes seleccionadas");
  }

  return (
    <div className="md:col-span-2">
      <label className="block text-sm font-medium text-foreground">
        Fotos
        <input
          ref={inputRef}
          name={name}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="mt-2 w-full rounded-md border border-foreground/15 px-3 py-2 text-sm"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            const invalid = files.find((file) => !allowedTypes.includes(file.type) || file.size > maxFileSize);
            if (invalid) {
              setError(`${invalid.name} no es valido. Usa jpg, jpeg, png o webp, maximo 5 MB.`);
              syncFiles([]);
              return;
            }
            setError(null);
            syncFiles(files);
          }}
        />
      </label>
      <div className="mt-2 rounded-md bg-background p-3 text-sm text-foreground/65">
        {status}. {totalSize > 0 ? `${(totalSize / 1024 / 1024).toFixed(2)} MB seleccionados.` : ""}
      </div>
      {error && <p className="mt-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {previews.length > 0 && (
        <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {previews.map((preview, index) => (
            <div key={preview.url} className="relative overflow-hidden rounded-md border border-foreground/10 bg-white">
              <img src={preview.url} alt={preview.name} className="h-28 w-full object-cover" />
              <button
                type="button"
                className="absolute right-2 top-2 rounded-full bg-white p-1 text-foreground shadow"
                onClick={() => {
                  const files = Array.from(inputRef.current?.files ?? []);
                  files.splice(index, 1);
                  syncFiles(files);
                }}
                aria-label="Quitar imagen"
              >
                <X size={15} />
              </button>
              <p className="truncate px-2 py-1 text-xs text-foreground/60">{preview.name}</p>
            </div>
          ))}
        </div>
      )}
      <p className="mt-2 inline-flex items-center gap-2 text-xs text-foreground/55"><ImagePlus size={14} /> jpg, jpeg, png o webp. Maximo 5 MB por imagen.</p>
    </div>
  );
}
