const card = document.querySelector(".mun");
const world = document.querySelector(".world");
const back = world.querySelector(".back");
const grid = world.querySelector(".grid");
const tiles = [...grid.children];
const home = grid.querySelector(".home");
const title = home.querySelector("a");
const team = [...home.querySelectorAll(".agent")];
const ask = grid.querySelector(".ask");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const small = matchMedia("(max-width: 900px), (max-height: 500px)");
const pop = "cubic-bezier(.25, 1, .3, 1)";

let scale = 1;
let moves = [];
let eyes = [];
let time = 0;
let total = 0;
let way = 0;
let last = 0;
let loop = 0;
let frame = 0;
let timer = 0;
let exit = 0;
let mouse;
let ready = true;

const face = card.cloneNode(true);
face.classList.add("face");
face.inert = true;
face.querySelectorAll(".agent").forEach(agent => agent.remove());
back.after(face);

const words = grid.querySelector(".think p");
words.innerHTML = words.textContent.split(" ").map((word, i) => `<span style="--i: ${i}">${word}</span>`).join(" ");

function middle(el) {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2, left: box.left, width: box.width };
}

function spot(el) {
  let left = 0;
  let top = 0;
  for (let part = el; part != world; part = part.offsetParent) {
    left += part.offsetLeft;
    top += part.offsetTop;
  }
  return {
    x: (left + el.offsetWidth / 2) * scale,
    y: (top + el.offsetHeight / 2) * scale - world.scrollTop,
    left: left * scale,
    width: el.offsetWidth * scale
  };
}

function fit() {
  scale = small.matches ? 1 : Math.min(innerWidth / 1440, innerHeight / 900);
  grid.style.setProperty("--scale", scale);
}

function move(el, frames, duration, delay = 0) {
  const item = el.animate(frames, { duration, delay, easing: pop, fill: "backwards" });
  item.pause();
  moves.push(item);
  total = Math.max(total, duration + delay);
}

