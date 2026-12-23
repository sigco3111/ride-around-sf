/** Pause, with the hour, the sound, the picture and the keys; and the page of thanks. */
import { json } from '../../core/net'; import type { Ctx } from '../../core/types'; import { afoot, el } from './hud'; import { keep, save, type Finds } from './finds';
const said = (h: number) => { const t = Math.round(h * 4) / 4 % 24, q = Math.floor(t), m = Math.round((t - q) * 60), c = `${q % 12 || 12}:${String(m).padStart(2, '0')}`; return `${q < 4 ? '밤' : q < 12 ? '오전' : q < 18 ? '오후' : q < 21 ? '저녁' : '밤'} ${c}`; };
export interface Deeds { resume(): void; map(): void; photo(): void; camera(): void; road(): void; again(): void; quality(q: string): void }
/** What to press, riding and walking. On a wide screen it stands beside the pause, else it is a page of its own. */
const KEYS: [string, [string, string][]][] = [
  ['킥보드에 탔을 때', [['W', '가속'], ['A D', '조향'], ['S Space', '브레이크 · 멈춘 뒤 후진'], ['Shift', '발차기, 오르막에서 가속'], ['E', '내리기'], ['C', '시점 전환'], ['R', '도로로 돌아가기'], ['B', '벨 울리기']]],
  ['걸을 때', [['W A S D', '걷기'], ['Shift', '달리기'], ['Space', '점프'], ['E', '가까운 킥보드 타기'], ['C', '시점 전환'], ['R', '보도로 돌아가기']]],
  ['공통', [['마우스', '클릭한 뒤 둘러보기'], ['M', '지도'], ['F', '사진 찍기'], ['P Esc', '일시 정지']]]];
const THUMBS: [string, [string, string][]][] = [
  ['킥보드에 탔을 때', [['왼손 엄지', '방향 조절'], ['오른손 엄지', '가속, 브레이크, 후진, 발차기'], ['내리기', '킥보드에서 내려 걷기']]],
  ['걸을 때', [['왼손 엄지', '걷기, 끝까지 밀면 달리기'], ['점프', '장애물 뛰어넘기'], ['타기', '가까운 킥보드 옆에서 켜짐']]],
  ['공통', [['손가락 하나', '나머지 화면을 밀어 둘러보기'], ['원형 지도', '전체 지도 열기']]]];
