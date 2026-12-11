const reel = document.querySelector('.reel');
const previous = document.querySelector('#plate-prev');
const next = document.querySelector('#plate-next');
const position = document.querySelector('#plate-position');
function stepWidth() {return reel.children[1].offsetLeft - reel.children[0].offsetLeft;}
function updateControls() {
  const first = Math.round(reel.scrollLeft / stepWidth()) + 1;
  const count = Math.max(1, Math.round(reel.clientWidth / stepWidth()));
  position.textContent = (count === 1 ? first : first + '–' + Math.min(5,first + count - 1)) + ' / 5';
  previous.disabled = reel.scrollLeft < 2;
  next.disabled = reel.scrollLeft >= reel.scrollWidth - reel.clientWidth - 2;
}
function turn(direction) {
  reel.scrollBy({left:direction * stepWidth(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
previous.onclick = () => turn(-1);
next.onclick = () => turn(1);
reel.addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();turn(e.key === 'ArrowLeft' ? -1 : 1);
});
let origin;
reel.addEventListener('pointerdown', e => {
  if(e.pointerType !== 'mouse' || e.button !== 0) return;
  origin = {x:e.clientX,left:reel.scrollLeft};
  reel.setPointerCapture(e.pointerId);
  reel.classList.add('dragging');
});
reel.addEventListener('pointermove', e => {
  if(origin) reel.scrollLeft = origin.left + origin.x - e.clientX;
});
reel.addEventListener('lostpointercapture', () => {
  origin = null;reel.classList.remove('dragging');
});
reel.addEventListener('scroll',updateControls,{passive:true});
new ResizeObserver(updateControls).observe(reel);
updateControls();

const randomBetween = (low, high) => low + Math.random() * (high - low);
const still = matchMedia('(prefers-reduced-motion: reduce)');
for (const frame of document.querySelectorAll('.frame-loop')) {
  const turn = frame.classList.contains('loop-turn');
  const snow = document.createElement('canvas');
  snow.width = 220;
  snow.height = 220;
  snow.setAttribute('aria-hidden','true');
  frame.append(snow);
  const ctx = snow.getContext('2d');
  let visible = false, active = false, cutTimer, noiseTimer;
  function scheduleCut() {
    const delay = turn ? randomBetween(700, 950) : randomBetween(770, 1020);
    cutTimer = setTimeout(() => {
      frame.classList.add('alternate');
      cutTimer = setTimeout(() => {
        frame.classList.remove('alternate');
        scheduleCut();
      }, turn ? randomBetween(200, 290) : randomBetween(150, 220));
    }, delay);
  }
  function scatter() {
    const y = Math.floor(Math.random() * 210);
    const band = ctx.createImageData(220, Math.ceil(randomBetween(2, 10)));
    for (let i = 0; i < band.data.length; i += 4) {
      const gray = Math.random() * 255;
      band.data.fill(gray, i, i + 3);
      band.data[i + 3] = Math.random() * 255;
    }
    ctx.putImageData(band, 0, y);
    noiseTimer = setTimeout(() => {
      ctx.clearRect(0, 0, 220, 220);
      noiseTimer = setTimeout(scatter, randomBetween(850, 4200));
    }, randomBetween(65, 140));
  }
  function syncPlayback() {
    const play = visible && !document.hidden && !still.matches;
    if (play === active) return;
    active = play;
    clearTimeout(cutTimer);
    clearTimeout(noiseTimer);
    frame.classList.remove('alternate');
    ctx.clearRect(0, 0, 220, 220);
    if (play) {
      scheduleCut();
      noiseTimer = setTimeout(scatter, randomBetween(500, 2200));
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .25;
    syncPlayback();
  }, {threshold:[0,.25]}).observe(frame);
  still.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
}
