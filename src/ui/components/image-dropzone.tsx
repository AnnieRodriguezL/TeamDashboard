import type { ReactNode } from "react";
import { Button } from "./ui/button";
import { FieldGroup } from "./ui/field";

export type Thumbnail = { key: string; name: string; src: string; href?: string };

type Props = {
  label: string;
  images: Thumbnail[];
  disabled: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (key: string) => void;
  children?: ReactNode;
};

/** Recuadro de imágenes: elegir archivos, arrastrarlos o pegarlos con Ctrl+V. `children` es su título. */
export function ImageDropzone({ label, images, disabled, onAdd, onRemove, children }: Props) {
  const add = (files: FileList | null) => {
    const pictures = [...(files ?? [])].filter((file) => file.type.startsWith("image/"));
    if (pictures.length && !disabled) onAdd(pictures);
  };
  return (
    <FieldGroup label={children}>
      <div tabIndex={0} role="group" aria-label={label}
        className="flex flex-wrap items-center gap-3 rounded-panel border border-dashed border-muted p-3"
        onPaste={(event) => add(event.clipboardData.files)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); add(event.dataTransfer.files); }}>
        {images.map((image) => <Thumb key={image.key} image={image} disabled={disabled} onRemove={() => onRemove(image.key)} />)}
        <label className="cursor-pointer text-sm text-muted hover:text-brand">
          <input type="file" accept="image/*" multiple disabled={disabled} hidden
            onChange={(event) => { add(event.target.files); event.target.value = ""; }} />
          + Elegir imágenes · o arrastra / pega (Ctrl+V) aquí
        </label>
      </div>
    </FieldGroup>
  );
}

function Thumb({ image, disabled, onRemove }: { image: Thumbnail; disabled: boolean; onRemove: () => void }) {
  const picture = <img src={image.src} alt={image.name} title={image.name} className="h-18 w-24 rounded-lg object-cover" />;
  return (
    <div className="flex flex-col items-center gap-1">
      {image.href ? <a href={image.href} target="_blank" rel="noreferrer">{picture}</a> : picture}
      <Button variant="secondary" size="sm" aria-label={`Quitar ${image.name}`} disabled={disabled} onClick={onRemove}>Quitar</Button>
    </div>
  );
}