export class Pause {
  root = el('div', 'j-pause'); private main = el('div', 'j-panel'); private thanks = el('div', 'j-panel j-thanks'); private help = el('div', 'j-panel j-help'); private word = el('h2'); private on!: HTMLButtonElement; private road!: HTMLButtonElement; private how!: HTMLButtonElement; private count = el('p', 'j-count'); private hour!: HTMLInputElement; private hourSaid = el('output'); private cam!: HTMLButtonElement; private picture = () => {}; open = false; private filled = false;
  constructor(private ctx: Ctx, private finds: Finds, private deeds: Deeds) {
    this.root.setAttribute('role', 'dialog'); this.root.setAttribute('aria-label', '일시 정지'); const m = this.main; m.append(this.word, this.count); const row = (name: string, ...x: Element[]) => { const r = el('div', 'j-row'), l = el('label', '', name); r.append(l, ...x); m.append(r); return l; }, button = (t: string, f: () => void, cls = '') => { const b = el('button', cls, t); b.onclick = f; return b; };
    m.append(this.on = button('계속 타기', () => deeds.resume(), 'j-go')); const h = this.hour = el('input', 'j-hour'); Object.assign(h, { type: 'range', min: '0', max: '24', step: '0.25', id: 'j-hour' }); row('시간대', this.hourSaid, h).htmlFor = 'j-hour'; h.oninput = () => { const v = Number(h.value); this.hourSaid.textContent = said(v); ctx.emit('daytime', v % 24); };
    const s = el('input'); Object.assign(s, { type: 'range', min: '0', max: '1', step: '0.02', id: 'j-sound' }); s.value = String(keep.volume ?? .8); const sv = el('output'), say = () => { const v = Number(s.value); sv.textContent = v < .01 ? '꺼짐' : v < .35 ? '작게' : v < .85 ? '적당히' : '크게'; s.style.setProperty('--at', `${v * 100}%`); }; say(); row('소리', sv, s).htmlFor = 'j-sound'; s.oninput = () => { say(); keep.volume = Number(s.value); save(); ctx.emit('volume', keep.volume); };
    const q = el('div', 'j-seg'); q.setAttribute('role', 'group'); const now = el('output'), own = () => (ctx as any).governor.fixed ? ctx.quality : '', kinds = [['', '자동'], ['low', '낮음'], ['mid', '중간'], ['high', '높음']]; for (const [k, t] of kinds) q.append(button(t, () => { if (k === own()) return; deeds.quality(k); this.picture(); })); row('화질', now, q);
    this.picture = () => { const o = own(); kinds.forEach(([k], n) => q.children[n].setAttribute('aria-pressed', String(k === o))); now.textContent = o ? '직접 설정한 화질' : `현재 ${kinds.find(k => k[0] === ctx.quality)![1]}`; };
    const more = el('div', 'j-links'); this.cam = button('', () => { deeds.camera(); this.label(); }); more.append(button('지도', () => deeds.map()), button('사진 찍기', () => deeds.photo()), this.cam, this.road = button('', () => deeds.road()), this.how = button('', () => this.keys(true), 'j-only'), button('다시 날아들기', () => deeds.again()), button('출처 및 크레딧', () => this.credits(true))); m.append(more); this.root.append(m, this.thanks, this.help);
  }
  private label() { const foot = afoot(this.ctx), back = foot ? this.ctx.foot!.third : (this.ctx as any).eyes.third; this.cam.textContent = back ? '1인칭으로 전환' : '3인칭으로 전환'; this.word.textContent = foot ? '잠시 멈췄습니다.' : '잠시 정차했습니다.'; this.on.textContent = foot ? '계속 걷기' : '계속 타기'; this.road.textContent = foot ? '보도로 돌아가기' : '도로로 돌아가기'; this.how.textContent = this.thumbs ? '터치 조작법' : '키보드 조작법'; }
  private get thumbs() { return !!this.root.parentElement?.classList.contains('touch'); }
  private keys(page: boolean) {
    const thumbs = this.thumbs, h = this.help; h.innerHTML = ''; h.append(el('h2', '', thumbs ? '터치 조작법' : '키보드 조작법')); const box = el('div', 'j-list'); for (const [t, l] of thumbs ? THUMBS : KEYS) { const s = el('section', '', `<h3>${t}</h3>`); for (const [k, w] of l) s.append(el('p', '', `<span>${thumbs ? `<b>${k}</b>` : k.split(' ').map(q => `<kbd>${q}</kbd>`).join('')}</span> ${w}`)); box.append(s); } h.append(box);
    const b = el('button', 'j-go', '뒤로'); b.onclick = () => this.keys(false); h.append(b); this.root.classList.toggle('keys', page); if (page) b.focus({ preventScroll: true });
  }
  show() { this.open = true; this.picture(); const h = (this.ctx as any).hour ?? 16.5; this.hour.value = String(h); this.hourSaid.textContent = said(h); const n = this.finds.count, all = this.finds.all.length; this.count.textContent = n ? `이야기 ${all}개 중 ${n}개를 찾았습니다.` : `도시 곳곳에 이야기 ${all}개가 숨어 있습니다.`; this.label(); this.credits(false); this.keys(false); this.root.classList.add('on'); (this.main.querySelector('.j-go') as HTMLElement).focus({ preventScroll: true }); }
  hide() { this.open = false; this.root.classList.remove('on'); (document.activeElement as HTMLElement)?.blur?.(); }
  /** True when it went back one page. */
  back() { const c = this.root.classList; if (c.contains('keys')) { this.keys(false); return true; } if (!c.contains('thanks')) return false; this.credits(false); return true; }
  private async credits(on: boolean) {
    this.root.classList.toggle('thanks', on); if (!on || this.filled) return; this.filled = true; const t = this.thanks; t.append(el('h2', '', '출처 및 크레딧'), el('p', 'j-count', '공개 데이터와 여러 제작자의 에셋으로 만든 도시입니다. 아래에 출처와 라이선스를 기록했습니다.')); const box = el('div', 'j-list'); t.append(box); const b = el('button', 'j-go', '뒤로'); b.onclick = () => this.credits(false); t.append(b); b.focus({ preventScroll: true });
    try { const l = await json(new URL('credits.json', document.baseURI)) as any[], by = new Map<string, any[]>(); for (const c of l) by.get(c.for)?.push(c) ?? by.set(c.for, [c]); for (const [k, v] of by) { const s = el('section'), h = el('h3'); h.textContent = k; s.append(h); for (const c of v) { const p = el('p'), a = c.url && /^https?:/.test(c.url) ? el('a') : el('b'); a.textContent = c.name; if (a instanceof HTMLAnchorElement) { a.href = c.url; a.target = '_blank'; a.rel = 'noreferrer'; } const r = el('span'); r.textContent = `, 제작: ${c.by}. ${c.licence[0].toUpperCase() + c.licence.slice(1)}${c.changed ? '. ' + c.changed[0].toUpperCase() + c.changed.slice(1) : ''}.`; p.append(a, r); s.append(p); } box.append(s); } } catch { box.textContent = '출처 목록을 불러오지 못했습니다. credits.json에서 확인할 수 있습니다.'; }
  }
}
