/*
 * 연차유급휴가계산기 → 구글 캘린더 자동 맞추기 (스크립트 2판)
 *
 * 계산기에서 사용 내역 날짜를 저장하면 이 스크립트가 대표님 구글 캘린더에 일정을 넣고,
 * 계산기에서 날짜를 옮기거나 지우면 캘린더 일정도 옮기거나 지운다.
 * 이 스크립트가 넣은 일정(표시 alKey)만 건드리고, 다른 일정은 손대지 않는다.
 * 2판: 손으로 먼저 넣어 둔 같은 날·같은 사람 연차 일정은 새로 만들지 않고 이어받는다 (원래 제목·설명은 설명 끝에 남김).
 *
 * 처음 한 번 만드는 법 (PC에서 ds4eqm@gmail.com 으로 로그인)
 *  1. script.google.com → 새 프로젝트 → 원래 있던 글자 다 지우고 이 글 통째로 붙여넣기 → 저장
 *  2. 오른쪽 위 배포 → 새 배포 → 유형 선택(톱니바퀴) → 웹 앱
 *     다음 사용자 인증 정보로 실행: 나 / 액세스 권한이 있는 사용자: 모든 사용자 → 배포
 *  3. 액세스 승인 → 계정 고르기 → "Google에서 확인하지 않은 앱" 나오면 고급 → (프로젝트 이름)(으)로 이동 → 허용
 *  4. 나온 웹 앱 URL 복사 → 계산기 ⚙ 설정 → 📅 구글 캘린더 → 웹 앱 주소에 붙여넣기 → 연결 확인
 * 스크립트를 고친 뒤에는 배포 → 배포 관리 → 연필 → 버전: 새 버전 → 배포 (주소는 그대로)
 */
const KEY = '__KEY__';      // 계산기와 같은 비밀 글자 (계산기에서 [스크립트 복사]를 누르면 저절로 채워짐)
const TAG = 'alKey';        // 이 스크립트가 넣은 일정 표시
const MAX_MS = 270000;      // 한 번에 4분 30초까지만 일하고 나머지는 다음 요청에서 (구글 제한 6분)

function doGet() {
  return out_({ok: true, app: 'annual-leave-calendar', ver: 2});
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ok: false, err: '보낸 내용을 못 읽었어요'}); }
  if (KEY === '__KEY__') return out_({ok: false, err: '스크립트에 비밀 글자가 없어요. 계산기에서 [스크립트 복사]로 다시 붙여넣어 주세요', code: 'nokey'});
  if (!b || b.key !== KEY) return out_({ok: false, err: '비밀 글자가 달라요. 계산기에서 스크립트를 다시 복사해 붙여넣고 새 버전으로 배포해 주세요', code: 'key'});
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return out_({ok: false, err: '다른 기기가 맞추는 중이에요. 잠시 뒤 저절로 다시 해요', code: 'busy'});
  try {
    const c = cal_(b.cal);
    if (b.op === 'ping') return out_({ok: true, cal: c.getName(), n: Object.keys(map_()).length, ver: 2});
    if (b.op === 'sync') return out_(sync_(c, b));
    return out_({ok: false, err: '모르는 요청이에요'});
  } catch (x) {
    return out_({ok: false, err: String((x && x.message) || x)});
  } finally {
    lock.releaseLock();
  }
}

function sync_(c, b) {
  const t0 = Date.now();
  const P = PropertiesService.getScriptProperties();
  const map = map_(P);
  const want = {};
  (b.events || []).forEach(function (w) {
    if (w && w.k && w.title && /^\d{4}-\d\d-\d\d$/.test(w.start || '')) want[String(w.k)] = w;
  });
  const from = String(b.from || '0000-00-00');
  const r = {ok: true, add: 0, upd: 0, del: 0, adopt: 0, same: 0, held: 0, err: [], more: false};

  // 1) 계산기에서 없어진 일정 지우기. 기준 날짜보다 앞선 것은 일정은 두고 기억만 지움
  const gone = Object.keys(map).filter(function (k) { return !want[k]; });
  gone.filter(function (k) { return (map[k].s || '') < from; }).forEach(function (k) { P.deleteProperty('m:' + k); });
  const del = gone.filter(function (k) { return (map[k].s || '') >= from; });
  const total = Object.keys(map).length;
  if (!b.allowMass && del.length > 5 && del.length > total * 0.3) {
    r.held = del.length;  // 한꺼번에 너무 많이 지우려 하면 멈추고 계산기에서 확인받음
  } else {
    for (let i = 0; i < del.length; i++) {
      const k = del[i];
      if (Date.now() - t0 > MAX_MS) { r.more = true; break; }
      try {
        const ev = c.getEventById(map[k].i);
        if (ev) ev.deleteEvent();
        P.deleteProperty('m:' + k);
        r.del++;
      } catch (x) { r.err.push('지우기 ' + k + ': ' + x.message); }
    }
  }

  // 2) 새로 넣거나 바뀐 것 고치기 (바뀌지 않은 것은 건드리지 않음)
  const keys = Object.keys(want);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    if (Date.now() - t0 > MAX_MS) { r.more = true; break; }
    const w = want[k], h = hash_(w), m = map[k];
    if (m && m.h === h && !b.force) { r.same++; continue; }
    try {
      const s = day_(w.start, 0), e2 = day_(w.end || w.start, 1);
      let ev = m ? c.getEventById(m.i) : null, o = m && m.o ? m.o : '';
      if (!ev) {
        ev = adopt_(c, w, s, k);
        if (ev) {
          r.adopt++;
          if (!ev.getTag(TAG)) {
            const ot = ev.getTitle() || '', od = ev.getDescription() || '';
            o = (norm_(ot) !== norm_(w.title) ? '손으로 넣었던 제목: ' + ot : '') + (od && od !== String(w.desc || '') ? (ot && norm_(ot) !== norm_(w.title) ? '\n' : '') + '손으로 넣었던 설명: ' + od : '');
          }
        }
      }
      if (!ev) {
        ev = (w.end && w.end > w.start) ? c.createAllDayEvent(w.title, s, e2) : c.createAllDayEvent(w.title, s);
        apply_(ev, w, s, e2, true, o);
        r.add++;
      } else if (apply_(ev, w, s, e2, false, o)) {
        r.upd++;
      } else {
        r.same++;
      }
      ev.setTag(TAG, k);
      P.setProperty('m:' + k, JSON.stringify(o ? {i: ev.getId(), h: h, s: w.start, o: o} : {i: ev.getId(), h: h, s: w.start}));
    } catch (x) { r.err.push(w.title + ': ' + x.message); }
  }
  r.n = keys.length;
  r.cal = c.getName();
  return r;
}

