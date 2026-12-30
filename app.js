'use strict';

const total = 99;
const numbers = Array.from({ length: total }, (_, index) => index + 1);
const format = number => String(number).padStart(2, '0');
const grid = document.querySelector('#number-grid');
const lookup = document.querySelector('#lookup');
const input = document.querySelector('#number-input');
const error = document.querySelector('#lookup-error');
const preview = document.querySelector('#preview');
const reading = document.querySelector('#reading');
const mobileDialog = document.querySelector('#mobile-reading');
const mobileLayout = matchMedia('(max-width: 760px)');
const readingTitle = document.querySelector('#reading-title');
const songList = document.querySelector('#song-list');
const songCount = document.querySelector('#song-count');
const selectedBall = document.querySelector('#selected-ball');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const previousLabel = document.querySelector('#previous-label');
const nextLabel = document.querySelector('#next-label');
const status = document.querySelector('#selection-status');
const spinWheel = document.querySelector('#spin-wheel');
const resetWheel = document.querySelector('#reset-wheel');
const wheelFace = document.querySelector('#wheel-face');
const wheelAction = document.querySelector('#wheel-action');
const wheelResult = document.querySelector('#wheel-result');
const wheelCount = document.querySelector('#wheel-count');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const degreesPerNumber = 360 / total;
const normalizeAngle = degrees => ((degrees % 360) + 360) % 360;
const drawHistory = [];

let selected = 1;
let opener;
let wheelAngle = 0;
let spinning = false;
const buttons = [];

for (const number of numbers) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'number';
  button.textContent = format(number);
  button.setAttribute('aria-label', `Số ${number}`);
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => selectNumber(number, button));
  buttons[number] = button;
  grid.append(button);
}

function createSong(song, number) {
  const article = document.createElement('article');
  article.className = 'song';
  const title = document.createElement('h3');
  title.textContent = song.title;
  const lyrics = document.createElement('div');
  lyrics.className = 'lyrics';
  for (const line of song.lines) {
    const paragraph = document.createElement('p');
    for (const [index, part] of line.replace(/\(số\)/gi, `số ${number}`).split('**').entries()) {
      if (index % 2) {
        const cue = document.createElement('strong');
        cue.textContent = part;
        paragraph.append(cue);
      } else {
        paragraph.append(part);
      }
    }
    lyrics.append(paragraph);
  }
  article.append(title, lyrics);
  if (song.fragment) {
    const note = document.createElement('p');
    note.className = 'source-note';
    note.textContent = 'Đoạn này bị cắt trong PDF.';
    article.append(note);
  }
  return article;
}

function createExtraGroup(key, label, number) {
  const songs = window.lotoSongs?.[key] ?? [];
  const details = document.createElement('details');
  details.className = 'extra-group';
  const summary = document.createElement('summary');
  summary.textContent = `${label} (${songs.length})`;
  details.append(summary, ...songs.map(song => createSong(song, number)));
  return details;
}

function renderSongs(number) {
  const lastDigit = number % 10;
  const key = number === 10 ? 'ten' : lastDigit || 'round';
  const songs = window.lotoSongs?.[key] ?? [];
  songList.replaceChildren(...songs.map(song => createSong(song, number)));
  if (key === 'round') songList.append(createExtraGroup('ten', 'Mười – mươi', number));
  if (songs.length) songList.append(createExtraGroup('free', 'Bài hô tự do', number));
  if (!songs.length) songList.textContent = 'Chưa có lời hô cho số này.';
  songList.scrollTop = 0;

  let groupLabel = '';
  if (key === 'ten') groupLabel = ' · Nhóm mười – mươi';
  if (key === 'round') groupLabel = ' · Nhóm số tròn chục';
  if (number > 10 && lastDigit) groupLabel = ` · Nhóm số đuôi ${lastDigit}`;
  songCount.textContent = `${songs.length} bài hô${groupLabel}`;
}

function selectNumber(number, trigger) {
  buttons[selected].setAttribute('aria-pressed', 'false');
  selected = number;
  buttons[selected].setAttribute('aria-pressed', 'true');
  readingTitle.textContent = `Bài hô số ${format(number)}`;
  selectedBall.textContent = format(number);
  previous.disabled = number === 1;
  next.disabled = number === total;
  previousLabel.textContent = number > 1 ? `Số ${format(number - 1)}` : 'Số trước';
  nextLabel.textContent = number < total ? `Số ${format(number + 1)}` : 'Số tiếp';
  if (document.activeElement === previous && previous.disabled) next.focus();
  if (document.activeElement === next && next.disabled) previous.focus();
  renderSongs(number);

  if (mobileLayout.matches && trigger && !mobileDialog.open) {
    opener = trigger;
    mobileDialog.showModal();
    readingTitle.focus();
  } else if (trigger || !mobileLayout.matches || mobileDialog.open) {
    status.textContent = `${readingTitle.textContent}. ${songCount.textContent}.`;
  }
}