function build() {
  total = 0;
  if (calm.matches) return move(world, { opacity: [0, 1] }, 150);

  const from = card.getBoundingClientRect();
  Object.assign(face.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px" });
  move(face, { opacity: [1, 0] }, 160);
  move(back, {
    clipPath: [`inset(${from.top}px ${innerWidth - from.right}px ${innerHeight - from.bottom}px ${from.left}px round 8px)`, "inset(0 round 0)"]
  }, 420);

  const size = small.matches ? from.height / innerHeight : .2;
  for (const tile of tiles) {
    const at = spot(tile);
    if (tile == home || Math.abs(at.y - innerHeight / 2) > innerHeight) continue;
    const x = from.left + at.x / innerWidth * from.width - at.x;
    const y = from.top + at.y / innerHeight * from.height - at.y;
    const half = tile.offsetHeight * scale / 2;
    const clipPath = `inset(${(half - at.y) / scale}px 0 ${(at.y + half - innerHeight) / scale}px)`;
    move(tile, [
      { transform: `translate(${x / scale}px, ${y / scale}px) scale(${size})`, clipPath, opacity: 0 },
      { opacity: 1, offset: .25 },
      { transform: "none", clipPath, opacity: 1 }
    ], 420);
  }

  team.forEach((agent, i) => {
    const at = spot(agent);
    const to = middle(document.querySelector("main ." + agent.classList[1]));
    const x = (to.x - at.x) / scale;
    const y = (to.y - at.y) / scale;
    move(agent, [
      { transform: `translate(${x}px, ${y}px) scale(${to.width / at.width})` },
      { transform: `translate(${x / 2}px, ${y / 2 - 70}px) scale(1.4)` },
      { transform: "none" }
    ], 420, i * 20);
  });

  const name = middle(card.querySelector("b"));
  const at = spot(title);
  move(title, {
    transform: [`translate(${(name.left - at.left) / scale}px, ${(name.y - at.y) / scale}px) scale(${1 / 3 / scale})`, "none"]
  }, 420);
  move(home.querySelector("p"), { opacity: [0, 1] }, 250, 180);
  move(world.querySelector(".close"), { opacity: [0, 1] }, 250, 180);
}

function settle() {
  const spots = team.map(agent => {
    const now = middle(agent);
    const at = spot(agent);
    return { translate: `${(now.x - at.x) / scale}px ${(now.y - at.y) / scale}px`, rotate: getComputedStyle(agent).rotate };
  });
  world.classList.add("moving");
  team.forEach((agent, i) => agent.animate([spots[i], { translate: "0 0", rotate: "0deg" }], 180));
}

function show() {
  clearTimeout(timer);
  if (!world.open) {
    document.body.style.paddingRight = innerWidth - document.documentElement.clientWidth + "px";
    world.classList.add("moving");
    world.showModal();
    world.focus();
    world.scrollTop = 0;
    fit();
    build();
    time = 0;
  }
  go(1);
}

function hide() {
  if (!world.open) return;
  for (const eye of eyes) eye.el.removeAttribute("style");
  eyes = [];
  if (!moves.length) {
    settle();
    build();
    time = total;
  }
  go(-1);
}

function go(next) {
  way = next;
  if (!moves.length || loop) return;
  last = 0;
  draw();
  loop = requestAnimationFrame(step);
}

function draw() {
  for (const item of moves) item.currentTime = time;
}

function step(now) {
  const passed = Math.min(now - (last || now), 40);
  last = now;
  time = Math.min(total, Math.max(0, time + passed * (way > 0 ? 1 : -1.6)));
  draw();
  loop = 0;
  if (way < 0 && time == 0) shut();
  else if (way > 0 && time == total) land();
  else loop = requestAnimationFrame(step);
}

function clear() {
  cancelAnimationFrame(loop);
  loop = 0;
  moves.forEach(item => item.cancel());
  moves = [];
  world.classList.remove("moving");
}

function land() {
  clear();
  if (calm.matches) return;
  eyes = [...grid.querySelectorAll(".agent:not(.asleep)")].map(el => ({ el, ...middle(el) }));
}

function shut() {
  clearTimeout(exit);
  clear();
  ask.classList.remove("yes", "no");
  document.body.style.paddingRight = "";
  world.close();
  ready = !mouse || !card.contains(document.elementFromPoint(mouse.x, mouse.y));
}

function look() {
  for (const eye of eyes) {
    const far = Math.hypot(mouse.x - eye.x, mouse.y - eye.y) + 80;
    eye.el.style.setProperty("--x", (mouse.x - eye.x) / far * .14 + "em");
    eye.el.style.setProperty("--y", (mouse.y - eye.y) / far * .1 + "em");
  }
}

card.onpointerenter = e => {
  if (e.pointerType == "mouse" && !e.buttons && ready) timer = setTimeout(show, 180);
};

card.onpointerleave = () => {
  clearTimeout(timer);
  ready = true;
};

card.onclick = e => {
  if (e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  show();
};

document.onpointermove = e => {
  if (e.pointerType != "mouse") return;
  mouse = { x: e.clientX, y: e.clientY };
  if (!world.open && !card.contains(e.target)) ready = true;
  cancelAnimationFrame(frame);
  if (eyes.length) frame = requestAnimationFrame(look);
};

document.documentElement.onpointerleave = e => {
  if (e.pointerType != "mouse") return;
  mouse = null;
  cancelAnimationFrame(frame);
  clearTimeout(exit);
  exit = setTimeout(hide, 250);
};

document.documentElement.onpointerenter = () => clearTimeout(exit);

grid.onclick = e => {
  if (!moves.length && !e.target.closest("button, a, .home")) location.href = card.href;
};

ask.onclick = e => {
  if (!e.target.value) return;
  ask.classList.remove("yes", "no");
  ask.offsetWidth;
  ask.classList.add(e.target.value);
};

ask.onanimationend = () => ask.classList.remove("yes", "no");

world.querySelector(".close").onclick = hide;

onkeydown = e => {
  if (e.key != "Escape" || !world.open) return;
  e.preventDefault();
  hide();
};

world.onclose = () => {
  if (!world.open) shut();
};

onresize = fit;

onpagehide = shut;

const seen = new IntersectionObserver(list => {
  for (const item of list) item.target.classList.toggle("off", !item.isIntersecting);
}, { root: world });
tiles.forEach(tile => seen.observe(tile));
