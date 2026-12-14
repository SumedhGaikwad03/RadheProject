/*
 * PURPOSE:
 * Renders the brand header section on the public area page.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Displays the area's logo (with fallback initial avatar), area name, and slug.
 */

import type { Area } from "../../types/area";
import { getOptimizedImageUrl } from "../../utils/image";

type AreaHeaderProps = {
  area: Area;
};

export function AreaHeader({ area }: AreaHeaderProps) {
  return (
    <header className="area-header">
      {area.logoUrl ? (
        <img src={getOptimizedImageUrl(area.logoUrl)} alt={`${area.name} area image`} />
      ) : (
        <div className="area-logo-fallback" aria-label="Area emblem unavailable">
          {area.name.slice(0, 1).toUpperCase()}
        </div>
      )}
      <div>
        <h1>{area.name}</h1>
        <p>{area.slug}</p>
      </div>
    </header>
  );
}
