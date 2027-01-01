// Fit k-means to a small image in RGB space. Keep assignments at display resolution.
export function segmentImage(rgb: Uint8ClampedArray, k = 4) {
  const pixels = rgb.length / 4;
  const centers = [[rgb[0], rgb[1], rgb[2]]];
  const nearest = new Float64Array(pixels).fill(Infinity);
  while (centers.length < k) {
    const last = centers[centers.length - 1];
    let farthest = 0;
    for (let p = 0; p < pixels; p++) {
      const i = p * 4;
      const distance = (rgb[i] - last[0]) ** 2 + (rgb[i+1] - last[1]) ** 2 + (rgb[i+2] - last[2]) ** 2;
      nearest[p] = Math.min(nearest[p], distance);
      if (nearest[p] > nearest[farthest]) farthest = p;
    }
    if (!nearest[farthest]) break;
    centers.push(Array.from(rgb.slice(farthest * 4, farthest * 4 + 3)));
  }
  const groups = new Uint8Array(pixels);
  const counts = new Uint32Array(centers.length);
  for (let pass = 0; pass < 10; pass++) {
    counts.fill(0);
    const sums = centers.map(() => [0, 0, 0]);
    let changed = false;
    for (let p = 0; p < pixels; p++) {
      const i = p * 4;
      let best = 0, distance = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const mean = centers[c];
        const d = (rgb[i] - mean[0]) ** 2 + (rgb[i+1] - mean[1]) ** 2 + (rgb[i+2] - mean[2]) ** 2;
        if (d < distance) { distance = d; best = c; }
      }
      changed ||= groups[p] !== best;
      groups[p] = best;
      counts[best]++;
      for (let ch = 0; ch < 3; ch++) sums[best][ch] += rgb[i + ch];
    }
    if (!changed && pass > 0) break;
    for (let c = 0; c < centers.length; c++) {
      if (counts[c]) centers[c] = sums[c].map(value => value / counts[c]);
    }
  }
  return {groups, counts};
}
