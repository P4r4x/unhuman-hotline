const audio = document.querySelector('audio');
const toggle = document.querySelector('#music');
const label = document.querySelector('#sound-label');
let context, musicGain, noiseGain;
let playing = false;
let busy = false;
let captured = false;

function prepareAudio() {
  context = new AudioContext();
  musicGain = context.createGain();
  noiseGain = context.createGain();
  musicGain.gain.value = noiseGain.gain.value = 0;
  context.createMediaElementSource(audio).connect(musicGain);
  const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = context.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  noise.connect(noiseGain);
  musicGain.connect(context.destination);
  noiseGain.connect(context.destination);
  noise.start();
}

const sections = [...document.querySelectorAll('main > section')];
const layers = sections.map(section => ({
  section, parts: [...section.querySelectorAll(':scope > div, :scope > small, :scope > figure')]
}));
const clamp = value => Math.min(1, Math.max(0, value));
const guide = document.querySelector('#guide');
const app = document.querySelector('.appblock');
const revealNote = document.querySelector('.intake-end');
const subject = document.querySelector('#subject');
let subjectChanged = false;
try { subjectChanged = sessionStorage.getItem('terminal-eyes-revealed') === 'yes'; } catch {}
function revealSubject() {
  document.querySelector('#line-status').textContent = '接线员已经在等您了。您拨通后，请稍候片刻。我们想先听一听，您平时是怎样说第一声“喂”的。';
  subject.src = 'subject-eyes.webp';
  subject.parentElement.classList.add('revealed');
  subject.alt = '同一个人影睁着灰白的大眼睛，浑浊的瞳仁正对镜头';
}
if (subjectChanged) revealSubject();
function mix() {
  const start = guide.offsetTop - innerHeight - 48;
  if (!subjectChanged && revealNote.getBoundingClientRect().bottom <= innerHeight) {
    subjectChanged = true;
    revealSubject();
    try { sessionStorage.setItem('terminal-eyes-revealed', 'yes'); } catch {}
  }
  const end = app.offsetTop - innerHeight * .35;
  const depth = clamp((scrollY - start) / Math.max(1, end - start));
  const tail = clamp((scrollY - start) / Math.max(1, document.documentElement.scrollHeight - innerHeight - start));
  const tone = Math.round(247 * (1 - tail));
  const root = document.documentElement.style;
  root.setProperty('--paper', 'rgb(' + Math.max(0,tone-3) + ' ' + tone + ' ' + Math.max(0,tone-8) + ')');
  root.setProperty('--depth', depth);
  root.setProperty('--tail', tail);
  document.body.classList.toggle('late', depth > .55);
  document.body.classList.toggle('unstable', depth > .045);
  for (const {section, parts} of layers) {
    const rect = section.getBoundingClientRect();
    const entering = clamp((innerHeight - rect.top) / (innerHeight * .42));
    const leaving = clamp(rect.bottom / (innerHeight * .36));
    const visible = Math.min(entering, leaving);
    parts.forEach((part, index) => {
      const amount = clamp(visible * (1.16 + index * .08) - index * .08);
      part.style.setProperty('--fade', .35 + .65 * amount);
      part.style.setProperty('--lift', ((1 - amount) * (rect.top > 0 ? 26 : -18)) + 'px');
    });
  }
  captured = playing && depth >= .92;
  if (context) {
    musicGain.gain.setTargetAtTime(playing ? .62 * (1 - depth) : 0, context.currentTime, .15);
    noiseGain.gain.setTargetAtTime(playing ? .105 * depth ** 1.15 : 0, context.currentTime, .15);
  }
  toggle.classList.toggle('spinning', playing);
  toggle.classList.toggle('captured', captured);
  toggle.setAttribute('aria-pressed', String(playing));
  label.textContent = captured ? '线路占用' : playing ? '暂停音乐' : '等候音乐';
  toggle.setAttribute('aria-label', captured ? '线路占用，暂停不可用' : playing ? '暂停等候音乐' : '播放等候音乐');
}
toggle.addEventListener('click', async () => {
  if (busy || captured) return;
  busy = true;
  try {
    if (playing) {
      audio.pause();
      playing = false;
    } else {
      if (!context) prepareAudio();
      await context.resume();
      await audio.play();
      playing = true;
    }
    mix();
  } catch {
    label.textContent = '重试播放';
  } finally {
    busy = false;
  }
});
let pending = false;
addEventListener('scroll', () => {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; mix(); });
}, {passive:true});
addEventListener('resize', mix);
new ResizeObserver(mix).observe(document.querySelector('main'));
mix();