// 손으로 먼저 넣어 둔 같은 날 종일 일정이 있으면 새로 만들지 않고 이어받음.
// 1순위: 같은 제목. 2순위(2판): 제목에 같은 사람 이름(w.who)과 연차·반차·휴가가 들어 있는 일정 (예: ㄱ연차유급휴가 정서현대리 → 정서현대리님)
function adopt_(c, w, s, k) {
  const t = norm_(w.title), sd = ymd_(s), who = norm_(w.who || '');
  const evs = c.getEventsForDay(s), near = [];
  for (let i = 0; i < evs.length; i++) {
    const ev = evs[i];
    try {
      if (!ev.isAllDayEvent() || ev.isRecurringEvent()) continue;
      if (ymd_(ev.getAllDayStartDate()) !== sd) continue;
      const tg = ev.getTag(TAG);
      if (tg) { if (tg === k) return ev; continue; }
      const et = norm_(ev.getTitle());
      if (et === t) return ev;
      if (who.length >= 2 && et.indexOf(who) >= 0 && /연차|반차|휴가/.test(et)) near.push(ev);
    } catch (x) { /* 넘어감 */ }
  }
  return near.length === 1 ? near[0] : null;
}

function apply_(ev, w, s, e2, fresh, o) {
  let ch = false;
  if (ev.getTitle() !== w.title) { ev.setTitle(w.title); ch = true; }
  if (!fresh) {
    let same = false;
    try { same = ev.isAllDayEvent() && ymd_(ev.getAllDayStartDate()) === ymd_(s) && ymd_(ev.getAllDayEndDate()) === ymd_(e2); } catch (x) { same = false; }
    if (!same) {
      if (w.end && w.end > w.start) ev.setAllDayDates(s, e2); else ev.setAllDayDate(s);
      ch = true;
    }
  }
  const d = String(w.desc || '') + (o ? '\n' + o : '');
  if ((ev.getDescription() || '') !== d) { ev.setDescription(d); ch = true; }
  const col = w.color ? String(w.color) : '';
  if (col && (ev.getColor() || '') !== col) { ev.setColor(col); ch = true; }
  const rem = (w.rem === undefined || w.rem === null) ? -1 : Number(w.rem);
  if (fresh || ev.getTag('alRem') !== String(rem)) {
    ev.removeAllReminders();
    if (rem >= 0) ev.addPopupReminder(rem);  // 종일 일정: 2340분 = 2일 전 오전 9시
    ev.setTag('alRem', String(rem));
    if (!fresh) ch = true;
  }
  return ch;
}

function cal_(id) {
  const c = id ? CalendarApp.getCalendarById(id) : CalendarApp.getDefaultCalendar();
  if (!c) throw new Error('캘린더를 못 찾았어요: ' + id);
  return c;
}

function map_(P) {
  P = P || PropertiesService.getScriptProperties();
  const all = P.getProperties(), m = {};
  Object.keys(all).forEach(function (n) {
    if (n.indexOf('m:') === 0) { try { m[n.slice(2)] = JSON.parse(all[n]); } catch (x) { /* 넘어감 */ } }
  });
  return m;
}

function hash_(w) {
  const s = JSON.stringify([w.title, w.start, w.end || w.start, w.desc || '', w.color || '', w.rem]);
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8)).slice(0, 16);
}

function day_(ymd, plus) {
  const p = String(ymd).split('-');
  return new Date(+p[0], +p[1] - 1, +p[2] + (plus || 0));
}

function ymd_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

function norm_(s) {
  return String(s || '').replace(/\(짝\s*겹침\)/g, '').replace(/\s+/g, '');
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
