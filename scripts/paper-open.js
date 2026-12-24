// Page-opening animation for the Video page:
// plays a clip of a crumpled paper ball unfolding. Once it is flat, the same paper keeps
// spreading out in small jumps until it fills the screen, while the page's words and videos
// appear on top of it. The page's background is a still of that paper at full size,
// so when the clip is removed nothing changes.
// Clip: "Crumpled Paper HD" by MegaGribble (free download, source: youtube.com/watch?v=Ly1Hdjrtj2s).
// This script goes right after <body> so the clip is in place before the page shows.

(function () {
  // Skip it for visitors who turned off motion in their computer settings
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // ---- Settings ----
  const SPEED = 0.7;          // playback speed: 1 = normal, lower = slower
  // The clip is five still photos, one every 7 frames; the last (flat paper) appears 1.4 s in
  // and then just holds still, so the spreading starts right then.
  const SPREAD_AT = 1.45;     // seconds into the clip when the paper starts spreading
  const STEP_TIME = (7 / 25) / SPEED * 1000;   // time between jumps, same pace as the clip
  const STEPS = 5;            // number of jumps to reach the screen edges

  // The flat part of the paper in the clip's last frame, in clip pixels (the clip is 1920 x 1080).
  // assets/paper-bg.jpg is exactly this piece, so the clip ends where the background begins.
  const CLIP_W = 1920, CLIP_H = 1080;
  const PAPER = { x: 520, y: 300, w: 880, h: 530 };

  // ---- Hide the page and put the clip behind it ----
  document.body.classList.add('intro-playing');
  const overlay = document.createElement('div');
  overlay.className = 'paper-intro';
  overlay.innerHTML = `
    <video src="assets/crumpled-paper.mp4" muted playsinline autoplay preload="auto"></video>`;
  document.body.appendChild(overlay);

  const video = overlay.querySelector('video');
  video.playbackRate = SPEED;

  const screenW = window.innerWidth;
  const screenH = window.innerHeight;

  // Start: the whole clip fills the screen
  const startScale = Math.max(screenW / CLIP_W, screenH / CLIP_H);
  const start = {
    scale: startScale,
    left: (screenW - CLIP_W * startScale) / 2,
    top: (screenH - CLIP_H * startScale) / 2,
  };
  // End: the flat paper fills the screen (the same way the background image does)
  const endScale = Math.max(screenW / PAPER.w, screenH / PAPER.h);
  const end = {
    scale: endScale,
    left: screenW / 2 - (PAPER.x + PAPER.w / 2) * endScale,
    top: screenH / 2 - (PAPER.y + PAPER.h / 2) * endScale,
  };

  function mix(a, b, t) { return a + (b - a) * t; }

  // Size the paper: open = 0 is the paper as it is in the clip, open = 1 fills the screen.
  // The page's words fade in by the same amount.
  function spreadTo(open) {
    const scale = mix(start.scale, end.scale, open);
    video.style.width = CLIP_W * scale + 'px';
    video.style.height = CLIP_H * scale + 'px';
    video.style.left = mix(start.left, end.left, open) + 'px';
    video.style.top = mix(start.top, end.top, open) + 'px';
    document.body.style.setProperty('--reveal', open);
  }
  spreadTo(0);

  let spreading = false;
  let finished = false;

  function startSpreading() {
    if (spreading) return;
    spreading = true;
    let step = 1;
    function nextStep() {
      if (finished) return;
      spreadTo(step / STEPS);
      if (step < STEPS) { step++; setTimeout(nextStep, STEP_TIME); }
      else setTimeout(finish, STEP_TIME);
    }
    nextStep();
  }

  // The paper fills the screen: show the page normally and remove the clip
  function finish() {
    if (finished) return;
    finished = true;
    document.body.classList.remove('intro-playing');
    document.body.style.removeProperty('--reveal');
    overlay.remove();
  }

  // Watch the clip and start spreading as soon as the paper is flat
  function watch() {
    if (spreading || finished) return;
    if (video.currentTime >= SPREAD_AT) startSpreading();
    else requestAnimationFrame(watch);
  }
  requestAnimationFrame(watch);

  video.addEventListener('ended', startSpreading);   // in case it ends before we noticed
  video.addEventListener('error', finish);           // if the clip can't load, just show the page
  overlay.addEventListener('click', finish);         // visitors can click to skip
  setTimeout(finish, 12000);                         // safety net: never hide the page for long

  // Some browsers forget the speed once the clip loads, so set it again
  video.addEventListener('loadedmetadata', () => { video.playbackRate = SPEED; });
  video.play().catch(finish);                        // if the browser blocks playing, show the page
})();
