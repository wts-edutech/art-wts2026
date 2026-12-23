/**
 * Google Apps Script สำหรับระบบรับสมัครประกวดวาดภาพ งาน Open House โรงเรียนวชิรธรรมสาธิต
 * รองรับ: ใบสมัคร + ไฟล์แนบ Google Drive + ตั้งค่าเนื้อหาหน้าเว็บ (Full CMS) + คะแนนกรรมการและผลรางวัล + โควตา
 */

const SHEET_REGS = 'Registrations';
const SHEET_SETTINGS = 'Settings';
const DRIVE_FOLDER_NAME = 'เอกสารสมัครประกวดวาดภาพ_OpenHouse_วชิรธรรมสาธิต';

const HEADERS = [
  'regId',
  'createdAt',
  'level',
  'levelLabel',
  'formatLabel',
  'colorTechnique',
  'paperSize',
  'schoolName',
  'schoolAffiliation',
  'schoolProvince',
  'teamName',
  'student1Name',
  'student1Grade',
  'student2Name',
  'student2Grade',
  'teacherName',
  'teacherPhone',
  'teacherLine',
  'teacherEmail',
  'remark',
  'status',
  'attachmentName',
  'attachmentDriveUrl',
  'score1',
  'score2',
  'score3',
  'score4',
  'totalScore',
  'award',
  'medal'
];

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let regSheet = ss.getSheetByName(SHEET_REGS);
  if (!regSheet) {
    regSheet = ss.insertSheet(SHEET_REGS);
    regSheet.appendRow(HEADERS);
    regSheet.setFrozenRows(1);
  } else {
    const firstRow = regSheet.getRange(1, 1, 1, Math.max(regSheet.getLastColumn(), 1)).getValues()[0];
    if (firstRow.length < HEADERS.length) {
      regSheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    }
  }

  let setSheet = ss.getSheetByName(SHEET_SETTINGS);
  if (!setSheet) {
    setSheet = ss.insertSheet(SHEET_SETTINGS);
    setSheet.appendRow(['key', 'value']);
    setSheet.setFrozenRows(1);
  }

  return { regSheet, setSheet };
}

function getOrCreateFolder_() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function doGet(e) {
  const { regSheet, setSheet } = ensureSheets_();
  const action = (e && e.parameter && e.parameter.action) || 'getAll';

  if (action === 'getAll') {
    const settings = {};
    const setRows = setSheet.getDataRange().getValues();
    for (let i = 1; i < setRows.length; i++) {
      if (setRows[i][0]) settings[setRows[i][0]] = setRows[i][1];
    }

    const registrations = [];
    const regRows = regSheet.getDataRange().getValues();
    const headers = regRows[0];
    for (let i = regRows.length - 1; i >= 1; i--) {
      if (!regRows[i][0]) continue;
      const obj = {};
      for (let c = 0; c < headers.length; c++) {
        obj[headers[c]] = regRows[i][c];
      }
      registrations.push(obj);
    }

    return jsonOutput_({ ok: true, settings, registrations });
  }

  return jsonOutput_({ ok: true, message: 'Wachirathamsathit Open House Drawing API v2 Ready' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const { regSheet, setSheet } = ensureSheets_();
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;

    if (action === 'register') {
      const p = body.payload || {};
      const prefix = p.level === 'primary' ? 'WT-PRI-' : 'WT-JHS-';
      const rows = regSheet.getDataRange().getValues();
      let maxNum = 0;
      for (let i = 1; i < rows.length; i++) {
        const id = String(rows[i][0] || '');
        if (id.indexOf(prefix) === 0) {
          const n = parseInt(id.replace(prefix, ''), 10);
          if (!isNaN(n) && n > maxNum) maxNum = n;
        }
      }
      const regId = prefix + ('000' + (maxNum + 1)).slice(-3);

      let driveUrl = '';
      if (p.attachmentData && p.attachmentData.indexOf('base64,') !== -1) {
        const parts = p.attachmentData.split('base64,');
        const contentType = (parts[0].match(/data:(.*);/) || [])[1] || 'application/octet-stream';
        const bytes = Utilities.base64Decode(parts[1]);
        const safeName = regId + '_' + (p.attachmentName || 'document');
        const blob = Utilities.newBlob(bytes, contentType, safeName);
        const folder = getOrCreateFolder_();
        const file = folder.createFile(blob);
        driveUrl = file.getUrl();
      }

      regSheet.appendRow([
        regId,
        p.createdAt || new Date().toISOString(),
        p.level || '',
        p.levelLabel || '',
        p.formatLabel || '',
        p.colorTechnique || '',
        p.paperSize || 'A3',
        p.schoolName || '',
        p.schoolAffiliation || '',
        p.schoolProvince || '',
        p.teamName || '-',
        p.student1Name || '',
        p.student1Grade || '',
        p.student2Name || '-',
        p.student2Grade || '-',
        p.teacherName || '',
        "'" + (p.teacherPhone || ''),
        p.teacherLine || '-',
        p.teacherEmail || '-',
        p.remark || '-',
        p.status || 'pending',
        p.attachmentName || '',
        driveUrl,
        '',
        '',
        '',
        '',
        '',
        '',
        ''
      ]);

      return jsonOutput_({ ok: true, regId, driveUrl });
    }

    if (action === 'updateStatus') {
      const rows = regSheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(body.regId)) {
          regSheet.getRange(i + 1, 21).setValue(body.status);
          return jsonOutput_({ ok: true });
        }
      }
      return jsonOutput_({ ok: false, error: 'Not found' });
    }

    if (action === 'updateRegistration') {
      const p = body.payload || {};
      const rows = regSheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(p.regId)) {
          regSheet.getRange(i + 1, 8, 1, 13).setValues([[
            p.schoolName || '',
            p.schoolAffiliation || '',
            p.schoolProvince || '',
            p.teamName || '-',
            p.student1Name || '',
            p.student1Grade || '',
            p.student2Name || '-',
            p.student2Grade || '-',
            p.teacherName || '',
            "'" + (p.teacherPhone || ''),
            p.teacherLine || '-',
            p.teacherEmail || '-',
            p.remark || '-'
          ]]);
          return jsonOutput_({ ok: true });
        }
      }
      return jsonOutput_({ ok: false, error: 'Not found' });
    }

    if (action === 'saveScores') {
      const updates = body.updates || [];
      const map = {};
      updates.forEach(function (u) { map[String(u.regId)] = u; });
      const rows = regSheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        const rid = String(rows[i][0]);
        if (map[rid]) {
          const u = map[rid];
          regSheet.getRange(i + 1, 24, 1, 7).setValues([[
            u.score1 ?? '',
            u.score2 ?? '',
            u.score3 ?? '',
            u.score4 ?? '',
            u.totalScore ?? '',
            u.award || '',
            u.medal || ''
          ]]);
        }
      }
      return jsonOutput_({ ok: true });
    }

    if (action === 'deleteReg') {
      const rows = regSheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(body.regId)) {
          regSheet.deleteRow(i + 1);
          return jsonOutput_({ ok: true });
        }
      }
      return jsonOutput_({ ok: false, error: 'Not found' });
    }

    if (action === 'saveSettings') {
      const settings = body.settings || {};
      setSheet.clearContents();
      setSheet.appendRow(['key', 'value']);
      Object.keys(settings).forEach(function (k) {
        setSheet.appendRow([k, settings[k]]);
      });
      return jsonOutput_({ ok: true });
    }

    return jsonOutput_({ ok: false, error: 'Unknown action' });
  } finally {
    lock.releaseLock();
  }
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
