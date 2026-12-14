/*
 * PURPOSE:
 * Renders the overview and biography section on the public area page.
 *
 * FLOW:
 * Public Area Discovery Flow
 *
 * RESPONSIBILITY:
 * Displays the area description/bio without exposing administrative external-link metadata publicly.
 */

import type { Area } from "../../types/area";

type AreaOverviewProps = {
  area: Area;
};

export function AreaOverview({ area }: AreaOverviewProps) {
  return (
    <section>
      <h2>About {area.name}</h2>
      {area.description && <p>{area.description}</p>}
    </section>
  );
}
