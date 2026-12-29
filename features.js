/* ==========================================================================
   โมดูลเสริมครบวงจร (features.js)
   1. ระบบโควตาการรับสมัคร (จำกัดจำนวนรวมและจำนวนต่อโรงเรียน)
   2. ระบบบันทึกคะแนนกรรมการ พิมพ์ใบให้คะแนน (Score Sheet) และหน้าประกาศผลรางวัล
   3. ระบบสร้างและพิมพ์เกียรติบัตรอัตโนมัติ (E-Certificate A4 แนวนอน ความละเอียดสูง)
   4. ระบบสร้าง QR Code พร้อมตราโรงเรียนตรงกลาง และดาวน์โหลดระเบียบการ PDF
   ========================================================================== */

let activeCertEntry = null;
let activeCertRecipientIndex = 0;
let cachedLogoImg = null;
let cachedSigImg = null;

/* ==================== SHARED SYNC HELPER FOR SETTINGS ==================== */
async function persistSettingsEverywhere(successMsg) {
  saveSettingsLocal();
  applySettingsToUI();

  const publicSettings = { ...appSettings };
  delete publicSettings.adminPass;
  delete publicSettings.gasUrl;

  if (isNetlifyCloudActive) {
    // ไม่ส่ง regPdfLocalData ขนาดใหญ่ซ้ำใน JSON settings เพราะอยู่แยกใน REG_PDF_KEY แล้ว
    const cloudSettings = { ...publicSettings, regPdfLocalData: '' };
    try {
      await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': getSessionAdminPass()
        },
        body: JSON.stringify({ action: 'saveSettings', settings: cloudSettings })
      });
    } catch (e) {
      console.warn('Cloud settings save error:', e);
    }
  }

  const gasUrl = getActiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'saveSettings',
          settings: { ...publicSettings, regPdfLocalData: '' }
        })
      });
    } catch (e) {
      console.warn('GAS settings sync warning:', e);
    }
  }

  if (successMsg) showToast(successMsg);
}

function updateExtendedFeaturesUI() {
  updateQuotaBarsUI();
  updateRegulationPdfButtonsUI();
  populateExtendedAdminForms();
  if (document.getElementById('viewResults')?.classList.contains('active')) {
    renderPublicResultsView();
  }
}

function populateExtendedAdminForms() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val ?? '';
  };

  setVal('judgingPublishSelect', s.resultsPublished || 'hide');
  setVal('setCertPublicDownload', s.certPublicDownload || 'disable');
  setVal('setCertPrefix', s.certPrefix);
  setVal('setCertHeaderOrg', s.certHeaderOrg);
  setVal('setCertIntroLine', s.certIntroLine);
  setVal('setCertEventLine', s.certEventLine);
  setVal('setCertDateLine', s.certDateLine);
  setVal('setCertSignerName', s.certSignerName);
  setVal('setCertSignerTitle', s.certSignerTitle);

  const sigStatus = document.getElementById('certSigStatusText');
  if (sigStatus) {
    sigStatus.textContent = s.certSignatureData
      ? 'แนบรูปลายเซ็นผู้บริหารเรียบร้อยแล้ว'
      : 'ยังไม่ได้แนบรูปลายเซ็น';
  }

  setVal('setRegPdfLabel', s.regPdfLabel);
  setVal('setRegPdfExternalUrl', s.regPdfExternalUrl);

  const pdfStatus = document.getElementById('regPdfUploadStatus');
  if (pdfStatus) {
    pdfStatus.textContent = s.regPdfUploadedName
      ? `อัปโหลดไฟล์แล้ว: ${s.regPdfUploadedName}`
      : 'ยังไม่ได้อัปโหลดไฟล์ PDF ในระบบ';
  }

  // อัปเดตชื่อระดับชั้นในตัวกรองหน้าตัดสิน
  const jFilter = document.getElementById('judgingFilterLevel');
  if (jFilter && jFilter.options.length >= 2) {
    jFilter.options[0].textContent = `ประเภทที่ 1 : ${s.cat1ShortName}`;
    jFilter.options[1].textContent = `ประเภทที่ 2 : ${s.cat2ShortName}`;
  }
}

/* ==================== 1. QUOTA & CAPACITY SYSTEM ==================== */
function normalizeThaiSchoolName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/^โรงเรียน\s*/g, '')
    .replace(/^รร\.\s*/g, '')
    .replace(/\s+/g, '');
}

function checkClientSideQuota(level, schoolName) {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const isCat1 = level === 'primary';
  const maxTotal = parseInt(isCat1 ? s.quotaMaxCat1 : s.quotaMaxCat2, 10) || 0;
  const maxPerSchool = parseInt(isCat1 ? s.quotaPerSchoolCat1 : s.quotaPerSchoolCat2, 10) || 0;
  const unit = (isCat1 ? s.cat1Mode : s.cat2Mode) === 'team2' ? 'ทีม' : 'คน';

  const sameLevel = registrations.filter(r => r.level === level);
  if (maxTotal > 0 && sameLevel.length >= maxTotal) {
    return `ขออภัย ประเภทการแข่งขันนี้มีผู้สมัครเต็มจำนวนที่รับ (${maxTotal} ${unit}) แล้ว`;
  }

  if (maxPerSchool > 0 && schoolName) {
    const targetNorm = normalizeThaiSchoolName(schoolName);
    const schoolCount = sameLevel.filter(
      r => normalizeThaiSchoolName(r.schoolName) === targetNorm
    ).length;
    if (schoolCount >= maxPerSchool) {
      return `สถานศึกษา "${schoolName}" ส่งผู้สมัครในระดับชั้นนี้ครบโควตา (${maxPerSchool} ${unit}ต่อโรงเรียน) แล้ว`;
    }
  }
  return '';
}

function updateQuotaBarsUI() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  renderSingleQuotaCard(
    'primary',
    'cat1QuotaBox',
    'displayCat1Btn',
    `เลือกสมัคร ${s.cat1ShortName}`,
    parseInt(s.quotaMaxCat1, 10) || 0,
    parseInt(s.quotaPerSchoolCat1, 10) || 0,
    s.cat1Mode === 'team2' ? 'ทีม' : 'คน',
    s.showSeatCounter !== 'hide'
  );
  renderSingleQuotaCard(
    'junior',
    'cat2QuotaBox',
    'displayCat2Btn',
    `เลือกสมัคร ${s.cat2ShortName}`,
    parseInt(s.quotaMaxCat2, 10) || 0,
    parseInt(s.quotaPerSchoolCat2, 10) || 0,
    s.cat2Mode === 'team2' ? 'ทีม' : 'คน',
    s.showSeatCounter !== 'hide'
  );
}

