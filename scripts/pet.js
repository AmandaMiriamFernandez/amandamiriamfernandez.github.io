// A little pixel character that runs in along the footer when you reach the end of the page.
// It keeps running back and forth. Click it to make it hop.
// Each page picks its character in the script tag, for example:
//   <script src="scripts/pet.js" data-pet="journalist"></script>
// Choices: "journalist", "producer", or leave it out for the yellow critter.

(function () {
  const footer = document.querySelector('.site-footer');
  if (!footer) return;
  const choice = (document.currentScript && document.currentScript.dataset.pet) || 'critter';

  // ---- Settings (change these to adjust the character) ----
  const RUN_SPEED = 160;    // how fast it runs (screen pixels per second)
  const STOP_AT = 0.5;      // where it stands if visitors turned off motion (0.5 = middle)

  // ---- The characters: one letter per pixel, "." = empty ----
  // body = the picture without legs; blinkRow / blinkLine = the eye row with eyes closed;
  // legsA and legsB swap back and forth while running; rest = legs while standing still.
  const CHARACTERS = {

    // The yellow critter (not used right now)
    critter: {
      pixel: 4,
      colors: { o: '#111', b: '#ffd84d', p: '#ff6b9a' },
      body: [
        '.oo......oo.',
        'obbo....obbo',
        'obbboooobbbo',
        'obbbbbbbbbbo',
        'obbobbbbobbo',
        'obbobbbbobbo',
        'opbbbbbbbbpo',
        'obbbboobbbbo',
        'obbbbbbbbbbo',
        '.oooooooooo.',
      ],
      blinkRow: 4,
      blinkLine: 'obbbbbbbbbbo',
      legsA: ['.oo......oo.'],
      legsB: ['...oo..oo...'],
      rest: ['............'],
    },

    // A journalist holding out a newspaper (not used right now)
    journalist: {
      pixel: 3,
      colors: {
        h: '#3b2417',   // hair
        s: '#e8b58a',   // skin (face and hands)
        e: '#111',      // eyes
        m: '#b5523b',   // mouth
        c: '#a259e0',   // cardigan (site purple)
        w: '#ffffff',   // newspaper
        k: '#111',      // newspaper name
        b: '#ff6b9a',   // chart bars (site pink)
        l: '#9a9a9a',   // lines of text
        d: '#2b3a55',   // trousers
        o: '#111',      // shoes
      },
      body: [
        '...hhhhhh..........',
        '..hhhhhhhh.........',
        '..hssssssh.........',
        '..hsessesh.........',   // eyes
        '..hssssssh.........',
        '...ssmmss.wwwwwwwww',   // the newspaper starts here
        '..ccccccccwkkkkkkkw',   // bold name across the top
        '.scccccccswwwwwwwww',   // hand holding the paper
        '.scccccccswwwwwbwlw',   // a bar chart, rising to the right
        '..ccccccccwwwbwbwww',
        '..ccccccccwbwbwbwlw',
        '..ddddddddwkkkkkwww',   // bottom line of the chart
      ],
      blinkRow: 3,
      blinkLine: '..hssssssh.........',
      legsA: ['..dd....dd.........', '.oo.....oo.........'],
      legsB: ['....dddd...........', '....oooo...........'],
      rest:  ['...dd..dd..........', '...oo..oo..........'],
    },

    // A video producer with a camera on the shoulder (Captured page)
    producer: {
      pixel: 3,
      colors: {
        a: '#ff6b9a',   // cap (site pink)
        h: '#3b2417',   // hair
        s: '#e8b58a',   // skin
        e: '#111',      // eyes
        m: '#b5523b',   // mouth
        k: '#333333',   // camera
        l: '#7fc8ff',   // camera lens
        r: '#ff3b30',   // red recording light
        t: '#ffd84d',   // t-shirt (site yellow)
        d: '#3d5a80',   // jeans
        o: '#111',      // shoes
      },
      body: [
        '...aaaaaa...',
        '.aaaaaaaa...',   // cap brim
        '..hssssssh..',
        '..hsesseshh.',
        '..hssssshkkr',   // camera with its red light
        '...ssmmsklkk',   // camera lens
        '..ttttttkkkk',
        '.stttttttsk.',   // hand holding the camera
        '.stttttttt..',
        '..tttttttt..',
        '..dddddddd..',
        '..dddddddd..',
      ],
      blinkRow: 3,
      blinkLine: '..hsssssshh.',
      legsA: ['..dd....dd..', '.oo......oo.'],
      legsB: ['....dddd....', '....oooo....'],
      rest:  ['...dd..dd...', '...oo..oo...'],
    },
  };

  const pick = CHARACTERS[choice] || CHARACTERS.critter;
  const PIXEL = pick.pixel;
  const COLORS = pick.colors;
  const blinkingBody = pick.body.slice();
  blinkingBody[pick.blinkRow] = pick.blinkLine;

  const frames = {
    runA: pick.body.concat(pick.legsA),
    runB: pick.body.concat(pick.legsB),
    sit: pick.body.concat(pick.rest),
    blink: blinkingBody.concat(pick.rest),
  };

  // Turn a drawing into an SVG picture made of little squares
  function toSVG(rows) {
    let squares = '';
    rows.forEach((row, y) => {
      [...row].forEach((letter, x) => {
        if (COLORS[letter]) {
          squares += `<rect x="${x}" y="${y}" width="1" height="1" fill="${COLORS[letter]}"/>`;
        }
      });
    });
    const w = rows[0].length;
    const h = rows.length;
    return `<svg viewBox="0 0 ${w} ${h}" width="${w * PIXEL}" height="${h * PIXEL}" shape-rendering="crispEdges">${squares}</svg>`;
  }

  // ---- Put the pet on the page (hidden off the right edge) ----
  const pet = document.createElement('button');
  pet.className = 'pet';
  pet.setAttribute('aria-label', 'A little ' + choice + '. Click to make it hop.');
  footer.appendChild(pet);

  function show(frameName) { pet.innerHTML = toSVG(frames[frameName]); }
  show('sit');

  const petWidth = frames.sit[0].length * PIXEL;
  let x = footer.clientWidth + 10;     // start just past the right edge
  let direction = -1;                  // -1 = running left, 1 = running right
  pet.style.left = x + 'px';

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Running back and forth along the footer, forever ----
  function startRunning() {
    if (calm) {                        // no motion: just appear in the middle, blinking
      pet.style.left = (footer.clientWidth - petWidth) * STOP_AT + 'px';
      startBlinking();
      return;
    }

    // Swap legs back and forth
    let step = 0;
    setInterval(() => {
      step++;
      show(step % 2 ? 'runA' : 'runB');
    }, 120);

    // Move a little every frame; turn around at each end of the footer
    let last = performance.now();
    function move(now) {
      const seconds = (now - last) / 1000;
      last = now;
      x += direction * RUN_SPEED * seconds;
      const rightEnd = footer.clientWidth - petWidth - 10;
      if (x <= 10) { x = 10; direction = 1; }
      if (x >= rightEnd && direction === 1) { x = rightEnd; direction = -1; }
      pet.style.left = x + 'px';
      pet.classList.toggle('facing-right', direction === 1);   // mirror it when running right
      requestAnimationFrame(move);
    }
    requestAnimationFrame(move);
  }

  // ---- Blink every few seconds (only used when motion is turned off) ----
  function startBlinking() {
    setInterval(() => {
      show('blink');
      setTimeout(() => show('sit'), 180);
    }, 3200);
  }

  // ---- Click: hop and show a heart ----
  pet.addEventListener('click', () => {
    pet.classList.remove('hop');
    void pet.offsetWidth;              // restart the hop if clicked again quickly
    pet.classList.add('hop');

    const heart = document.createElement('span');
    heart.className = 'pet-heart';
    heart.textContent = '♥';
    heart.style.left = (x + petWidth / 2) + 'px';
    footer.appendChild(heart);
    setTimeout(() => heart.remove(), 1000);
  });

  // ---- Start running the first time the footer comes into view ----
  const watcher = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      watcher.disconnect();
      startRunning();
    }
  });
  watcher.observe(footer);
})();
