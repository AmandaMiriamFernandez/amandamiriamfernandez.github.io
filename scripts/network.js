// Background animation, played on repeat:
// a few faint lines glide along the background grid, dot to dot, behind the page,
// then fade away, and after a short pause start again.

(function () {
  // Skip it for visitors who turned off motion in their computer settings
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // ---- Settings (change these numbers to adjust the effect) ----
  const GRID = 22;            // size of one grid square (same as background-size in site.css)
  const SPEED = 6;            // pixels a network line moves per frame
  const START_COLUMNS = 5;    // lines start in a 5 x 3 pattern of areas,
  const START_ROWS = 3;       // so they cover the whole background
  const MAX_LINES = 90;       // limit on lines after splitting
  const SPLIT_CHANCE = 0.08;  // chance a line splits in two at a dot
  const TURN_CHANCE = 0.15;   // chance a line turns at a dot (low = neat, straight lines)
  const RUN_TIME = 3500;      // how long the network lines keep running (milliseconds)
  const PAUSE = 1500;         // wait between one run and the next (milliseconds)

  const styles = getComputedStyle(document.body);
  const glow = styles.getPropertyValue('--glow').trim() || 'rgba(255,255,255,0.3)';

  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = window.devicePixelRatio || 1;

  // Makes a see-through canvas that covers the screen
  function makeCanvas(className) {
    const canvas = document.createElement('canvas');
    canvas.className = 'fx-canvas ' + className;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    return { canvas, ctx };
  }

  function randomInt(n) { return Math.floor(Math.random() * n); }

  // ======================= The network lines =======================
  // One run of the animation; it calls itself again when it ends
  function runNetwork() {
  const net = makeCanvas('network-canvas');
  const ctx = net.ctx;
  ctx.strokeStyle = glow;
  ctx.fillStyle = glow;
  ctx.lineWidth = 1;

  const columns = Math.ceil(width / GRID);
  const rows = Math.ceil(height / GRID);
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // right, left, down, up

  // Each line sits on a grid dot and moves toward the next dot
  function newLine(col, row, dir) { return { col, row, dir, moved: 0 }; }

  // Start lines spread over the whole screen: split it into areas, one start in each
  let lines = [];
  for (let a = 0; a < START_COLUMNS; a++) {
    for (let b = 0; b < START_ROWS; b++) {
      const col = Math.floor((a + Math.random()) * columns / START_COLUMNS);
      const row = Math.floor((b + Math.random()) * rows / START_ROWS);
      lines.push(newLine(col, row, randomInt(4)));
    }
  }

  // Grid lines sit on whole pixels, so draw half a pixel in for a sharp line
  function px(n) { return n * GRID + 0.5; }

  function drawDot(col, row) {
    ctx.beginPath();
    ctx.arc(px(col), px(row), 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pick a new direction: usually keep going, sometimes turn (never straight back)
  function nextDirection(dir) {
    const [dx, dy] = directions[dir];
    const choices = [0, 1, 2, 3].filter(i => !(directions[i][0] === -dx && directions[i][1] === -dy));
    return Math.random() < TURN_CHANCE ? choices[randomInt(choices.length)] : dir;
  }

  lines.forEach(l => drawDot(l.col, l.row));
  const netStart = performance.now();

  function networkFrame(now) {
    const stillRunning = now - netStart < RUN_TIME;
    const branches = [];

    lines.forEach(line => {
      const [dx, dy] = directions[line.dir];
      const before = line.moved;
      line.moved = Math.min(GRID, line.moved + SPEED);

      // Draw the little piece of line covered this frame
      ctx.beginPath();
      ctx.moveTo(px(line.col) + dx * before, px(line.row) + dy * before);
      ctx.lineTo(px(line.col) + dx * line.moved, px(line.row) + dy * line.moved);
      ctx.stroke();

      // Reached the next dot
      if (line.moved === GRID) {
        line.col += dx;
        line.row += dy;
        line.moved = 0;
        drawDot(line.col, line.row);
        line.dir = nextDirection(line.dir);

        // Sometimes split into two lines, so it spreads like a network
        if (Math.random() < SPLIT_CHANCE && lines.length + branches.length < MAX_LINES) {
          branches.push(newLine(line.col, line.row, nextDirection(line.dir)));
        }
      }
    });

    // Drop lines that ran off the screen, and add the new branches
    lines = lines
      .filter(l => l.col >= 0 && l.col <= columns && l.row >= 0 && l.row <= rows)
      .concat(branches);

    if (stillRunning && lines.length > 0) {
      requestAnimationFrame(networkFrame);
    } else {
      net.canvas.classList.add('fade-out');
      setTimeout(() => net.canvas.remove(), 800);
      setTimeout(runNetwork, 800 + PAUSE); // start the next run
    }
  }
  requestAnimationFrame(networkFrame);
  }

  runNetwork();
})();