function renderSingleQuotaCard(level, boxId, btnId, defaultBtnLabel, maxTotal, maxPerSchool, unit, showBox) {
  const box = document.getElementById(boxId);
  const btn = document.getElementById(btnId);
  if (!box || !btn) return;

  const isOpen = typeof isRegistrationOpenNow === 'function' ? isRegistrationOpenNow() : true;
  if (!isOpen) {
    btn.style.display = 'none';
    box.style.display = 'none';
    return;
  }

  btn.style.display = '';
  const count = registrations.filter(r => r.level === level).length;
  const isFull = maxTotal > 0 && count >= maxTotal;

  if (isFull) {
    btn.disabled = true;
    btn.textContent = `เต็มจำนวนรับสมัครแล้ว (${maxTotal} ${unit})`;
    btn.style.opacity = '0.6';
    btn.style.cursor = 'not-allowed';
  } else {
    btn.disabled = false;
    btn.textContent = defaultBtnLabel;
    btn.style.opacity = '1';
    btn.style.cursor = 'pointer';
  }

  if (!showBox && maxTotal === 0 && maxPerSchool === 0) {
    box.style.display = 'none';
    return;
  }

  if (!showBox) {
    box.style.display = 'none';
    return;
  }

  box.style.display = 'block';
  const perSchoolNote = maxPerSchool > 0
    ? `<div style="font-size:0.79rem; color:var(--text-muted); margin-top:0.3rem;">โควตาสถานศึกษาละไม่เกิน ${maxPerSchool} ${unit}</div>`
    : '';

  if (maxTotal > 0) {
    const remain = Math.max(0, maxTotal - count);
    const pct = Math.min(100, Math.round((count / maxTotal) * 100));
    box.innerHTML = `
      <div class="quota-bar-top">
        <span>สมัครแล้ว ${count} / ${maxTotal} ${unit}</span>
        <span style="color:${isFull ? '#dc2626' : 'var(--gov-green-800)'};">
          ${isFull ? 'เต็มจำนวนแล้ว' : `คงเหลือ ${remain} ${unit}`}
        </span>
      </div>
      <div class="quota-progress">
        <div class="quota-progress-fill ${isFull ? 'full' : ''}" style="width:${pct}%;"></div>
      </div>
      ${perSchoolNote}
    `;
  } else {
    box.innerHTML = `
      <div class="quota-bar-top" style="margin-bottom:0;">
        <span>ลงทะเบียนแล้ว ${count} ${unit}</span>
        <span style="color:var(--gov-green-800);">เปิดรับสมัครไม่จำกัดจำนวนรวม</span>
      </div>
      ${perSchoolNote}
    `;
  }
}

/* ==================== 2. JUDGING, SCORE SHEET & PUBLIC RESULTS ==================== */
const AWARD_ORDER = {
  'รางวัลชนะเลิศ': 1,
  'รางวัลรองชนะเลิศ อันดับ 1': 2,
  'รางวัลรองชนะเลิศ อันดับ 2': 3,
  'รางวัลชมเชย': 4,
  'เข้าร่วมการแข่งขัน': 5,
  '': 6
};

function renderAwardBadgeHtml(award, medal) {
  let awardHtml = '';
  if (award === 'รางวัลชนะเลิศ') {
    awardHtml = `<span class="award-pill award-1st">รางวัลชนะเลิศ</span>`;
  } else if (award === 'รางวัลรองชนะเลิศ อันดับ 1') {
    awardHtml = `<span class="award-pill award-2nd">รางวัลรองชนะเลิศ อันดับ 1</span>`;
  } else if (award === 'รางวัลรองชนะเลิศ อันดับ 2') {
    awardHtml = `<span class="award-pill award-3rd">รางวัลรองชนะเลิศ อันดับ 2</span>`;
  } else if (award === 'รางวัลชมเชย') {
    awardHtml = `<span class="award-pill award-honorable">รางวัลชมเชย</span>`;
  } else if (award === 'เข้าร่วมการแข่งขัน') {
    awardHtml = `<span class="award-pill award-participate">เข้าร่วมการแข่งขัน</span>`;
  }

  const medalHtml = medal
    ? `<span style="font-size:0.78rem; color:var(--text-secondary); display:block; margin-top:2px;">ระดับ${escapeHtml(medal)}</span>`
    : '';

  return (awardHtml || '<span style="color:var(--text-muted); font-size:0.82rem;">-</span>') + medalHtml;
}

function renderJudgingTable() {
  const tbody = document.getElementById('judgingTableTbody');
  if (!tbody) return;

  const filterLevel = document.getElementById('judgingFilterLevel')?.value || 'primary';
  const list = [...registrations]
    .reverse()
    .filter(r => filterLevel === 'all' || r.level === filterLevel);

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align:center; padding:2rem; color:var(--text-muted);">
          ยังไม่มีรายชื่อผู้สมัครในระดับชั้นนี้
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(r => {
    const hasSecond = r.student2Name && r.student2Name !== '-';
    const names = hasSecond
      ? `<strong>${escapeHtml(r.teamName !== '-' ? r.teamName : r.student1Name)}</strong>
         <div style="font-size:0.8rem; color:var(--text-secondary);">1) ${escapeHtml(r.student1Name)}<br/>2) ${escapeHtml(r.student2Name)}</div>`
      : `<strong>${escapeHtml(r.student1Name)}</strong> (${escapeHtml(r.student1Grade)})`;

    const s1 = r.score1 ?? '';
    const s2 = r.score2 ?? '';
    const s3 = r.score3 ?? '';
    const s4 = r.score4 ?? '';
    const tot = r.totalScore ?? '-';
    const aw = r.award || '';
    const md = r.medal || '';

    return `
      <tr data-regid="${escapeHtml(r.regId)}">
        <td><strong>${escapeHtml(r.regId)}</strong></td>
        <td>
          ${names}
          <div style="font-size:0.78rem; color:var(--text-muted);">${escapeHtml(r.schoolName)}</div>
        </td>
        <td><input type="number" min="0" max="30" step="0.5" class="score-input" value="${s1}" oninput="onSubScoreChange('${escapeHtml(r.regId)}', 1, this.value)" /></td>
        <td><input type="number" min="0" max="25" step="0.5" class="score-input" value="${s2}" oninput="onSubScoreChange('${escapeHtml(r.regId)}', 2, this.value)" /></td>
        <td><input type="number" min="0" max="25" step="0.5" class="score-input" value="${s3}" oninput="onSubScoreChange('${escapeHtml(r.regId)}', 3, this.value)" /></td>
        <td><input type="number" min="0" max="20" step="0.5" class="score-input" value="${s4}" oninput="onSubScoreChange('${escapeHtml(r.regId)}', 4, this.value)" /></td>
        <td><span class="score-total-badge" id="totBadge_${escapeHtml(r.regId)}">${tot}</span></td>
        <td>
          <select class="form-control" style="padding:0.35rem; font-size:0.82rem; min-width:165px;" onchange="onAwardSelectChange('${escapeHtml(r.regId)}', 'award', this.value)">
            <option value="" ${aw === '' ? 'selected' : ''}>- ยังไม่ระบุ -</option>
            <option value="รางวัลชนะเลิศ" ${aw === 'รางวัลชนะเลิศ' ? 'selected' : ''}>รางวัลชนะเลิศ</option>
            <option value="รางวัลรองชนะเลิศ อันดับ 1" ${aw === 'รางวัลรองชนะเลิศ อันดับ 1' ? 'selected' : ''}>รองชนะเลิศ อันดับ 1</option>
            <option value="รางวัลรองชนะเลิศ อันดับ 2" ${aw === 'รางวัลรองชนะเลิศ อันดับ 2' ? 'selected' : ''}>รองชนะเลิศ อันดับ 2</option>
            <option value="รางวัลชมเชย" ${aw === 'รางวัลชมเชย' ? 'selected' : ''}>รางวัลชมเชย</option>
            <option value="เข้าร่วมการแข่งขัน" ${aw === 'เข้าร่วมการแข่งขัน' ? 'selected' : ''}>เข้าร่วมการแข่งขัน</option>
          </select>
        </td>
        <td>
          <select class="form-control" style="padding:0.35rem; font-size:0.82rem; min-width:125px;" onchange="onAwardSelectChange('${escapeHtml(r.regId)}', 'medal', this.value)">
            <option value="" ${md === '' ? 'selected' : ''}>- ไม่ระบุ -</option>
            <option value="เหรียญทอง" ${md === 'เหรียญทอง' ? 'selected' : ''}>เหรียญทอง (80-100)</option>
            <option value="เหรียญเงิน" ${md === 'เหรียญเงิน' ? 'selected' : ''}>เหรียญเงิน (70-79)</option>
            <option value="เหรียญทองแดง" ${md === 'เหรียญทองแดง' ? 'selected' : ''}>เหรียญทองแดง (60-69)</option>
            <option value="เข้าร่วม" ${md === 'เข้าร่วม' ? 'selected' : ''}>เข้าร่วม</option>
          </select>
        </td>
      </tr>
    `;
  }).join('');
}

