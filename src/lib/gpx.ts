import { activityTitle } from './activities';
import { RunSession } from './types';

const xml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]!));

/** GPX 1.1, which Strava, Garmin and Komoot can import. Pauses become separate track segments. */
export function toGpx(run: RunSession): string {
  const start = new Date(run.startTime).getTime();
  const type = { run: 'running', walk: 'walking', hike: 'hiking', bike: 'cycling' }[run.activityType ?? 'run'];
  const segments: string[][] = [[]];
  run.route.forEach((p, i) => {
    if (p.gap && i > 0) segments.push([]);
    const at = new Date(p.t !== undefined ? start + p.t * 1000 : p.timestamp).toISOString();
    segments[segments.length - 1].push(
      `<trkpt lat="${p.latitude.toFixed(6)}" lon="${p.longitude.toFixed(6)}">${p.altitude !== undefined ? `<ele>${p.altitude.toFixed(1)}</ele>` : ''}<time>${at}</time></trkpt>`,
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="GoFit" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><time>${new Date(start).toISOString()}</time></metadata>
<trk><name>${xml(activityTitle(run))}</name><type>${type}</type>
${segments.filter((s) => s.length).map((s) => `<trkseg>\n${s.join('\n')}\n</trkseg>`).join('\n')}
</trk>
</gpx>
`;
}
