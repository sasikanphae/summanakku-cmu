/**
 * พาสปอร์ต 5 ซุ้มการเรียนรู้ — เวอร์ชัน Google Sheets + Apps Script
 * ข้อมูลเก็บใน Google Sheet นี้ ภาพถ่ายเก็บใน Google Drive ของเจ้าของ
 *
 * ตั้งค่า: เปลี่ยนรหัสเจ้าหน้าที่ด้านล่าง แล้วดูขั้นตอนใน วิธีติดตั้ง.md
 */
const STAFF_PIN = '2569'; // ← เปลี่ยนรหัสเจ้าหน้าที่ตรงนี้ (ตัวเลขหรือตัวอักษรก็ได้)

const TABS = {
  P: { name: 'ผู้เข้าร่วม', head: ['เลข', 'ชื่อ–นามสกุล', 'สังกัด', 'เวลาลงทะเบียน', 'ผู้บันทึก'] },
  S: { name: 'การเช็กซุ้ม', head: ['เลข', 'ซุ้ม', 'กิจกรรมที่ทำ', 'ความรู้ที่ได้รับ', 'ข้อเสนอแนะ', 'ภาพถ่าย', 'เวลา', 'ผู้เช็ก'] },
  W: { name: 'ผู้ได้รางวัล', head: ['รหัส', 'เลข', 'รางวัล', 'เวลา', 'ผู้สุ่ม', 'สละสิทธิ์'] }
};
const VIEWS = ['stamp', 'register', 'board', 'draw', 'guide', 'me', 'kiosk'];

/* ---------- หน้าเว็บ ---------- */
function doGet(e) {
  const t = HtmlService.createTemplateFromFile('Index');
  const v = String((e && e.parameter && e.parameter.view) || '');
  t.view = VIEWS.indexOf(v) >= 0 ? v : '';
  t.url = ScriptApp.getService().getUrl();
  return t.evaluate()
    .setTitle('พาสปอร์ต 5 ซุ้มการเรียนรู้')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** รันครั้งเดียวจากหน้าแก้ไขสคริปต์: สร้างแท็บและโฟลเดอร์ภาพ */
function setup() {
  Object.keys(TABS).forEach(sheet_);
  folder_();
  return 'ตั้งค่าเรียบร้อย';
}

/* ---------- ฝั่งเจ้าหน้าที่ (ต้องมีรหัส) ---------- */
function staffLogin(pin) { check_(pin); return true; }

function getAll(pin) { check_(pin); return data_(); }

function register(pin, name, org, code, by) {
  check_(pin);
  name = clean_(name, 120); org = clean_(org, 120);
  if (!name) throw new Error('กรอกชื่อก่อน');
  return locked_(function () {
    const d = data_();
    let c = pad_(code);
    if (c) {
      if (d.P[c]) throw new Error('เลข ' + c + ' มีคนใช้แล้ว (' + d.P[c].name + ')');
    } else {
      let m = 0;
      Object.keys(d.P).forEach(function (k) { m = Math.max(m, Number(k) || 0); });
      c = pad_(m + 1);
    }
    const sh = sheet_('P');
    sh.appendRow(["'" + c, name, org, new Date(), clean_(by, 60)]);
    return { code: c, data: data_() };
  });
}

function stamp(pin, rec, photoB64, by) {
  check_(pin);
  const code = pad_(rec && rec.code), booth = Number(rec && rec.booth);
  const acts = clean_(rec && rec.acts, 300), learn = clean_(rec && rec.learn, 1000), suggest = clean_(rec && rec.suggest, 1000);
  if (!code || !(booth >= 1 && booth <= 5)) throw new Error('ข้อมูลไม่ครบ');
  if (!acts || !learn || !suggest || !photoB64) throw new Error('ต้องมีกิจกรรม ภาพถ่าย ความรู้ที่ได้รับ และข้อเสนอแนะครบ');
  return locked_(function () {
    const d = data_();
    if (!d.P[code]) throw new Error('ไม่พบเลข ' + code);
    if (d.S[code + '_b' + booth]) throw new Error('เลข ' + code + ' เช็กซุ้ม ' + booth + ' ไปแล้ว');
    const blob = Utilities.newBlob(Utilities.base64Decode(String(photoB64)), 'image/jpeg', code + '-ซุ้ม' + booth + '.jpg');
    const file = folder_().createFile(blob);
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* โดเมนอาจไม่อนุญาตแชร์สาธารณะ */ }
    sheet_('S').appendRow(["'" + code, booth, acts, learn, suggest, 'https://drive.google.com/file/d/' + file.getId() + '/view', new Date(), clean_(by, 60)]);
    return data_();
  });
}

