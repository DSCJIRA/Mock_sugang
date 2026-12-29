initializeData();
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const all = getAllCourses();
// 단과대별 학과. 공공정책대학(6112)은 원본 HTML 기준, 나머지는 추정이니 확인해서 고치세요.
const DEPTS = {
  6112: ['경제통계학부 경제정책학전공','공공사회·통일외교학부 공공사회학전공','공공사회·통일외교학부 통일외교안보전공','빅데이터사이언스학부','정부행정학부'],
  4460: ['응용수리과학부 데이터계산과학전공','인공지능사이버보안학과','컴퓨터소프트웨어학과','전자및정보공학과','전자·기계융합공학과','생명정보공학과','식품생명공학과','신소재화학과','환경시스템공학과','반도체물리학부','지능형반도체공학과','디지털헬스케어공학과','미래모빌리티학과'],
  6111: ['글로벌학부 한국학전공','글로벌학부 중국학전공','글로벌학부 영미학전공','글로벌학부 독일학전공','융합경영학부 글로벌경영전공','융합경영학부 디지털경영전공','표준·지식학과'],
  6113: ['국제스포츠학부','국제스포츠학부 스포츠과학전공','국제스포츠학부 스포츠비즈니스전공','문화유산융합학부','문화창의학부 문화콘텐츠전공','문화창의학부 미디어문예창작전공'],
  6759: ['스마트도시학부'],
  5314: ['약학과','첨단융합신약학과'],
  7544: []
};
// 수집한 데이터에 단과대 정보가 있으면 추정값 대신 사용
for (const col in DEPTS) {
  const real = [...new Set(getAllCourses().filter(c => c.college === col).map(c => c.department))];
  if (real.length) DEPTS[col] = real.sort();
}
const divText = () => $('pCourDiv').selectedOptions[0].text;
function syncSelects() {
  const major = $('pCourDiv').value === '00';
  $('pCol').parentElement.hidden = $('pDept').parentElement.hidden = !major;
  $('pGroupCd').hidden = $('pCourDiv').value !== '01';
  $('pGroupCd').parentElement.hidden = $('pGroupCd').hidden;
}
function fillDepts() {
  $('pDept').innerHTML = DEPTS[$('pCol').value].map(d => `<option>${esc(d)}</option>`).join('');
}
$('pCourDiv').addEventListener('change', syncSelects);
$('pCol').addEventListener('change', fillDepts);

function table(list, buttons) {
  const extra = ['성적<br>평가방법','인원<br>제한','교환<br>학생','무감독<br>시험','유연<br>학기'];
  const head = ['캠퍼스','신청','학수번호','분반','개설학과','이수구분','교과목명','담당교수','학점<br>(시간)','강의시간/강의실', ...extra];
  const rows = list.map(c => `<tr><td>${esc(c.campus)}</td><td class="act">${buttons.map(([act, text]) =>
      `<button type="button" class="act-${act}" data-act="${act}" data-id="${esc(c.id)}">${text}</button>`).join('')}</td>
    <td>${esc(c.code)}</td><td>${esc(c.class)}</td><td>${esc(c.department)}</td><td>${esc(c.courseDiv)}</td>
    <td>${esc(c.name)}</td><td>${esc(c.professor)}</td><td>${c.credits}(${c.hours})</td>
    <td>${esc(c.time).split(', ').join('<br>')}</td>${'<td></td>'.repeat(extra.length)}</tr>`).join('');
  return `<table class="grid list"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows || `<tr><td colspan="${head.length}">표시할 과목이 없습니다.</td></tr>`}</tbody></table>`;
}