function onSubScoreChange(regId, idx, rawVal) {
  const item = registrations.find(r => r.regId === regId);
  if (!item) return;

  const maxByIdx = { 1: 30, 2: 25, 3: 25, 4: 20 };
  const maxAllowed = maxByIdx[idx] || 25;
  const num = rawVal === '' ? null : Math.min(maxAllowed, Math.max(0, parseFloat(rawVal) || 0));
  item[`score${idx}`] = num;

  const vals = [item.score1, item.score2, item.score3, item.score4];
  if (vals.some(v => v !== null && v !== undefined && v !== '')) {
    const total = vals.reduce((acc, v) => acc + (parseFloat(v) || 0), 0);
    item.totalScore = Math.round(total * 100) / 100;
  } else {
    item.totalScore = null;
  }

  const badge = document.getElementById(`totBadge_${regId}`);
  if (badge) badge.textContent = item.totalScore ?? '-';
}

function onAwardSelectChange(regId, field, value) {
  const item = registrations.find(r => r.regId === regId);
  if (item) item[field] = value;
}

function autoCalculateMedalsAndRanks() {
  const filterLevel = document.getElementById('judgingFilterLevel')?.value || 'primary';
  const targetLevels = filterLevel === 'all' ? ['primary', 'junior'] : [filterLevel];

  targetLevels.forEach(lv => {
    const scored = registrations
      .filter(r => r.level === lv && r.totalScore !== null && r.totalScore !== undefined)
      .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));

    scored.forEach((r, idx) => {
      const sc = r.totalScore || 0;
      if (sc >= 80) r.medal = 'เหรียญทอง';
      else if (sc >= 70) r.medal = 'เหรียญเงิน';
      else if (sc >= 60) r.medal = 'เหรียญทองแดง';
      else r.medal = 'เข้าร่วม';

      if (!r.award) {
        if (idx === 0) r.award = 'รางวัลชนะเลิศ';
        else if (idx === 1) r.award = 'รางวัลรองชนะเลิศ อันดับ 1';
        else if (idx === 2) r.award = 'รางวัลรองชนะเลิศ อันดับ 2';
        else if (idx <= 4) r.award = 'รางวัลชมเชย';
        else r.award = 'เข้าร่วมการแข่งขัน';
      }
    });
  });

  renderJudgingTable();
  showToast('คำนวณระดับเหรียญและจัดอันดับเบื้องต้นแล้ว กรุณาตรวจสอบและกด "บันทึกคะแนนและผลรางวัลทั้งหมด"');
}

async function saveAllJudgingScores() {
  saveRegistrationsLocal();

  if (isNetlifyCloudActive) {
    const updates = registrations.map(r => ({
      regId: r.regId,
      score1: r.score1 ?? null,
      score2: r.score2 ?? null,
      score3: r.score3 ?? null,
      score4: r.score4 ?? null,
      totalScore: r.totalScore ?? null,
      award: r.award || '',
      medal: r.medal || ''
    }));
    try {
      await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': getSessionAdminPass()
        },
        body: JSON.stringify({ action: 'saveScores', updates })
      });
    } catch (e) {
      console.warn('Save scores cloud warning:', e);
    }
  }

  renderCertAdminTable();
  renderPublicResultsView();
  showToast('บันทึกคะแนนและผลรางวัลทั้งหมดเรียบร้อยแล้ว');
}

async function togglePublishResultsStatus(val) {
  appSettings.resultsPublished = val;
  await persistSettingsEverywhere(
    val === 'show'
      ? 'เปิดประกาศผลการแข่งขันอย่างเป็นทางการบนหน้าเว็บไซต์แล้ว!'
      : 'ซ่อนหน้าประกาศผลการแข่งขันชั่วคราวแล้ว'
  );
}