function unstamp(pin, code, booth) {
  check_(pin);
  code = pad_(code); booth = Number(booth);
  return locked_(function () {
    const sh = sheet_('S'), v = sh.getDataRange().getValues();
    for (let i = v.length - 1; i >= 1; i--) {
      if (pad_(v[i][0]) === code && Number(v[i][1]) === booth) { sh.deleteRow(i + 1); break; }
    }
    return data_();
  });
}

function draw(pin, prize, by) {
  check_(pin);
  prize = clean_(prize, 120) || 'รางวัล';
  return locked_(function () {
    const d = data_(), won = {}, pool = [];
    Object.keys(d.W).forEach(function (k) { if (!d.W[k].void) won[d.W[k].code] = 1; });
    Object.keys(d.S).forEach(function (k) {
      const c = d.S[k].code;
      if (d.P[c] && !won[c]) pool.push(c); // 1 ซุ้ม = 1 สิทธิ์
    });
    if (!pool.length) throw new Error('ไม่มีผู้มีสิทธิ์เหลือแล้ว');
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const id = 'w' + Date.now();
    sheet_('W').appendRow([id, "'" + pick, prize, new Date(), clean_(by, 60), '']);
    return { code: pick, data: data_() };
  });
}

function voidWinner(pin, id) {
  check_(pin);
  return locked_(function () {
    const sh = sheet_('W'), v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      if (String(v[i][0]) === String(id)) { sh.getRange(i + 1, 6).setValue('ใช่'); break; }
    }
    return data_();
  });
}

/* ---------- ฝั่งผู้เข้าร่วม (ไม่ต้องมีรหัส เห็นเฉพาะของตัวเอง) ---------- */
function lookup(code) {
  code = pad_(code);
  if (!code) return null;
  const d = data_(), p = d.P[code];
  if (!p) return null;
  const booths = [];
  Object.keys(d.S).forEach(function (k) {
    const s = d.S[k];
    if (s.code === code) booths.push({ booth: s.booth, at: s.at });
  });
  const prizes = [];
  Object.keys(d.W).forEach(function (k) {
    const w = d.W[k];
    if (w.code === code && !w.void) prizes.push(w.prize);
  });
  return { code: code, name: p.name, booths: booths, prizes: prizes };
}

/* ---------- ภายใน ---------- */
function check_(pin) {
  if (String(pin || '') !== String(STAFF_PIN)) throw new Error('รหัสเจ้าหน้าที่ไม่ถูกต้อง');
}
function locked_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function pad_(c) {
  const s = String(c == null ? '' : c).replace(/\D/g, '');
  return s ? ('000' + Number(s)).slice(-Math.max(3, String(Number(s)).length)) : '';
}
function clean_(s, n) { return String(s == null ? '' : s).trim().slice(0, n); }
function ms_(t) { return t instanceof Date ? t.getTime() : Number(t) || 0; }

function sheet_(k) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(TABS[k].name);
  if (!sh) {
    sh = ss.insertSheet(TABS[k].name);
    sh.appendRow(TABS[k].head);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, TABS[k].head.length).setFontWeight('bold');
  }
  return sh;
}
function rows_(k) {
  const v = sheet_(k).getDataRange().getValues();
  return v.slice(1).filter(function (r) { return String(r[0]) !== ''; });
}
function data_() {
  const P = {}, S = {}, W = {};
  rows_('P').forEach(function (r) {
    const c = pad_(r[0]);
    P[c] = { code: c, name: String(r[1]), org: String(r[2]), at: ms_(r[3]), by: String(r[4]) };
  });
  rows_('S').forEach(function (r) {
    const c = pad_(r[0]), b = Number(r[1]);
    S[c + '_b' + b] = { code: c, booth: b, acts: String(r[2]), learn: String(r[3]), suggest: String(r[4]), photo: String(r[5]), at: ms_(r[6]), by: String(r[7]) };
  });
  rows_('W').forEach(function (r) {
    W[String(r[0])] = { code: pad_(r[1]), prize: String(r[2]), at: ms_(r[3]), by: String(r[4]), void: String(r[5]) !== '' };
  });
  return { P: P, S: S, W: W };
}
function folder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* ถูกลบไปแล้ว สร้างใหม่ */ } }
  const f = DriveApp.createFolder('ภาพถ่ายซุ้ม - พาสปอร์ต 5 ซุ้ม');
  props.setProperty('PHOTO_FOLDER', f.getId());
  return f;
}
