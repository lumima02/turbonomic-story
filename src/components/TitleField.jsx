import React from 'react';

// The title screen's backdrop: a 3 × 3 field of the story's isometric blocks, like its stage. A few drift out of balance (red: congested,
// yellow: oversized) and settle back to healthy teal, over and over, which is Turbonomic's job in five seconds.
// Pure CSS animation (index.scss); it pauses once the story starts and stays still for reduced motion.

// Same geometry as the story's stage (Stage.jsx): grid spacing G, block edge E, true isometric faces, and a plate that
// reaches 0.8 of a cell past the outer cells' centers on every side, so the blocks sit centered with the same margins.
const G = 112, E = 66;
const W = 0.866 * E, D = 0.5 * E, H = E;
const N = 3;               // 3 × 3 grid, like the story's stage
// Blocks that drift out of balance: [row, column, state, delay in seconds]. The rest stay healthy.
const DRIFT = { '0,1': ['red', 0], '1,2': ['yellow', 1.8], '2,0': ['yellow', 3.6], '1,1': ['red', 5.4] };
const pts = a => a.map(p => p.join(',')).join(' ');
const cell = (i, j) => [(i - j) * G * 0.866, (i + j - (N - 1)) * G * 0.5];   // a block's footprint center
const PLATE_MARGIN = 0.8;

export default function TitleField({ paused }) {
  const blocks = [];
  for (let k = 0; k <= 2 * (N - 1); k++) {           // back to front, so nearer blocks overlap farther ones
    for (let i = 0; i < N; i++) {
      const j = k - i;
      if (j < 0 || j >= N) continue;
      const [x, y] = cell(i, j);
      const d = DRIFT[`${i},${j}`];
      const faces = {
        top: pts([[x - W, y - H], [x, y + D - H], [x + W, y - H], [x, y - D - H]]),
        left: pts([[x - W, y], [x, y + D], [x, y + D - H], [x - W, y - H]]),
        right: pts([[x, y + D], [x + W, y], [x + W, y - H], [x, y + D - H]])
      };
      blocks.push(
        <g key={`${i},${j}`} className={'tf-block' + (d ? ` tf-block--${d[0]}` : '')} style={d ? { animationDelay: `${d[1]}s` } : undefined}>
          {['top', 'left', 'right'].map(f => <polygon key={f} className={`tf-${f}`} points={faces[f]} style={d ? { animationDelay: `${d[1]}s` } : undefined} />)}
        </g>
      );
    }
  }
  const a = -PLATE_MARGIN, b = N - 1 + PLATE_MARGIN;
  const corners = [cell(a, a), cell(b, a), cell(b, b), cell(a, b)];
  const plate = pts(corners);
  // Frame: the plate's side corners and front corner, and the back block's top above the plate's back corner.
  const pad = 4, xMax = Math.max(...corners.map(c => c[0])) + pad;
  const top = Math.min(cell(0, 0)[1] - D - H, corners[0][1]) - pad, bottom = Math.max(...corners.map(c => c[1])) + pad;
  return (
    <svg className={'title__field' + (paused ? ' is-paused' : '')} viewBox={`${-xMax} ${top} ${2 * xMax} ${bottom - top}`} aria-hidden="true" focusable="false">
      <polygon className="tf-plate" points={plate} />
      {blocks}
    </svg>
  );
}
