import React from 'react';

// The title screen's backdrop: a field of the story's isometric blocks. A few drift out of balance (red: congested,
// yellow: oversized) and settle back to healthy teal, over and over, which is Turbonomic's job in five seconds.
// Pure CSS animation (index.scss); it pauses once the story starts and stays still for reduced motion.

const A = 34;              // half the width of a block's top face
const GAP = 0.82;          // blocks fill 82% of their cell, leaving a gutter
const N = 4;               // 4 × 4 grid
// Blocks that drift out of balance: [row, column, state, delay in seconds]. The rest stay healthy.
const DRIFT = { '0,1': ['red', 0], '1,3': ['yellow', 1.4], '2,0': ['yellow', 2.6], '3,2': ['red', 3.8], '1,1': ['red', 5] };
const MISSING = new Set(['0,3', '3,0']);   // the left and right corners are open, mirror images, so the cluster stays centered

const iso = (i, j) => [(j - i) * A, (i + j) * A / 2];

export default function TitleField({ paused }) {
  const size = A * GAP, h = size * 1.05;   // a block's half-width and height
  const blocks = [];
  for (let s = 0; s <= 2 * (N - 1); s++) {           // back to front, so nearer blocks overlap farther ones
    for (let i = 0; i < N; i++) {
      const j = s - i;
      if (j < 0 || j >= N || MISSING.has(`${i},${j}`)) continue;
      const [cx, cy] = iso(i, j), top = cy - h;
      const d = DRIFT[`${i},${j}`];
      const faces = {
        top: `${cx},${top - size / 2} ${cx + size},${top} ${cx},${top + size / 2} ${cx - size},${top}`,
        left: `${cx - size},${top} ${cx},${top + size / 2} ${cx},${top + size / 2 + h} ${cx - size},${top + h}`,
        right: `${cx},${top + size / 2} ${cx + size},${top} ${cx + size},${top + h} ${cx},${top + size / 2 + h}`
      };
      blocks.push(
        <g key={`${i},${j}`} className={'tf-block' + (d ? ` tf-block--${d[0]}` : '')} style={d ? { animationDelay: `${d[1]}s` } : undefined}>
          {['top', 'left', 'right'].map(f => <polygon key={f} className={`tf-${f}`} points={faces[f]} style={d ? { animationDelay: `${d[1]}s` } : undefined} />)}
        </g>
      );
    }
  }
  // The base plate under the grid, like the story's stage: its corners are the outer corners of the grid's cells,
  // and each block's base sits centered on its cell, so the blocks are centered on the plate.
  const plate = [iso(-0.5, -0.5), iso(-0.5, N - 0.5), iso(N - 0.5, N - 0.5), iso(N - 0.5, -0.5)].map(([x, y]) => `${x},${y}`).join(' ');
  const pad = 4, w = N * A + pad, top = -(h + size / 2) - pad, bottom = (N - 0.5) * A + pad;   // down to the plate's front corner
  return (
    <svg className={'title__field' + (paused ? ' is-paused' : '')} viewBox={`${-w} ${top} ${2 * w} ${bottom - top}`} aria-hidden="true" focusable="false">
      <polygon className="tf-plate" points={plate} />
      {blocks}
    </svg>
  );
}