function printJudgeScoreSheet() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const filterLevel = document.getElementById('judgingFilterLevel')?.value || 'primary';
  const isBlind = document.getElementById('blindScoreSheetChk')?.checked;

  const sorted = [...registrations]
    .reverse()
    .filter(r => filterLevel === 'all' || r.level === filterLevel);

  if (sorted.length === 0) {
    showToast('ยังไม่มีรายชื่อผู้เข้าแข่งขันสำหรับพิมพ์ใบให้คะแนนกรรมการ');
    return;
  }

  const levelName = filterLevel === 'primary'
    ? `${s.cat1ShortName} (${s.cat1Technique} • ${s.cat1PaperSize})`
    : filterLevel === 'junior'
      ? `${s.cat2ShortName} (${s.cat2Technique} • ${s.cat2PaperSize})`
      : 'รวมทุกประเภทการแข่งขัน';

  const rowsHtml = sorted.map((r, i) => {
    const hasSecond = r.student2Name && r.student2Name !== '-';
    const contestantCol = isBlind
      ? `<em>(ตัดสินแบบไม่เปิดเผยชื่อสถานศึกษา - อ้างอิงรหัสผลงาน)</em>`
      : `${hasSecond ? `<strong>ทีม: ${escapeHtml(r.teamName)}</strong><br/>1. ${escapeHtml(r.student1Name)} 2. ${escapeHtml(r.student2Name)}` : escapeHtml(r.student1Name)}<br/><small>${escapeHtml(r.schoolName)}</small>`;

    return `
      <tr>
        <td style="text-align:center; padding:8px;">${i + 1}</td>
        <td style="padding:8px; font-weight:700;">${escapeHtml(r.regId)}</td>
        <td style="padding:8px;">${contestantCol}</td>
        <td style="width:72px; padding:8px;"></td>
        <td style="width:72px; padding:8px;"></td>
        <td style="width:72px; padding:8px;"></td>
        <td style="width:72px; padding:8px;"></td>
        <td style="width:80px; padding:8px;"></td>
      </tr>
    `;
  }).join('');

  const logoSrc = s.customLogoData || 'logo.png';
  document.getElementById('printSheetArea').innerHTML = `
    <div style="text-align:center; margin-bottom:1rem; font-family:'Sarabun',sans-serif;">
      <img src="${logoSrc}" alt="ตราสัญลักษณ์" style="width:60px; height:60px; object-fit:contain; margin-bottom:0.3rem;" />
      <h2 style="font-size:1.18rem; margin-bottom:0.15rem;">แบบบันทึกคะแนนการตัดสินประกวดวาดภาพระบายสี (สำหรับกรรมการ)</h2>
      <p style="font-size:0.96rem; font-weight:600;">${escapeHtml(s.eventTitle)} • ${escapeHtml(s.formDocSub)}</p>
      <p style="font-size:0.9rem;">ประเภท: ${escapeHtml(levelName)} | หัวข้อ: ${escapeHtml(s.topicMain)}</p>
    </div>
    <table style="width:100%; border-collapse:collapse; font-size:0.85rem; font-family:'Sarabun',sans-serif;" border="1">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="padding:7px; text-align:center;">ที่</th>
          <th style="padding:7px;">รหัสผลงาน</th>
          <th style="padding:7px;">${isBlind ? 'บันทึกความเห็นกรรมการ / หมายเหตุ' : 'ผู้เข้าแข่งขัน / สถานศึกษา'}</th>
          <th style="padding:7px; text-align:center;">ความสอดคล้องหัวข้อ<br/>(30)</th>
          <th style="padding:7px; text-align:center;">ความสวยงาม/องค์ประกอบศิลป์<br/>(25)</th>
          <th style="padding:7px; text-align:center;">การใช้สีและเทคนิค<br/>(25)</th>
          <th style="padding:7px; text-align:center;">ความคิดสร้างสรรค์<br/>(20)</th>
          <th style="padding:7px; text-align:center;">คะแนนรวม<br/>(100)</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:2.2rem; text-align:right; font-family:'Sarabun',sans-serif; font-size:0.92rem;">
      <p>ลงชื่อ ............................................................ กรรมการตัดสิน</p>
      <p style="margin-top:0.35rem; margin-right:2.2rem;">( ............................................................ )</p>
    </div>
  `;

  document.body.classList.add('printing-sheet');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-sheet'), 500);
}

function renderPublicResultsView() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const pendingBox = document.getElementById('resultsPendingBox');
  const pubContainer = document.getElementById('resultsPublishedContainer');
  const printBtn = document.getElementById('btnPrintOfficialResults');

  setText('resultsSubTitle', `${s.eventTitle} • หัวข้อการแข่งขัน: ${s.topicMain}`);
  setText('resCat1Heading', `ผลการแข่งขัน ประเภทที่ 1 : ${s.cat1ShortName} (${s.cat1Technique} • ${s.cat1PaperSize})`);
  setText('resCat2Heading', `ผลการแข่งขัน ประเภทที่ 2 : ${s.cat2ShortName} (${s.cat2Technique} • ${s.cat2PaperSize})`);

  if (s.resultsPublished !== 'show') {
    if (pendingBox) pendingBox.style.display = 'block';
    if (pubContainer) pubContainer.style.display = 'none';
    if (printBtn) printBtn.style.display = 'none';
    return;
  }

  if (pendingBox) pendingBox.style.display = 'none';
  if (pubContainer) pubContainer.style.display = 'block';
  if (printBtn) printBtn.style.display = 'inline-flex';

  const allowCert = s.certPublicDownload === 'enable';
  renderSingleResultTable('primary', 'resultsCat1Tbody', allowCert);
  renderSingleResultTable('junior', 'resultsCat2Tbody', allowCert);
}

function renderSingleResultTable(level, tbodyId, allowCert) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  const list = registrations
    .filter(r => r.level === level && (r.award || r.medal))
    .sort((a, b) => {
      const oa = AWARD_ORDER[a.award || ''] ?? 9;
      const ob = AWARD_ORDER[b.award || ''] ?? 9;
      if (oa !== ob) return oa - ob;
      return (b.totalScore || 0) - (a.totalScore || 0);
    });

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center; padding:1.5rem; color:var(--text-muted);">
          ยังไม่มีรายการประกาศผลในระดับชั้นนี้
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(r => {
    const hasSecond = r.student2Name && r.student2Name !== '-';
    const names = hasSecond
      ? `${r.teamName && r.teamName !== '-' ? `<div><strong>ทีม: ${escapeHtml(r.teamName)}</strong></div>` : ''}
         <div style="font-size:0.86rem;">1. ${escapeHtml(r.student1Name)} (${escapeHtml(r.student1Grade)})<br/>2. ${escapeHtml(r.student2Name)} (${escapeHtml(r.student2Grade)})</div>`
      : `<strong>${escapeHtml(r.student1Name)}</strong> (${escapeHtml(r.student1Grade)})`;

    const certBtn = allowCert
      ? `<button type="button" class="btn btn-green btn-sm" onclick="openCertModal('${escapeHtml(r.regId)}')">ดาวน์โหลดเกียรติบัตร</button>`
      : `<span style="font-size:0.8rem; color:var(--text-muted);">รอดำเนินการ</span>`;

    return `
      <tr>
        <td>${renderAwardBadgeHtml(r.award, r.medal)}</td>
        <td><strong>${escapeHtml(r.regId)}</strong></td>
        <td><strong>${escapeHtml(r.schoolName)}</strong></td>
        <td>${names}</td>
        <td>${escapeHtml(r.teacherName || '-')}</td>
        <td>${certBtn}</td>
      </tr>
    `;
  }).join('');
}

