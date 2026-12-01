import Image from "next/image";
import type { SitePhoto } from "@/lib/site-photos";

export function FramedPhoto({
  photo,
  sizes,
  className = "",
  preload = false,
}: {
  photo: SitePhoto;
  sizes: string;
  className?: string;
  preload?: boolean;
}) {
  return (
    <div className={`frame-photo ${className}`.trim()}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        preload={preload}
      />
    </div>
  );
}