function search() {
  const v = id => $(id).value.trim().toLowerCase();
  const has = (text, q) => String(text ?? '').toLowerCase().includes(q);
  const byKeyword = v('code') || v('name');  // 원본처럼 이수구분 조건 무시
  const timeOn = v('day') || v('from') || v('to');
  const list = getAllCourses().filter(c =>
    (byKeyword || (c.courseDiv.includes(divText()) &&
      ($('pCourDiv').value !== '00' || c.department === $('pDept').value) &&
      // 교양 영역은 데이터에 group 값이 있을 때만 거른다
      ($('pCourDiv').value !== '01' || !$('pGroupCd').value || !c.group || c.group === $('pGroupCd').value))) &&
    (!v('credit') || c.credits === Number(v('credit'))) &&
    has(c.professor, v('prof')) && has(c.code, v('code')) && has(c.class, v('cls')) && has(c.name, v('name')) &&
    (!timeOn || c.timeSlots.some(s => (!v('day') || s.day === Number(v('day'))) &&
      s.periods.some(p => (!v('from') || p >= Number(v('from'))) && (!v('to') || p <= Number(v('to')))))) &&
    (!$('eng').checked || /영강|영어강의|외국어강의/.test(c.name)) &&
    has([c.name, c.professor, c.code, c.department, c.time].join(' '), v('kw')));
  $('count').textContent = list.length;
  $('result').innerHTML = table(list.slice(0, 300), [['enroll','신청'], ['add','관심']]) +
    (list.length > 300 ? '<p>300건까지만 표시합니다. 조건을 좁혀 주세요.</p>' : '');
}

function refresh() {
  const mine = getEnrolled();
  $('sum').textContent = `${mine.length}과목 / ${mine.reduce((a, c) => a + c.credits, 0)}학점`;
  $('mine').innerHTML = table(mine, [['drop','취소']]);
  $('wish').innerHTML = table(getCart(), [['enroll','신청'], ['remove','취소']]);
  drawTime(mine);
}

function drawTime(mine) {
  const colors = ['#f8c8c8','#c9def5','#cfecc9','#fbe3a6','#dcd0f2','#fbd3b5','#c4ece8','#f3cbe3'];
  const slots = mine.flatMap(c => c.timeSlots);
  const last = Math.max(9, ...slots.flatMap(s => s.periods));
  const days = [...'월화수목금'].concat(slots.some(s => s.day === 6) ? ['토'] : []);
  const at = (d, p) => mine.findIndex(c => c.timeSlots.some(s => s.day === d && s.periods.includes(p)));
  let html = '<table class="tt"><tr><th>교시</th>' + days.map(d => `<th>${d}</th>`).join('') + '</tr>';
  for (let p = 1; p <= last; p++) {
    html += `<tr><th>${p}</th>` + days.map((_, i) => {
      const n = at(i + 1, p);
      if (n < 0) return '<td></td>';
      if (at(i + 1, p - 1) === n) return '';  // 위 칸이 이미 차지함
      let span = 1;
      while (at(i + 1, p + span) === n) span++;
      return `<td rowspan="${span}" style="background:${colors[n % colors.length]};text-align:center;vertical-align:middle" title="${esc(mine[n].name)}">${esc(mine[n].name)}</td>`;
    }).join('') + '</tr>';
  }
  $('time').innerHTML = html + '</table>';
}

const actions = {enroll: enrollCourse, add: addToCart, drop: dropCourse, remove: removeFromCart};
// time-setup.html에서 저장한 시간과 비교
function run(act, id) {
  const saved = localStorage.getItem('registrationDateTime');
  const diff = saved ? Date.now() - new Date(saved).getTime() : null;  // 누른 순간 기준
  if (act === 'enroll' && diff !== null && diff < 0)
    return `아직 수강신청 시간이 아닙니다.\n\n(설정된 시간까지: ${-diff} ms)`;
  const result = actions[act](id);
  if (act === 'enroll' && result.success && diff !== null)
    return `${result.message}\n\n(신청 시각과 설정된 시간 차이: ${diff} ms)`;
  return result.message;
}

document.addEventListener('click', e => {
  const nav = e.target.closest('[data-v]'), btn = e.target.closest('[data-act]');
  if (nav) {
    document.querySelectorAll('[data-v]').forEach(n => n.classList.toggle('active', n === nav));
    $('cart').hidden = nav.dataset.v !== 'cart';
    $('search').hidden = !$('cart').hidden;
    if (nav.dataset.v === 'enroll') $('enroll').scrollIntoView();
  }
  if (btn) { alert(run(btn.dataset.act, btn.dataset.id)); refresh(); }
});
$('f').addEventListener('submit', e => { e.preventDefault(); search(); });
$('f').addEventListener('reset', () => setTimeout(() => { fillDepts(); syncSelects(); search(); }));
$('kw').addEventListener('input', search);
$('eng').addEventListener('change', search);
fillDepts(); syncSelects(); search(); refresh();
