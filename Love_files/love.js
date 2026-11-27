(() => {
  const clock = document.querySelector("#clock");
  // The original start time was May 20, 2021 at 20:30 in China.
  const since = Date.parse(clock.dataset.since);
  const twoDigits = (value) => String(value).padStart(2, "0");

  function updateClock() {
    const elapsed = Math.max(0, Math.floor((Date.now() - since) / 1000));
    const days = Math.floor(elapsed / 86400);
    const hours = twoDigits(Math.floor(elapsed / 3600) % 24);
    const minutes = twoDigits(Math.floor(elapsed / 60) % 60);
    const seconds = twoDigits(elapsed % 60);
    clock.textContent = `${days} 天 ${hours} 小时 ${minutes} 分 ${seconds} 秒`;
  }

  updateClock();
  window.setInterval(updateClock, 1000);

  const story = document.querySelector(".story");
  const letter = document.querySelector("#letter");
  const stage = document.querySelector("#stage");
  const start = document.querySelector("#start");
  const canvas = document.querySelector("#canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const width = canvas.width;
  const height = canvas.height;
  const ground = 516;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const mix = (from, to, progress) => from + (to - from) * progress;

  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  context.scale(canvas.width / width, canvas.height / height);

  const heart = new Path2D("M0 .85 C-2 -.43 -1.03 -1.58 0 -.61 C1.03 -1.58 2 -.43 0 .85Z");
  const palette = ["#a42f51", "#c53d61", "#db5371", "#ed7189", "#f6a5aa", "#e4867b", "#bc4569"];

  // Branches grow along quadratic curves from the trunk toward the canopy.
  const branches = [
    { from: [280, 516], bend: [325, 326], tip: [270, 128], width: 25, delay: 0 },
    { from: [294, 399], bend: [223, 363], tip: [138, 253], width: 13, delay: 0.31 },
    { from: [298, 351], bend: [367, 322], tip: [421, 220], width: 12, delay: 0.44 },
    { from: [300, 319], bend: [268, 240], tip: [180, 191], width: 10, delay: 0.52 },
    { from: [296, 261], bend: [346, 224], tip: [371, 133], width: 8, delay: 0.65 },
    { from: [230, 359], bend: [205, 300], tip: [172, 290], width: 5, delay: 0.65 },
    { from: [356, 320], bend: [398, 315], tip: [444, 261], width: 5, delay: 0.73 },
    { from: [246, 239], bend: [231, 201], tip: [230, 147], width: 4, delay: 0.77 },
    { from: [339, 221], bend: [383, 210], tip: [414, 170], width: 4, delay: 0.83 }
  ];

  let randomState = 527;
  function random() {
    randomState = (Math.imul(1664525, randomState) + 1013904223) >>> 0;
    return randomState / 4294967296;
  }

  const blossoms = [];
  while (blossoms.length < 390) {
    const x = (random() * 2 - 1) * 1.18;
    const y = (random() * 2 - 1) * 1.27;
    if ((x * x + y * y - 1) ** 3 > x * x * y ** 3) continue;

    blossoms.push({
      x: 282 + x * 172,
      y: 241 - y * 171,
      size: 4.5 + random() * 10,
      angle: (random() - 0.5) * 1.35,
      color: palette[Math.floor(random() * palette.length)],
      delay: random() * 0.72
    });
  }

  function drawHeart(target, x, y, size, angle, color, alpha = 1) {
    target.save();
    target.translate(x, y);
    target.rotate(angle);
    target.scale(size, size);
    target.fillStyle = color;
    target.globalAlpha = alpha;
    target.fill(heart);
    target.restore();
  }

  function drawBranch(target, branch, progress) {
    const length = clamp((progress - branch.delay) / (1 - branch.delay));
    if (!length) return;

    const [x0, y0] = branch.from;
    const [x1, y1] = branch.bend;
    const [x2, y2] = branch.tip;
    const nearSide = [];
    const farSide = [];
    for (let index = 0; index <= 24; index += 1) {
      const t = length * index / 24;
      const ax = mix(x0, x1, t);
      const ay = mix(y0, y1, t);
      const bx = mix(x1, x2, t);
      const by = mix(y1, y2, t);
      const x = mix(ax, bx, t);
      const y = mix(ay, by, t);
      const radius = (branch.width / 2 - 0.6) * (1 - t) + 0.6;
      const tangentLength = Math.hypot(bx - ax, by - ay);
      const dx = (by - ay) / tangentLength * radius;
      const dy = (ax - bx) / tangentLength * radius;
      nearSide.push([x + dx, y + dy]);
      farSide.push([x - dx, y - dy]);
    }

    target.beginPath();
    target.moveTo(...nearSide[0]);
    for (const point of nearSide.slice(1).concat(farSide.reverse())) {
      target.lineTo(...point);
    }
    target.closePath();
    target.fill();
  }

  function drawTree(target, growth, bloom) {
    target.strokeStyle = "#d7ad98";
    target.lineWidth = 1.5;
    target.beginPath();
    target.moveTo(48, ground);
    target.lineTo(width - 48, ground);
    target.stroke();

    target.fillStyle = "#855341";
    for (const branch of branches) drawBranch(target, branch, growth);

    for (const blossom of blossoms) {
      const open = clamp((bloom - blossom.delay) / 0.28);
      if (open > 0) {
        drawHeart(target, blossom.x, blossom.y, blossom.size * open, blossom.angle, blossom.color, open);
      }
    }
  }

  function typeLetter() {
    const lines = Array.from(letter.querySelectorAll(".say"), (line) => {
      const characters = Array.from(line.textContent);
      const written = document.createTextNode("");
      const unwritten = document.createElement("span");
      unwritten.className = "unwritten";
      unwritten.textContent = line.textContent;
      line.replaceChildren(written, unwritten);
      return { characters, written, unwritten, visible: 0 };
    });
    const characterCount = lines.reduce((total, line) => total + line.characters.length, 0);
    const started = performance.now();

    function typeFrame(now) {
      const progress = reduceMotion.matches ? 1 : clamp((now - started) / 2800);
      let remaining = Math.floor(progress * characterCount);
      for (const line of lines) {
        const visible = Math.min(remaining, line.characters.length);
        if (visible !== line.visible) {
          line.written.data = line.characters.slice(0, visible).join("");
          line.unwritten.textContent = line.characters.slice(visible).join("");
          line.visible = visible;
        }
        remaining -= visible;
      }
      if (progress < 1) requestAnimationFrame(typeFrame);
    }

    requestAnimationFrame(typeFrame);
  }

  function driftPetals() {
    // Cache the tree so each frame only has to draw the drifting hearts.
    const still = document.createElement("canvas");
    still.width = canvas.width;
    still.height = canvas.height;
    const stillContext = still.getContext("2d");
    stillContext.scale(still.width / width, still.height / height);
    drawTree(stillContext, 1, 1);

    const petals = Array.from({ length: 13 }, () => ({
      blossom: blossoms[Math.floor(random() * blossoms.length)],
      phase: random(),
      duration: 4200 + random() * 3000
    }));
    const started = performance.now();

    function driftFrame(now) {
      context.clearRect(0, 0, width, height);
      context.drawImage(still, 0, 0, width, height);
      if (reduceMotion.matches) return;

      for (const { blossom, phase, duration } of petals) {
        const progress = ((now - started) / duration + phase) % 1;
        const x = blossom.x + Math.sin(progress * 8 + phase * 6) * 26;
        const y = mix(blossom.y, ground, progress);
        const alpha = Math.sin(progress * Math.PI) * 0.63;
        drawHeart(context, x, y, blossom.size * 0.57, blossom.angle + progress, blossom.color, alpha);
      }
      requestAnimationFrame(driftFrame);
    }

    requestAnimationFrame(driftFrame);
  }

  function play() {
    start.hidden = true;
    const duration = 3200;
    const started = performance.now();

    function frame(now) {
      const elapsed = reduceMotion.matches ? duration : Math.max(0, now - started);
      context.clearRect(0, 0, width, height);
      const growth = clamp((elapsed - 430) / 1460);
      const bloom = clamp((elapsed - 1630) / 1570);
      drawTree(context, growth, bloom);

      if (elapsed < 470) {
        const drop = clamp(elapsed / 470);
        const y = mix(height / 2 - 15, ground, drop ** 2);
        drawHeart(context, width / 2, y, mix(39, 3, drop), 0, "#be1a25", 1 - drop * 0.75);
      }

      if (elapsed < duration) {
        requestAnimationFrame(frame);
        return;
      }

      letter.hidden = false;
      story.classList.add("is-open");
      if (!reduceMotion.matches) {
        typeLetter();
        driftPetals();
      }
    }

    requestAnimationFrame(frame);
  }

  letter.hidden = true;
  stage.hidden = false;
  start.addEventListener("click", play, { once: true });
})();