function printOfficialResultsSheet() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const logoSrc = s.customLogoData || 'logo.png';

  const buildSection = (level, heading) => {
    const rows = registrations
      .filter(r => r.level === level && (r.award || r.medal))
      .sort((a, b) => (AWARD_ORDER[a.award || ''] ?? 9) - (AWARD_ORDER[b.award || ''] ?? 9));
    if (rows.length === 0) return '';
    return `
      <h3 style="font-size:1rem; margin:1.1rem 0 0.45rem;">${escapeHtml(heading)}</h3>
      <table style="width:100%; border-collapse:collapse; font-size:0.85rem; margin-bottom:1rem;" border="1">
        <thead>
          <tr style="background:#f1f5f9;">
            <th style="padding:7px;">รางวัล</th>
            <th style="padding:7px;">รหัส</th>
            <th style="padding:7px;">สถานศึกษา</th>
            <th style="padding:7px;">ผู้เข้าแข่งขัน</th>
            <th style="padding:7px;">ครูผู้ฝึกสอน</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(r => {
            const hasSecond = r.student2Name && r.student2Name !== '-';
            const nm = hasSecond
              ? `${r.teamName && r.teamName !== '-' ? `ทีม ${escapeHtml(r.teamName)}: ` : ''}${escapeHtml(r.student1Name)}, ${escapeHtml(r.student2Name)}`
              : escapeHtml(r.student1Name);
            const awTxt = [r.award, r.medal ? `(ระดับ${r.medal})` : ''].filter(Boolean).join(' ');
            return `
              <tr>
                <td style="padding:7px; font-weight:700;">${escapeHtml(awTxt)}</td>
                <td style="padding:7px;">${escapeHtml(r.regId)}</td>
                <td style="padding:7px;">${escapeHtml(r.schoolName)}</td>
                <td style="padding:7px;">${nm}</td>
                <td style="padding:7px;">${escapeHtml(r.teacherName || '-')}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  };

  document.getElementById('printSheetArea').innerHTML = `
    <div style="text-align:center; margin-bottom:1rem; font-family:'Sarabun',sans-serif;">
      <img src="${logoSrc}" alt="ตราสัญลักษณ์" style="width:64px; height:64px; object-fit:contain; margin-bottom:0.3rem;" />
      <h2 style="font-size:1.22rem;">ประกาศผลการแข่งขันทักษะวิชาการ กิจกรรมประกวดวาดภาพระบายสี</h2>
      <p style="font-size:0.98rem; font-weight:600;">${escapeHtml(s.eventTitle)} • ${escapeHtml(s.formDocSub)}</p>
      <p style="font-size:0.88rem;">หัวข้อการแข่งขัน: ${escapeHtml(s.topicMain)}</p>
    </div>
    <div style="font-family:'Sarabun',sans-serif;">
      ${buildSection('primary', `ประเภทที่ 1 : ${s.cat1ShortName} (${s.cat1Technique})`)}
      ${buildSection('junior', `ประเภทที่ 2 : ${s.cat2ShortName} (${s.cat2Technique})`)}
    </div>
  `;

  document.body.classList.add('printing-sheet');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-sheet'), 500);
}

/* ==================== 3. E-CERTIFICATE GENERATOR (HIGH-RES CANVAS A4 LANDSCAPE) ==================== */
function handleCertSignatureUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  compressImageFile(file, 450, 'image/png', 0.92, (dataUrl) => {
    appSettings.certSignatureData = dataUrl;
    cachedSigImg = null;
    populateExtendedAdminForms();
    showToast('อัปโหลดรูปลายเซ็นแล้ว กดปุ่ม "บันทึกตั้งค่าเกียรติบัตร" เพื่อยืนยัน');
  });
}

function clearCertSignature() {
  appSettings.certSignatureData = '';
  cachedSigImg = null;
  const inp = document.getElementById('certSigUpload');
  if (inp) inp.value = '';
  populateExtendedAdminForms();
  showToast('ลบรูปลายเซ็นแล้ว');
}

async function saveCertTemplateSettings() {
  appSettings.certPublicDownload = document.getElementById('setCertPublicDownload').value;
  appSettings.certPrefix = document.getElementById('setCertPrefix').value.trim();
  appSettings.certHeaderOrg = document.getElementById('setCertHeaderOrg').value.trim();
  appSettings.certIntroLine = document.getElementById('setCertIntroLine').value.trim();
  appSettings.certEventLine = document.getElementById('setCertEventLine').value.trim();
  appSettings.certDateLine = document.getElementById('setCertDateLine').value.trim();
  appSettings.certSignerName = document.getElementById('setCertSignerName').value.trim();
  appSettings.certSignerTitle = document.getElementById('setCertSignerTitle').value.trim();

  await persistSettingsEverywhere('บันทึกการตั้งค่ารูปแบบเกียรติบัตรเรียบร้อยแล้ว');
  renderPublicLookup();
}