const portrait = subject.parentElement;
const fineMotion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
function restEyes() {
  portrait.style.removeProperty('--look-x');
  portrait.style.removeProperty('--look-y');
}
document.addEventListener('pointermove', event => {
  if (!subjectChanged || !fineMotion.matches || event.pointerType !== 'mouse') return;
  const rect = portrait.getBoundingClientRect();
  const dx = event.clientX - (rect.left + rect.width * .48);
  const dy = event.clientY - (rect.top + rect.height * .16);
  const margin = 72;
  if (event.clientX < rect.left - margin || event.clientX > rect.right + margin ||
      event.clientY < rect.top - margin || event.clientY > rect.bottom + margin) {
    restEyes();
    return;
  }
  const distance = Math.max(100, Math.hypot(dx, dy));
  portrait.style.setProperty('--look-x', (dx / distance * .95) + 'px');
  portrait.style.setProperty('--look-y', (dy / distance * .6) + 'px');
}, {passive: true});
document.documentElement.addEventListener('pointerleave', restEyes);
window.addEventListener('blur', restEyes);
window.addEventListener('scroll', restEyes, {passive:true});
const demoTabs = [...document.querySelectorAll('.phone-nav button')];
const demoScreens = [...document.querySelectorAll('.phone-screen section')];
function openDemoStep(step) {
  demoScreens.forEach((panel, i) => {
    panel.hidden = i !== step;
    demoTabs[i].setAttribute('aria-current', i === step ? 'step' : 'false');
  });
}
demoTabs.forEach((tab, i) => tab.onclick = () => openDemoStep(i));
document.querySelectorAll('.phone-next').forEach((button, i) => {
  button.onclick = () => {
    const step = (i + 1) % demoTabs.length;
    openDemoStep(step);
    demoTabs[step].focus({preventScroll:true});
  };
});
openDemoStep(0);
const receipt = document.querySelector('#receipt-terminal');
const browserAgent = navigator.userAgent;
let terminal = /iPhone|iPad|Android|Windows|Macintosh|Linux/.exec(browserAgent)?.[0] || '浏览器';
if (terminal === 'Macintosh' && navigator.maxTouchPoints > 1) terminal = 'iPad';
const receiptTime = new Intl.DateTimeFormat('zh-CN', {hour:'2-digit',minute:'2-digit',hour12:false});
function stampReceipt() {
  const time = receiptTime.format(new Date());
  const deviceLine = terminal === '浏览器' ? '您正在读这份回执。' : '您用的是 ' + terminal + ' 设备。';
  receipt.textContent = '补充登记　' + time + '（您的本地时间）\n' + deviceLine + ' 刚才念到沈女士的时候，您还以为我们在找她。\n谢谢您打开这份回执。现在，要找到您，我们需要排查的范围已经小多了。';
}
stampReceipt();
new MutationObserver(() => { if (!receipt.closest('section').hidden) stampReceipt(); })
  .observe(receipt.closest('section'), {attributes:true,attributeFilter:['hidden']});
const reportDialog = document.querySelector('#report-dialog');
const reportForm = document.querySelector('#resident-report');
const slip = document.querySelector('#report-slip');
const callback = document.querySelector('#read-callback');
const record = document.querySelector('#report-record');
const another = document.querySelector('#new-report');
document.querySelector('#open-report').onclick = () => reportDialog.showModal();
document.querySelector('#close-report').onclick = () => reportDialog.close();
reportForm.onsubmit = event => {
  event.preventDefault();
  const words = reportForm.elements.words.value.trim();
  if (!words) { reportForm.elements.words.focus(); return; }
  document.querySelector('#echo').textContent = '“' + words + '”';
  document.querySelector('#report-location').textContent = '现场组已按您登记的地点（' + reportForm.elements.place.value + '）接单。刚才有人从那里回了电话，说您已经到家了。';
  reportForm.hidden = true;
  slip.hidden = false;
  callback.focus();
};
callback.onclick = () => {
  callback.hidden = true;
  record.hidden = false;
  another.hidden = false;
  another.focus();
};
another.onclick = () => {
  reportForm.reset();
  slip.hidden = record.hidden = another.hidden = true;
  reportForm.hidden = callback.hidden = false;
  reportForm.elements.place.focus();
};
