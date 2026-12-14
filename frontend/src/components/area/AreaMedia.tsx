/*
 * PURPOSE:
 * Renders the brand media showcase grid on the public area page.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Filters and renders active area brand imagery in a visual grid.
 * Returns null if no images are present.
 */

import type { Media } from "../../types/project";
import { getOptimizedImageUrl } from "../../utils/image";

type AreaMediaProps = {
  media: Media[];
};

export function AreaMedia({ media }: AreaMediaProps) {
  const images = media.filter((item) => item.type === "IMAGE");

  if (images.length === 0) {
    return null;
  }

  return (
    <section className="area-media">
      <div className="area-media-header">
        <p>Discover the area</p>
        <h2>Built around better places to live.</h2>
      </div>

      <div className="area-media-grid">
        {images.map((item) => (
          <figure key={item.id} className="area-media-item">
            <img
              src={getOptimizedImageUrl(item.url)}
              alt={item.altText ?? ""}
              loading="lazy"
            />
          </figure>
        ))}
      </div>
    </section>
  );
}