function paintWheel() {
  const context = wheelFace.getContext('2d');
  if (!context) return;

  const size = wheelFace.width;
  const radius = size / 2;
  const segment = 2 * Math.PI / total;
  const latest = drawHistory.at(-1);
  const colors = ['#783f69', '#a84e65', '#573161', '#835280', '#623a55'];

  context.clearRect(0, 0, size, size);
  context.save();
  context.translate(radius, radius);
  for (const number of numbers) {
    const angle = -Math.PI / 2 + (number - 1) * segment;
    const isDrawn = drawHistory.includes(number);
    const isLatest = number === latest;

    context.beginPath();
    context.moveTo(0, 0);
    context.arc(0, 0, radius, angle - segment / 2, angle + segment / 2);
    context.closePath();
    context.fillStyle = isLatest ? '#ffae97' : isDrawn ? '#3c2c44' : colors[(number - 1) % colors.length];
    context.fill();
    context.strokeStyle = '#e9c6dc66';
    context.lineWidth = 1;
    context.stroke();

    context.save();
    context.rotate(angle);
    context.fillStyle = isLatest ? '#291537' : isDrawn ? '#d5bdcd' : '#fff5e9';
    context.font = '600 23px system-ui, sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(format(number), radius * .88, 0);
    context.restore();
  }
  context.restore();
}

function updateWheelControls() {
  const latest = drawHistory.at(-1);
  const finished = drawHistory.length === total;
  let action = latest ? 'Quay tiếp' : 'Quay số';
  if (spinning) action = 'Đang quay';
  if (finished) action = 'Hết số';

  wheelAction.textContent = action;
  wheelResult.hidden = spinning || !latest;
  wheelResult.textContent = latest ? format(latest) : '';
  wheelCount.textContent = `Đã quay ${drawHistory.length}/${total}`;
  spinWheel.setAttribute('aria-label', action);
  spinWheel.setAttribute('aria-disabled', String(spinning || finished));
  resetWheel.disabled = spinning || !latest;
}

async function spin() {
  if (spinning || drawHistory.length === total) return;

  const available = numbers.filter(number => !drawHistory.includes(number));
  const winner = available[Math.floor(Math.random() * available.length)];
  // Each segment is centered on its number, with 01 directly under the pointer at 0°.
  const targetAngle = normalizeAngle(-(winner - 1) * degreesPerNumber);
  const finalAngle = wheelAngle + 4 * 360 + normalizeAngle(targetAngle - wheelAngle);
  spinning = true;
  updateWheelControls();
  status.textContent = 'Đang quay số.';

  let rotation;
  if (!reduceMotion.matches && typeof wheelFace.animate === 'function') {
    rotation = wheelFace.animate(
      [{ transform: `rotate(${wheelAngle}deg)` }, { transform: `rotate(${finalAngle}deg)` }],
      { duration: 3200, easing: 'cubic-bezier(.15, .76, .22, 1)', fill: 'forwards' },
    );
    await rotation.finished.catch(() => {});
  }

  wheelAngle = targetAngle;
  wheelFace.style.transform = `rotate(${wheelAngle}deg)`;
  rotation?.cancel();
  drawHistory.push(winner);
  buttons[winner].classList.add('is-drawn');
  buttons[winner].setAttribute('aria-description', 'Đã quay');
  spinning = false;
  paintWheel();
  updateWheelControls();
  selectNumber(winner, spinWheel);
}

spinWheel.addEventListener('click', spin);
resetWheel.addEventListener('click', () => {
  for (const number of drawHistory) {
    buttons[number].classList.remove('is-drawn');
    buttons[number].removeAttribute('aria-description');
  }
  drawHistory.length = 0;
  wheelAngle = 0;
  wheelFace.style.transform = '';
  paintWheel();
  updateWheelControls();
  spinWheel.focus();
  status.textContent = 'Đã bắt đầu ván mới.';
});

function syncLayout() {
  if (mobileLayout.matches) {
    mobileDialog.append(reading);
  } else {
    if (mobileDialog.open) mobileDialog.close();
    preview.append(reading);
  }
}

mobileLayout.addEventListener('change', syncLayout);
document.querySelector('#close-reading').addEventListener('click', () => mobileDialog.close());
mobileDialog.addEventListener('close', () => {
  opener?.focus({ preventScroll: true });
  opener = undefined;
});
mobileDialog.addEventListener('click', event => {
  if (event.target === mobileDialog) mobileDialog.close();
});
previous.addEventListener('click', () => selectNumber(selected - 1));
next.addEventListener('click', () => selectNumber(selected + 1));

input.addEventListener('input', () => {
  error.hidden = true;
  input.removeAttribute('aria-invalid');
});

lookup.addEventListener('submit', event => {
  event.preventDefault();
  const value = input.value.trim();
  const number = Number(value);
  if (!/^\d{1,2}$/.test(value) || number < 1 || number > total) {
    error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.focus();
    return;
  }
  input.value = '';
  selectNumber(number, lookup.querySelector('button'));
});

syncLayout();
selectNumber(selected);
paintWheel();
updateWheelControls();
