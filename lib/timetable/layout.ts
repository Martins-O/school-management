export interface LayoutEvent {
  _id: string;
  startTime: string;
  endTime: string;
}

export function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

// Layout overlapping events side-by-side (calendar style).
export function layoutDayEvents(
  events: LayoutEvent[],
): Map<string, { col: number; numCols: number }> {
  const layout = new Map<string, { col: number; numCols: number }>();
  if (events.length === 0) return layout;
  const sorted = [...events].sort((a, b) =>
    timeToMin(a.startTime) - timeToMin(b.startTime) ||
    timeToMin(b.endTime) - timeToMin(a.endTime),
  );
  let cluster: LayoutEvent[] = [];
  let lanes: LayoutEvent[][] = [];
  let clusterEnd: number | null = null;
  const colOf = new Map<string, number>();

  function finalize() {
    if (cluster.length === 0) return;
    const numCols = Math.max(lanes.length, 1);
    for (const ev of cluster) {
      layout.set(ev._id, { col: colOf.get(ev._id) ?? 0, numCols });
    }
    cluster = [];
    lanes = [];
    clusterEnd = null;
    colOf.clear();
  }

  for (const ev of sorted) {
    const s = timeToMin(ev.startTime);
    const e = timeToMin(ev.endTime);
    if (cluster.length > 0 && clusterEnd !== null && s >= clusterEnd) {
      finalize();
    }
    let placed = false;
    for (let c = 0; c < lanes.length; c++) {
      const last = lanes[c][lanes[c].length - 1];
      if (timeToMin(last.endTime) <= s) {
        lanes[c].push(ev);
        colOf.set(ev._id, c);
        placed = true;
        break;
      }
    }
    if (!placed) {
      lanes.push([ev]);
      colOf.set(ev._id, lanes.length - 1);
    }

    cluster.push(ev);
    if (clusterEnd === null || e > clusterEnd) clusterEnd = e;
  }
  finalize();
  return layout;
}
