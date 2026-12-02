// Batch layout writes outside ResizeObserver delivery. Multiple measurements
// in one frame need only one update, and must not resize their own observers.
export function scheduleFrame(callback) {
  let frame = null;
  return () => {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => { frame = null; callback(); });
  };
}