function renderCertAdminTable() {
  const tbody = document.getElementById('certListTbody');
  if (!tbody) return;

  if (registrations.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align:center; padding:2rem; color:var(--text-muted);">
          ยังไม่มีข้อมูลผู้สมัครสำหรับออกเกียรติบัตร
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = [...registrations].reverse().map(r => {
    const hasSecond = r.student2Name && r.student2Name !== '-';
    const names = hasSecond
      ? `<div>1) ${escapeHtml(r.student1Name)}</div>
         <div>2) ${escapeHtml(r.student2Name)}</div>
         <div style="font-size:0.8rem; color:var(--text-muted);">ครูผู้ฝึกสอน: ${escapeHtml(r.teacherName || '-')}</div>`
      : `<div>${escapeHtml(r.student1Name)}</div>
         <div style="font-size:0.8rem; color:var(--text-muted);">ครูผู้ฝึกสอน: ${escapeHtml(r.teacherName || '-')}</div>`;

    return `
      <tr>
        <td><strong>${escapeHtml(r.regId)}</strong></td>
        <td>${escapeHtml(r.schoolName)}</td>
        <td>${names}</td>
        <td>${renderAwardBadgeHtml(r.award || 'เข้าร่วมการแข่งขัน', r.medal)}</td>
        <td>
          <button type="button" class="btn btn-green btn-sm" onclick="openCertModal('${escapeHtml(r.regId)}')">
            เปิด / พิมพ์เกียรติบัตร
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function previewSampleCertificate() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  // อ่านค่าจากช่องกรอกสดๆ เพื่อให้เห็นตัวอย่างก่อนกดบันทึกได้ทันที
  const tempEntry = {
    regId: 'WT-PRI-001',
    level: 'primary',
    levelLabel: s.cat1ShortName,
    colorTechnique: s.cat1Technique,
    schoolName: 'โรงเรียนวชิรธรรมสาธิต',
    teamName: 'เยาวชนศิลป์วชิรธรรม',
    student1Name: 'เด็กหญิงพิมพ์ชนก รักศิลป์',
    student2Name: 'เด็กชายธนกฤต วาดฝัน',
    teacherName: 'นางสาวกมลวรรณ ศิลปะดี',
    award: 'รางวัลชนะเลิศ',
    medal: 'เหรียญทอง'
  };
  openCertModalWithObject(tempEntry);
}

function openCertModal(regId) {
  const entry = registrations.find(r => r.regId === regId);
  if (!entry) return;
  openCertModalWithObject(entry);
}

function openCertModalWithObject(entry) {
  activeCertEntry = entry;
  activeCertRecipientIndex = 0;

  const recipients = buildCertRecipients(entry);
  const tabsDiv = document.getElementById('certRecipientTabs');
  tabsDiv.innerHTML = recipients.map((rec, idx) => `
    <button type="button" class="admin-tab-btn ${idx === 0 ? 'active' : ''}" id="certRecBtn_${idx}" onclick="selectCertRecipient(${idx})">
      ${escapeHtml(rec.tabLabel)}
    </button>
  `).join('');

  document.getElementById('certModal').classList.add('open');
  drawCertificateCanvas(entry, recipients[0]);
}

function closeCertModal() {
  document.getElementById('certModal').classList.remove('open');
}

function selectCertRecipient(idx) {
  if (!activeCertEntry) return;
  activeCertRecipientIndex = idx;
  const recipients = buildCertRecipients(activeCertEntry);
  recipients.forEach((_, i) => {
    const b = document.getElementById(`certRecBtn_${i}`);
    if (b) b.classList.toggle('active', i === idx);
  });
  drawCertificateCanvas(activeCertEntry, recipients[idx]);
}

function buildCertRecipients(entry) {
  const awardText = entry.award || 'เข้าร่วมการแข่งขัน';
  const medalPart = entry.medal ? ` (ระดับ${entry.medal})` : '';
  const levelInfo = `การประกวดวาดภาพระบายสี ${entry.levelLabel || ''} (${entry.colorTechnique || ''})`;
  const studentAchieve = awardText === 'เข้าร่วมการแข่งขัน'
    ? `ได้เข้าร่วมการแข่งขัน${medalPart}`
    : `ได้รับ${awardText}${medalPart}`;

  const list = [
    {
      tabLabel: `1. นักเรียน: ${entry.student1Name}`,
      personName: entry.student1Name,
      schoolLine: entry.schoolName,
      achievementLine: studentAchieve,
      activityLine: levelInfo,
      certCodeSuffix: '-S1'
    }
  ];

  if (entry.student2Name && entry.student2Name !== '-') {
    list.push({
      tabLabel: `2. นักเรียน: ${entry.student2Name}`,
      personName: entry.student2Name,
      schoolLine: entry.schoolName,
      achievementLine: studentAchieve,
      activityLine: levelInfo,
      certCodeSuffix: '-S2'
    });
  }

  if (entry.teacherName && entry.teacherName !== '-') {
    const teacherRole = entry.award && entry.award !== 'เข้าร่วมการแข่งขัน'
      ? `เป็นผู้ฝึกสอนนักเรียนได้รับ${awardText}${medalPart}`
      : 'เป็นผู้ฝึกสอนนักเรียนเข้าร่วมการแข่งขัน';
    list.push({
      tabLabel: `ครูผู้ฝึกสอน: ${entry.teacherName}`,
      personName: entry.teacherName,
      schoolLine: entry.schoolName,
      achievementLine: teacherRole,
      activityLine: levelInfo,
      certCodeSuffix: '-T1'
    });
  }

  return list;
}

function loadImagePromise(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawCertificateCanvas(entry, recipient) {
  const canvas = document.getElementById('certCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;  // 2000
  const H = canvas.height; // 1414

  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  // หากเปิดจากหน้าตั้งค่าเกียรติบัตร ให้นำค่าที่พิมพ์ในฟอร์มมาพรีวิวได้ทันที
  const getLiveOrSaved = (inputId, key) => {
    const el = document.getElementById(inputId);
    return el && el.offsetParent !== null ? el.value.trim() : s[key];
  };

  const certPrefix = getLiveOrSaved('setCertPrefix', 'certPrefix');
  const headerOrg = getLiveOrSaved('setCertHeaderOrg', 'certHeaderOrg');
  const introLine = getLiveOrSaved('setCertIntroLine', 'certIntroLine');
  const eventLine = getLiveOrSaved('setCertEventLine', 'certEventLine');
  const dateLine = getLiveOrSaved('setCertDateLine', 'certDateLine');
  const signerName = getLiveOrSaved('setCertSignerName', 'certSignerName');
  const signerTitle = getLiveOrSaved('setCertSignerTitle', 'certSignerTitle');

  // พื้นหลังสีขาวนวลกระดาษเกียรติบัตร พร้อมภาพศิลปะสีน้ำอ่อนๆ
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#fffefb');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, '#f8fcf9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const bgArtImg = await loadImagePromise(s.customArtBgData || 'art-bg.jpg');
  if (bgArtImg) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.drawImage(bgArtImg, 0, 0, W, H);
    ctx.restore();
  }

  // ลวดลายมุมกรอบแบบสถาบันการศึกษา (เขียวเข้ม - ทองราชพฤกษ์ - ชมพูเลือดหมู)
  ctx.strokeStyle = '#064e3b';
  ctx.lineWidth = 16;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.strokeRect(76, 76, W - 152, H - 152);

  ctx.strokeStyle = '#9d174d';
  ctx.lineWidth = 2;
  ctx.strokeRect(88, 88, W - 176, H - 176);

  // ประดับมุมทั้ง 4 มุม
  const corners = [
    [54, 54, 1, 1],
    [W - 54, 54, -1, 1],
    [54, H - 54, 1, -1],
    [W - 54, H - 54, -1, -1]
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.fillStyle = '#064e3b';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + dx * 110, cy);
    ctx.lineTo(cx, cy + dy * 110);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(cx + dx * 12, cy + dy * 12);
    ctx.lineTo(cx + dx * 68, cy + dy * 12);
    ctx.lineTo(cx + dx * 12, cy + dy * 68);
    ctx.closePath();
    ctx.fill();
  });

  // เลขที่เกียรติบัตร มุมขวาบน
  ctx.fillStyle = '#475569';
  ctx.font = '500 24px "Sarabun", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`เลขที่ ${certPrefix} / ${entry.regId}${recipient.certCodeSuffix}`, W - 125, 138);

  // ตราสัญลักษณ์โรงเรียนกึ่งกลางด้านบน
  const logoSrc = s.customLogoData || 'logo.png';
  const logoImg = await loadImagePromise(logoSrc);
  if (logoImg) {
    const logoSize = 215;
    ctx.drawImage(logoImg, (W - logoSize) / 2, 120, logoSize, logoSize);
  }

  ctx.textAlign = 'center';

  // ชื่อสถานศึกษา
  ctx.fillStyle = '#053b2c';
  ctx.font = '700 54px "Prompt", "Sarabun", sans-serif';
  ctx.fillText(headerOrg, W / 2, 410);

  // ขอมอบเกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า
  ctx.fillStyle = '#334155';
  ctx.font = '500 34px "Sarabun", sans-serif';
  ctx.fillText(introLine, W / 2, 480);

  // ชื่อ-นามสกุลผู้รับเกียรติบัตร
  ctx.fillStyle = '#9d174d';
  ctx.font = '700 66px "Prompt", "Sarabun", sans-serif';
  ctx.fillText(recipient.personName, W / 2, 585);

  // ชื่อโรงเรียนต้นสังกัดของผู้รับ
  ctx.fillStyle = '#1e293b';
  ctx.font = '600 38px "Sarabun", sans-serif';
  ctx.fillText(recipient.schoolLine, W / 2, 655);

  // รางวัลที่ได้รับ
  ctx.fillStyle = '#064e3b';
  ctx.font = '700 46px "Prompt", "Sarabun", sans-serif';
  ctx.fillText(recipient.achievementLine, W / 2, 748);

  // ชื่อกิจกรรมและระดับชั้น
  ctx.fillStyle = '#1e293b';
  ctx.font = '600 36px "Sarabun", sans-serif';
  ctx.fillText(recipient.activityLine, W / 2, 816);

  // หัวข้อการประกวด (เลือกให้ตรงตามระดับชั้นของผู้รับเกียรติบัตร และตัดเครื่องหมายคำพูดซ้ำ)
  let nextY = 880;
  const rawTopic = entry.level === 'junior'
    ? ((s.topicJunior || '').trim() || s.topicMain || '')
    : ((s.topicPrimary || '').trim() || s.topicMain || '');
  const cleanTopic = rawTopic.replace(/^[“"']+|[”"']+$/g, '').trim();
  if (cleanTopic && !cleanTopic.includes('รอประกาศ')) {
    ctx.fillStyle = '#334155';
    ctx.font = '500 33px "Sarabun", sans-serif';
    ctx.fillText(`หัวข้อ “${cleanTopic}”`, W / 2, nextY);
    nextY += 60;
  }

  // เนื่องในงานเปิดบ้านวิชาการ
  ctx.fillStyle = '#1e293b';
  ctx.font = '600 36px "Sarabun", sans-serif';
  ctx.fillText(eventLine, W / 2, nextY);

  // ให้ไว้ ณ วันที่
  ctx.fillStyle = '#475569';
  ctx.font = '500 32px "Sarabun", sans-serif';
  ctx.fillText(dateLine, W / 2, nextY + 62);

  // ลายเซ็นผู้บริหาร
  const sigBaseY = 1220;
  if (s.certSignatureData) {
    const sigImg = await loadImagePromise(s.certSignatureData);
    if (sigImg) {
      const sh = 110;
      const sw = (sigImg.width / sigImg.height) * sh;
      ctx.drawImage(sigImg, (W - sw) / 2, sigBaseY - 105, sw, sh);
    }
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = '600 33px "Sarabun", sans-serif';
  ctx.fillText(signerName, W / 2, sigBaseY + 25);

  ctx.fillStyle = '#334155';
  ctx.font = '600 31px "Sarabun", sans-serif';
  ctx.fillText(signerTitle, W / 2, sigBaseY + 72);
}

function downloadCurrentCertificatePng() {
  const canvas = document.getElementById('certCanvas');
  if (!canvas || !activeCertEntry) return;
  const recipients = buildCertRecipients(activeCertEntry);
  const rec = recipients[activeCertRecipientIndex] || recipients[0];
  const safeName = rec.personName.replace(/\s+/g, '_');

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `เกียรติบัตร_${activeCertEntry.regId}_${safeName}.png`;
  a.click();
  showToast('ดาวน์โหลดไฟล์ภาพเกียรติบัตรความละเอียดสูงเรียบร้อยแล้ว');
}

function printCurrentCertificate() {
  const canvas = document.getElementById('certCanvas');
  if (!canvas) return;
  const dataUrl = canvas.toDataURL('image/png');
  const printArea = document.getElementById('printCertArea');
  printArea.innerHTML = `
    <style>@page { size: A4 landscape; margin: 0; }</style>
    <img src="${dataUrl}" alt="เกียรติบัตร" />
  `;
  document.body.classList.add('printing-cert');
  setTimeout(() => {
    window.print();
    setTimeout(() => document.body.classList.remove('printing-cert'), 500);
  }, 120);
}

/* ==================== 4. POSTER QR CODE WITH SCHOOL CREST & REGULATION PDF ==================== */
async function renderPosterQrCode() {
  const canvas = document.getElementById('qrPosterCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const targetUrl = (document.getElementById('qrTargetUrl')?.value || 'https://art-wts2026.netlify.app').trim();
  const titleTxt = (document.getElementById('qrPosterTitle')?.value || '').trim();
  const subTxt = (document.getElementById('qrPosterSub')?.value || '').trim();

  const W = canvas.width;  // 900
  const H = canvas.height; // 1080

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // แถบหัวป้ายสีเขียวสถาบัน
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, W, 155);
  ctx.fillStyle = '#9d174d';
  ctx.fillRect(0, 155, W, 10);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '700 36px "Prompt", sans-serif';
  ctx.fillText(titleTxt || 'สแกนสมัครประกวดวาดภาพ Open House', W / 2, 78);

  ctx.fillStyle = '#fde68a';
  ctx.font = '500 26px "Prompt", sans-serif';
  ctx.fillText(subTxt || 'โรงเรียนวชิรธรรมสาธิต', W / 2, 124);

  // วาดตัว QR Code ความละเอียดสูง (Error Correction Level H 30% รองรับโลโก้ตรงกลาง 100%)
  const qrSize = 680;
  const qrX = (W - qrSize) / 2;
  const qrY = 215;

  if (typeof qrcode === 'function') {
    const qr = qrcode(0, 'H');
    qr.addData(targetUrl || 'https://art-wts2026.netlify.app');
    qr.make();
    const count = qr.getModuleCount();
    const cell = qrSize / count;

    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(
            Math.floor(qrX + c * cell),
            Math.floor(qrY + r * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }

    // วางตราสัญลักษณ์โรงเรียนตรงกลาง QR Code
    const logoImg = await loadImagePromise(appSettings.customLogoData || 'logo.png');
    if (logoImg) {
      const badgeSize = 148;
      const bx = W / 2 - badgeSize / 2;
      const by = qrY + qrSize / 2 - badgeSize / 2;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(W / 2, qrY + qrSize / 2, badgeSize / 2 + 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.drawImage(logoImg, bx, by, badgeSize, badgeSize);
    }
  } else {
    ctx.fillStyle = '#64748b';
    ctx.font = '500 24px "Sarabun", sans-serif';
    ctx.fillText('กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อโหลดโมดูลสร้าง QR Code', W / 2, qrY + qrSize / 2);
  }

  // URL ด้านล่างป้าย
  ctx.fillStyle = '#064e3b';
  ctx.font = '600 28px "Prompt", sans-serif';
  ctx.fillText(targetUrl.replace(/^https?:\/\//, ''), W / 2, 975);

  ctx.fillStyle = '#64748b';
  ctx.font = '400 22px "Sarabun", sans-serif';
  ctx.fillText('กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต', W / 2, 1022);
}

async function downloadQrImage(mode) {
  await renderPosterQrCode();
  const srcCanvas = document.getElementById('qrPosterCanvas');
  if (!srcCanvas) return;

  if (mode === 'poster') {
    const a = document.createElement('a');
    a.href = srcCanvas.toDataURL('image/png');
    a.download = 'QR_Poster_ประกวดวาดภาพ_วชิรธรรมสาธิต.png';
    a.click();
    showToast('ดาวน์โหลดป้าย QR Code สำหรับโปสเตอร์เรียบร้อยแล้ว');
    return;
  }

  // โหมด clean: ตัดเฉพาะตัว QR Code พื้นขาวพร้อมตราโรงเรียน 760x760
  const out = document.createElement('canvas');
  out.width = 760;
  out.height = 760;
  const octx = out.getContext('2d');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, 760, 760);
  octx.drawImage(srcCanvas, 70, 175, 760, 760, 0, 0, 760, 760);

  const a = document.createElement('a');
  a.href = out.toDataURL('image/png');
  a.download = 'QR_Code_ตราโรงเรียนวชิรธรรมสาธิต.png';
  a.click();
  showToast('ดาวน์โหลดตัว QR Code พร้อมตราโรงเรียนเรียบร้อยแล้ว');
}

/* ==================== REGULATION PDF UPLOAD & DOWNLOAD ==================== */
function updateRegulationPdfButtonsUI() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const hasPdf = Boolean(
    (s.regPdfExternalUrl && s.regPdfExternalUrl.trim()) ||
    (s.regPdfUploadedName && s.regPdfUploadedName.trim())
  );

  const heroBtn = document.getElementById('heroPdfDownloadBtn');
  const rulesBtn = document.getElementById('rulesPdfDownloadBtn');

  if (heroBtn) heroBtn.style.display = hasPdf ? 'inline-flex' : 'none';
  if (rulesBtn) rulesBtn.style.display = hasPdf ? 'inline-flex' : 'none';

  document.querySelectorAll('.js-pdf-btn-label').forEach(el => {
    el.textContent = s.regPdfLabel || 'ดาวน์โหลดหนังสือเชิญ / ระเบียบการ (PDF)';
  });
}

function handleUploadRegulationPdf(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 4.2 * 1024 * 1024) {
    showToast('ไฟล์ PDF ใหญ่เกิน 4 MB กรุณาใช้ลิงก์ Google Drive ในช่องวิธีที่ 2 แทนครับ');
    event.target.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = async (e) => {
    const dataUrl = e.target.result;
    if (isNetlifyCloudActive) {
      showToast('กำลังอัปโหลดไฟล์ PDF ขึ้นระบบคลาวด์...');
      try {
        const res = await fetch('/api/data', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pass': getSessionAdminPass()
          },
          body: JSON.stringify({
            action: 'uploadRegulationPdf',
            file: { name: file.name, type: 'application/pdf', dataUrl }
          })
        });
        const data = await res.json();
        if (!data || !data.ok) {
          showToast('อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่');
          return;
        }
      } catch (err) {
        showToast('เกิดข้อผิดพลาดในการอัปโหลดไฟล์ขึ้นคลาวด์');
        return;
      }
    } else {
      appSettings.regPdfLocalData = dataUrl;
    }

    appSettings.regPdfUploadedName = file.name;
    await persistSettingsEverywhere('อัปโหลดไฟล์ระเบียบการ PDF และเปิดแสดงปุ่มดาวน์โหลดบนหน้าบ้านแล้ว!');
  };
  reader.readAsDataURL(file);
}

async function saveRegulationPdfSettings() {
  appSettings.regPdfLabel = document.getElementById('setRegPdfLabel').value.trim() || DEFAULT_SETTINGS.regPdfLabel;
  appSettings.regPdfExternalUrl = document.getElementById('setRegPdfExternalUrl').value.trim();
  await persistSettingsEverywhere('บันทึกตั้งค่าปุ่มดาวน์โหลดระเบียบการ PDF เรียบร้อยแล้ว');
}

async function removeRegulationPdf() {
  if (!confirm('ต้องการลบไฟล์ระเบียบการ PDF และซ่อนปุ่มดาวน์โหลดออกจากหน้าบ้านใช่หรือไม่?')) return;

  if (isNetlifyCloudActive && appSettings.regPdfUploadedName) {
    try {
      await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': getSessionAdminPass()
        },
        body: JSON.stringify({ action: 'deleteRegulationPdf' })
      });
    } catch (e) {
      console.warn(e);
    }
  }

  appSettings.regPdfUploadedName = '';
  appSettings.regPdfExternalUrl = '';
  appSettings.regPdfLocalData = '';
  const inp = document.getElementById('regPdfFileInput');
  if (inp) inp.value = '';
  await persistSettingsEverywhere('ลบไฟล์และซ่อนปุ่มดาวน์โหลดระเบียบการ PDF เรียบร้อยแล้ว');
}

async function downloadOfficialRegulationPdf() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };

  // หากตั้งลิงก์ภายนอก (เช่น Google Drive) ให้เปิดแท็บใหม่ทันที
  if (s.regPdfExternalUrl && s.regPdfExternalUrl.trim()) {
    window.open(s.regPdfExternalUrl.trim(), '_blank', 'noopener');
    return;
  }

  // หากมีไฟล์ในระบบคลาวด์ Netlify Blobs
  if (isNetlifyCloudActive && s.regPdfUploadedName) {
    showToast('กำลังเตรียมไฟล์เอกสาร PDF...');
    try {
      const res = await fetch('/api/data?action=regulationPdf');
      const data = await res.json();
      if (data && data.ok && data.file && data.file.dataUrl) {
        const a = document.createElement('a');
        a.href = data.file.dataUrl;
        a.download = data.file.name || 'ระเบียบการประกวดวาดภาพ_วชิรธรรมสาธิต.pdf';
        a.click();
        return;
      }
    } catch (e) {
      console.warn(e);
    }
  }

  // กรณีทดสอบในเครื่อง Localhost
  if (s.regPdfLocalData) {
    const a = document.createElement('a');
    a.href = s.regPdfLocalData;
    a.download = s.regPdfUploadedName || 'ระเบียบการประกวดวาดภาพ_วชิรธรรมสาธิต.pdf';
    a.click();
    return;
  }

  showToast('ยังไม่มีไฟล์เอกสารระเบียบการในระบบ');
}
