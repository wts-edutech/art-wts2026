/* ==========================================================================
   ระบบรับสมัครการประกวดวาดภาพระบายสี และระบบจัดการเนื้อหาหน้าเว็บ (Full CMS)
   กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต
   รองรับ: Netlify Cloud (Netlify Blobs อัตโนมัติ), Google Sheets, และ LocalStorage
   ========================================================================== */

const STORAGE_KEYS = {
  SETTINGS: 'wt_openhouse_art_settings_v2',
  LEGACY_SETTINGS: 'wt_openhouse_art_settings_v1',
  REGISTRATIONS: 'wt_openhouse_art_regs_v1',
  ADMIN_SESSION: 'wt_openhouse_art_admin_auth',
  ADMIN_PASS_TOKEN: 'wt_openhouse_art_admin_token'
};

const HARDCODED_GAS_URL = 'https://script.google.com/macros/s/AKfycbxGUKYr8sDPF0i614msNzam_FqAPh-82pulibk0XL5cJ0_mXJU036iITnuyUXdCpT8S/exec';

const DEFAULT_SETTINGS = {
  // หมวดที่ 1: หัวข้อการประกวด สถานะ และตารางกำหนดการ
  topicLabel: 'หัวข้อการประกวด (Competition Theme)',
  topicMain: '“ร้อยใจภักดิ์ รักแม่แห่งแผ่นดิน” / “ศิลป์แห่งแผ่นดิน: สืบสานพระราชปณิธานพระพันปีหลวง”',
  topicPrimary: '“ร้อยใจภักดิ์ รักแม่แห่งแผ่นดิน”',
  topicJunior: '“ศิลป์แห่งแผ่นดิน: สืบสานพระราชปณิธานพระพันปีหลวง”',
  topicSubNote: 'กระดาษวาดเขียน 100 ปอนด์ ขนาด A3 (29.7 × 42.0 ซม.) ประทับตราโรงเรียนวชิรธรรมสาธิต\nโดยทางโรงเรียนจัดเตรียมให้',
  regOpen: 'closed',
  showLookupMenu: 'hide',
  regOpenPolicyVersion: 3,
  scheduleHeading: 'กำหนดการจัดการแข่งขัน',
  deadline: 'วันที่ 6 มกราคม 2570 เวลา 16.00 น.',
  deadlineIso: '2027-01-06T16:00:00+07:00',
  compDate: 'วันจัดงานเปิดบ้านวิชาการ (Open House) โรงเรียนวชิรธรรมสาธิต',
  compTime: 'ลงทะเบียน 07.00 – 08.00 น. | แข่งขัน 09.00 – 12.00 น.',
  venue: 'อาคาร 1 ชั้น 2 (กลุ่มสาระการเรียนรู้ศิลปะ)',
  scheduleNote: 'หมายเหตุ: ผู้เข้าแข่งขันกรุณารายงานตัว ณ จุดลงทะเบียนก่อนเวลาแข่งขัน',

  // หมวดที่ 2: ส่วนหัวเว็บไซต์ โลโก้ และแบนเนอร์หน้าแรก
  topSchool: 'โรงเรียนวชิรธรรมสาธิต',
  topDistrict: 'สำนักงานเขตพื้นที่การศึกษามัธยมศึกษากรุงเทพมหานคร เขต 2',
  navTitle: 'WT Art Contest • Open House',
  navSubtitle: 'กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต กรุงเทพมหานคร',
  customLogoData: '',
  customArtBgData: '',
  artBgSoftness: '0.12',
  openBadgeText: 'เปิดรับสมัครออนไลน์',
  eventTitle: 'WT Art Contest • Open House โรงเรียนวชิรธรรมสาธิต',
  heroKicker: 'ประกาศกลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต',
  heroKickerSub: 'สำนักงานเขตพื้นที่การศึกษามัธยมศึกษากรุงเทพมหานคร เขต 2',
  heroMainTitle: [
    'WT Art Contest',
    'ประกวดวาดภาพระบายสี',
    'Wachirathamsathit Open House'
  ].join('\n'),
  heroSubtitle: 'เชิญชวนนักเรียนระดับชั้น ป.4–ป.6 และ ม.1–ม.3 ร่วมประชันฝีมือทัศนศิลป์และความคิดสร้างสรรค์ ในงานเปิดบ้านวิชาการ โรงเรียนวชิรธรรมสาธิต',

  // หมวดที่ 3: รายละเอียดประเภทการแข่งขันทั้ง 2 ประเภท
  catSecTitle: 'ประเภทและระดับชั้นที่เปิดรับสมัคร',
  catSecDesc: 'แบ่งการแข่งขันออกเป็น 2 ระดับชั้น ตามรูปแบบผู้เข้าแข่งขันและเทคนิคสีที่กำหนด',

  cat1Tag: 'ประเภทการแข่งขันที่ 1 • ระดับประถมศึกษา',
  cat1Title: 'ระดับชั้นประถมศึกษาปีที่ 4 – 6',
  cat1ShortName: 'ระดับประถมศึกษา (ป.4 – ป.6)',
  cat1Subtitle: 'รูปแบบการแข่งขันประเภทคู่ (รับสมัคร 20 ทีม • โรงเรียนละไม่เกิน 3 ทีม)',
  cat1Eligibility: 'นักเรียนที่กำลังศึกษาอยู่ในระดับชั้น ป.4 – ป.6 (คละชั้นปีในทีมได้ • โรงเรียนละไม่เกิน 3 ทีม)',
  cat1Mode: 'team2', // team2 | single1
  cat1FormatText: 'ประเภทคู่ (1 ทีม มีผู้เข้าแข่งขัน 2 คน • รับ 20 ทีม โรงเรียนละไม่เกิน 3 ทีม)',
  cat1Technique: 'สีไม้ หรือ สีชอล์กน้ำมัน',
  cat1PaperSize: 'กระดาษวาดเขียน 100 ปอนด์ ขนาด A3 (29.7 × 42.0 ซม.)',
  cat1Grades: 'ป.4, ป.5, ป.6',

  cat2Tag: 'ประเภทการแข่งขันที่ 2 • ระดับมัธยมศึกษาตอนต้น',
  cat2Title: 'ระดับชั้นมัธยมศึกษาปีที่ 1 – 3',
  cat2ShortName: 'ระดับมัธยมศึกษาตอนต้น (ม.1 – ม.3)',
  cat2Subtitle: 'รูปแบบการแข่งขันประเภทเดี่ยว (รับสมัคร 20 คน • โรงเรียนละไม่เกิน 3 คน)',
  cat2Eligibility: 'นักเรียนที่กำลังศึกษาอยู่ในระดับชั้น ม.1 – ม.3 (โรงเรียนละไม่เกิน 3 คน)',
  cat2Mode: 'single1', // single1 | team2
  cat2FormatText: 'ประเภทเดี่ยว (รับสมัครจำนวน 20 คน • โรงเรียนละไม่เกิน 3 คนเท่านั้น)',
  cat2Technique: 'สีโปสเตอร์ (Poster Color)',
  cat2PaperSize: 'กระดาษวาดเขียน 100 ปอนด์ ขนาด A3 (29.7 × 42.0 ซม.)',
  cat2Grades: 'ม.1, ม.2, ม.3',

  // หมวดที่ 4: ระเบียบการ รางวัล และข้อมูลติดต่อ
  rulesMainTitle: 'ระเบียบการและข้อกำหนดการแข่งขันประกวดวาดภาพระบายสี',
  rulesDeptLabel: 'กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต',
  clause1Title: 'ข้อ 1. คุณสมบัติ วัสดุอุปกรณ์ และขนาดผลงาน',
  clause1Text: [
    'เป็นการแข่งขันวาดภาพระบายสี บนกระดาษวาดเขียน 100 ปอนด์ ขนาด A3 (29.7 × 42.0 ซม.) ซึ่งประทับตราโรงเรียนวชิรธรรมสาธิต โดยทางโรงเรียนจัดเตรียมให้',
    'ระดับประถมศึกษา (ป.4 – ป.6): หัวข้อ “ร้อยใจภักดิ์ รักแม่แห่งแผ่นดิน” แข่งขันประเภทคู่ (1 ทีม มีผู้เข้าแข่งขัน 2 คน) อนุญาตให้ใช้ สีไม้ หรือ สีชอล์กน้ำมัน โดยผู้เข้าแข่งขันนำสี ดินสอ ยางลบ กบเหลา และไม้บรรทัดมาเอง',
    'ระดับมัธยมศึกษาตอนต้น (ม.1 – ม.3): หัวข้อ “ศิลป์แห่งแผ่นดิน: สืบสานพระราชปณิธานพระพันปีหลวง” แข่งขันประเภทเดี่ยว รับสมัครจำนวน 20 คน (โรงเรียนละไม่เกิน 3 คนเท่านั้น) กำหนดให้ใช้สีโปสเตอร์ โดยผู้เข้าแข่งขันนำสี ดินสอ ยางลบ กบเหลา ไม้บรรทัด และอุปกรณ์ระบายสีมาเอง'
  ].join('\n'),
  clause2Title: 'ข้อ 2. ข้อกำหนดและข้อปฏิบัติระหว่างการแข่งขัน',
  rulesText: [
    'สร้างสรรค์ผลงานด้วยตนเองภายในพื้นที่และเวลาที่กำหนดเท่านั้น',
    'ไม่อนุญาตให้ใช้อุปกรณ์อิเล็กทรอนิกส์ (มือถือ/แท็บเล็ต) ดูแบบระหว่างแข่งขัน',
    'ไม่อนุญาตให้ผู้ปกครองหรือครูผู้ควบคุมเข้ามาช่วยร่างภาพหรือให้คำแนะนำใกล้ชิด',
    'เมื่อหมดเวลา ให้หยุดทำทันที และเขียน ชื่อ-สกุล / โรงเรียน / ระดับชั้น / เบอร์โทรศัพท์ติดต่อ ไว้ด้านหลังกระดาษก่อนส่งกรรมการ',
    'ผลการตัดสินของคณะกรรมการถือเป็นที่สิ้นสุด'
  ].join('\n'),
  awardsEnabled: 'hide',
  awardsTitle: 'ข้อ 3. รางวัลและเกียรติบัตรการแข่งขัน',
  awardsText: [
    'รางวัลชนะเลิศ: เกียรติบัตร พร้อมรางวัล (แยกตามระดับชั้น)',
    'รางวัลรองชนะเลิศอันดับ 1 และ อันดับ 2: เกียรติบัตร พร้อมรางวัล',
    'รางวัลชมเชย: เกียรติบัตร',
    'ผู้เข้าร่วมการแข่งขันและครูผู้ฝึกสอนทุกท่านจะได้รับเกียรติบัตรจากทางโรงเรียน'
  ].join('\n'),
  contact: 'กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต | คุณครูสุธิตา ศรียางนอก (0623471192) • คุณครูสีวลี ยืนยาว (0990499597)',

  // หมวดที่ 5: แบบฟอร์มใบสมัคร ประกาศปิดรับสมัคร และส่วนท้ายเว็บ
  formSecTitle: 'แบบฟอร์มใบสมัครเข้าร่วมการแข่งขัน',
  formSecDesc: 'กรุณากรอกข้อมูลด้วยตัวสะกดที่ถูกต้องครบถ้วน เพื่อใช้เป็นข้อมูลทะเบียนผู้เข้าแข่งขันและการจัดทำเกียรติบัตร',
  formDocTitle: 'ใบสมัครการประกวดวาดภาพระบายสี งานเปิดบ้านวิชาการ (Open House)',
  formDocSub: 'กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต',
  requireDoc: 'optional', // optional | required | hidden
  docInstruction: 'แนบไฟล์สำเนาบัตรประจำตัวนักเรียน หรือหนังสือรับรองการเป็นนักเรียนจากสถานศึกษา (สามารถแนบในระบบหรือนำฉบับจริงมายื่นในวันลงทะเบียน)',
  formConfirmNote: 'ข้าพเจ้าขอรับรองว่าข้อมูลข้างต้นเป็นความจริงและผู้สมัครมีคุณสมบัติถูกต้องตามระเบียบการแข่งขัน',
  closedBadgeText: 'ปิดรับสมัครออนไลน์',
  closedTitle: 'ประกาศปิดรับสมัครทางระบบออนไลน์',
  closedDesc: 'สิ้นสุดระยะเวลารับสมัครออนไลน์ (ปิดรับสมัครวันที่ 6 มกราคม 2570 เวลา 16.00 น.) สถานศึกษาที่ลงทะเบียนไว้สามารถตรวจสอบรายชื่อได้ที่เมนูตรวจสอบรายชื่อผู้สมัคร',
  footerTitle: 'กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต',
  footerDesc: '',
  footerSub: 'สำนักงานเขตพื้นที่การศึกษามัธยมศึกษากรุงเทพมหานคร เขต 2',
  footerCredit: 'ผู้พัฒนาออกแบบเว็บ : นางสาวสีวลี ยืนยาว (0990499597)',

  // โควตาการรับสมัคร
  quotaMaxCat1: '20',
  quotaMaxCat2: '20',
  quotaPerSchoolCat1: '3',
  quotaPerSchoolCat2: '3',
  showSeatCounter: 'show',

  // การตัดสินและประกาศผล
  resultsPublished: 'hide',

  // เกียรติบัตรอัตโนมัติ (E-Certificate)
  certPublicDownload: 'disable',
  certPrefix: 'ว.ธ.วิชาการ 2570',
  certHeaderOrg: 'โรงเรียนวชิรธรรมสาธิต',
  certIntroLine: 'ขอมอบเกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า',
  certEventLine: 'เนื่องในงานเปิดบ้านวิชาการ (Wachirathamsathit Open House)',
  certDateLine: 'ให้ไว้ ณ วันที่ ...... เดือน ........................ พุทธศักราช 2570',
  certSignerName: '(....................................................)',
  certSignerTitle: 'ผู้อำนวยการโรงเรียนวชิรธรรมสาธิต',
  certSignatureData: '',

  // ไฟล์ระเบียบการ / หนังสือเชิญ PDF
  regPdfLabel: 'ดาวน์โหลดหนังสือเชิญ / ระเบียบการ (PDF)',
  regPdfExternalUrl: '',
  regPdfUploadedName: '',
  regPdfLocalData: '',

  // ระบบหลังบ้าน
  adminPass: 'wtart2026',
  gasUrl: HARDCODED_GAS_URL
};

let appSettings = loadSettings();
let registrations = loadRegistrations();
let selectedAttachment = null;
let isNetlifyCloudActive = false;

/* ==================== INITIALIZATION & URL ROUTING ==================== */
document.addEventListener('DOMContentLoaded', async () => {
  applySettingsToUI();
  setFormLevel('primary');
  renderPublicLookup();
  handleHashRoute();

  window.addEventListener('hashchange', handleHashRoute);

  // พับหมวด 2-5 เริ่มต้นให้หน้าตั้งค่าดูสะอาดตา เปิดหมวด 1 ไว้พร้อมใช้งานทันที
  ['cmsBox2', 'cmsBox3', 'cmsBox4', 'cmsBox5'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('collapsed');
  });

  await refreshAllData(false);
});

function handleHashRoute() {
  const hash = (window.location.hash || '').replace('#', '').toLowerCase();
  if (hash === 'admin') {
    openAdminView(false);
  } else if (hash === 'lookup') {
    switchView('lookup', false);
  } else if (hash === 'results') {
    switchView('results', false);
  } else if (hash === 'register') {
    switchView('register', false);
  } else if (hash === 'home') {
    switchView('home', false);
  }
}

function toggleCmsBox(boxId) {
  const box = document.getElementById(boxId);
  if (box) box.classList.toggle('collapsed');
}

function jumpToCmsBox(boxId) {
  const box = document.getElementById(boxId);
  if (!box) return;
  box.classList.remove('collapsed');
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function toggleAllCmsBoxes(expand) {
  ['cmsBox1', 'cmsBox2', 'cmsBox3', 'cmsBox4', 'cmsBox5'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('collapsed', !expand);
  });
}

/* ==================== STORAGE & CLOUD SYNC HELPERS ==================== */
function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS) || localStorage.getItem(STORAGE_KEYS.LEGACY_SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    if (!parsed.topicMain || parsed.topicMain.includes('ตั้งค่าหัวข้อได้ที่เมนูผู้ดูแลระบบ') || parsed.topicMain === 'รอประกาศหัวข้อการแข่งขันอย่างเป็นทางการ') {
      parsed.topicMain = DEFAULT_SETTINGS.topicMain;
    }
    if (parsed.cat1Title === 'ระดับชั้นประถมศึกษาปีที่ 3 – 6' || parsed.cat1Grades === 'ป.3, ป.4, ป.5, ป.6') {
      parsed.heroSubtitle = DEFAULT_SETTINGS.heroSubtitle;
      parsed.cat1Title = DEFAULT_SETTINGS.cat1Title;
      parsed.cat1ShortName = DEFAULT_SETTINGS.cat1ShortName;
      parsed.cat1Subtitle = DEFAULT_SETTINGS.cat1Subtitle;
      parsed.cat1Eligibility = DEFAULT_SETTINGS.cat1Eligibility;
      parsed.cat1FormatText = DEFAULT_SETTINGS.cat1FormatText;
      parsed.cat1Technique = DEFAULT_SETTINGS.cat1Technique;
      parsed.cat1PaperSize = DEFAULT_SETTINGS.cat1PaperSize;
      parsed.cat1Grades = DEFAULT_SETTINGS.cat1Grades;
      parsed.cat2PaperSize = DEFAULT_SETTINGS.cat2PaperSize;
      parsed.clause1Title = DEFAULT_SETTINGS.clause1Title;
      parsed.clause1Text = DEFAULT_SETTINGS.clause1Text;
      parsed.clause2Title = DEFAULT_SETTINGS.clause2Title;
      parsed.rulesText = DEFAULT_SETTINGS.rulesText;
    }
    if (!parsed.topicJunior && (parsed.quotaMaxCat2 === '0' || !parsed.quotaMaxCat2)) {
      parsed.topicMain = DEFAULT_SETTINGS.topicMain;
      parsed.topicPrimary = DEFAULT_SETTINGS.topicPrimary;
      parsed.topicJunior = DEFAULT_SETTINGS.topicJunior;
      parsed.topicSubNote = DEFAULT_SETTINGS.topicSubNote;
      parsed.cat2Subtitle = DEFAULT_SETTINGS.cat2Subtitle;
      parsed.cat2Eligibility = DEFAULT_SETTINGS.cat2Eligibility;
      parsed.cat2FormatText = DEFAULT_SETTINGS.cat2FormatText;
      parsed.clause1Text = DEFAULT_SETTINGS.clause1Text;
      parsed.quotaMaxCat2 = DEFAULT_SETTINGS.quotaMaxCat2;
      parsed.quotaPerSchoolCat2 = DEFAULT_SETTINGS.quotaPerSchoolCat2;
    }
    if (parsed.quotaMaxCat1 === '0' || !parsed.quotaMaxCat1) {
      parsed.quotaMaxCat1 = DEFAULT_SETTINGS.quotaMaxCat1;
      parsed.quotaPerSchoolCat1 = DEFAULT_SETTINGS.quotaPerSchoolCat1;
      parsed.cat1Subtitle = DEFAULT_SETTINGS.cat1Subtitle;
      parsed.cat1Eligibility = DEFAULT_SETTINGS.cat1Eligibility;
      parsed.cat1FormatText = DEFAULT_SETTINGS.cat1FormatText;
    }
    if (!parsed.deadline || parsed.deadline.includes('รอประกาศกำหนดวันปิดรับสมัคร') || parsed.deadline === 'วันที่ 8 มกราคม 2570 เวลา 16.00 น.') {
      parsed.deadline = DEFAULT_SETTINGS.deadline;
    }
    if (!parsed.compTime || parsed.compTime.includes('08.30 – 11.30') || parsed.compTime === 'ลงทะเบียน 08.00 น. | แข่งขัน 09.00 – 12.00 น.') {
      parsed.compTime = DEFAULT_SETTINGS.compTime;
    }
    if (!parsed.contact || parsed.contact === 'กลุ่มสาระการเรียนรู้ศิลปะ โรงเรียนวชิรธรรมสาธิต') {
      parsed.contact = DEFAULT_SETTINGS.contact;
    }
    if (!parsed.venue || parsed.venue === 'โรงเรียนวชิรธรรมสาธิต (อาคารกลุ่มสาระการเรียนรู้ศิลปะ)' || parsed.venue === 'โรงเรียนวชิรธรรมสาธิต อาคาร 1 ชั้น 2 (กลุ่มสาระการเรียนรู้ศิลปะ)') {
      parsed.venue = DEFAULT_SETTINGS.venue;
    }
    if (parsed.topicSubNote && parsed.topicSubNote.includes('ประทับตรากลุ่มสาระฯ ศิลปะ')) {
      parsed.topicSubNote = parsed.topicSubNote.replace(/ประทับตรากลุ่มสาระฯ ศิลปะ/g, 'ประทับตราโรงเรียนวชิรธรรมสาธิต');
    }
    if (parsed.clause1Text && parsed.clause1Text.includes('ประทับตรากลุ่มสาระฯ ศิลปะ')) {
      parsed.clause1Text = parsed.clause1Text.replace(/ประทับตรากลุ่มสาระฯ ศิลปะ/g, 'ประทับตราโรงเรียนวชิรธรรมสาธิต');
    }
    if (!parsed.topicSubNote || parsed.topicSubNote === 'กระดาษวาดเขียน 100 ปอนด์ ขนาด A3 (29.7 × 42.0 ซม.) ประทับตรากลุ่มสาระฯ ศิลปะ โดยทางโรงเรียนจัดเตรียมให้') {
      parsed.topicSubNote = DEFAULT_SETTINGS.topicSubNote;
    }
    if (!parsed.deadlineIso || parsed.deadlineIso === '2027-01-08T16:00:00+07:00') {
      parsed.deadlineIso = DEFAULT_SETTINGS.deadlineIso;
    }
    if (parsed.closedDesc && parsed.closedDesc.includes('วันที่ 8 มกราคม 2570')) {
      parsed.closedDesc = DEFAULT_SETTINGS.closedDesc;
    }
    if (parsed.heroMainTitle === 'การแข่งขันทักษะวิชาการ กิจกรรมประกวดวาดภาพระบายสี\nเนื่องในงานเปิดบ้านวิชาการ (Wachirathamsathit Open House)' ||
        parsed.heroMainTitle === 'การแข่งขันทักษะวิชาการ\nกิจกรรมประกวดวาดภาพระบายสี\nเนื่องในงานเปิดบ้านวิชาการ\n(Wachirathamsathit Open House)') {
      parsed.heroMainTitle = DEFAULT_SETTINGS.heroMainTitle;
    }
    if (parsed.navTitle === 'ระบบรับสมัครการประกวดวาดภาพระบายสี งาน Open House') {
      parsed.navTitle = DEFAULT_SETTINGS.navTitle;
    }
    if (parsed.heroSubtitle === 'ขอเชิญสถานศึกษาส่งนักเรียนระดับชั้นประถมศึกษาปีที่ 4–6 และระดับชั้นมัธยมศึกษาปีที่ 1–3 เข้าร่วมการประกวดวาดภาพระบายสี เพื่อส่งเสริมทักษะทางทัศนศิลป์และความคิดสร้างสรรค์ของเยาวชน') {
      parsed.heroSubtitle = DEFAULT_SETTINGS.heroSubtitle;
    }
    if (Number(parsed.regOpenPolicyVersion || 0) < 2) {
      parsed.regOpen = 'closed';
    }
    if (Number(parsed.regOpenPolicyVersion || 0) < 3) {
      parsed.showLookupMenu = 'hide';
      parsed.regOpenPolicyVersion = 3;
    }
    return { ...DEFAULT_SETTINGS, ...parsed, gasUrl: HARDCODED_GAS_URL || parsed.gasUrl || '' };
  } catch (e) {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettingsLocal() {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(appSettings));
  } catch (e) {
    console.warn('Local settings storage quota warning:', e);
  }
}

function loadRegistrations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REGISTRATIONS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveRegistrationsLocal() {
  try {
    localStorage.setItem(STORAGE_KEYS.REGISTRATIONS, JSON.stringify(registrations));
  } catch (err) {
    console.warn('Local registration storage quota warning:', err);
  }
}

function getActiveGasUrl() {
  return (HARDCODED_GAS_URL || appSettings.gasUrl || '').trim();
}

function getSessionAdminPass() {
  return sessionStorage.getItem(STORAGE_KEYS.ADMIN_PASS_TOKEN) || appSettings.adminPass || 'wtart2026';
}

async function refreshAllData(notifyUser = false) {
  // 1. ตรวจสอบฐานข้อมูลคลาวด์ Netlify Blobs (/api/data) ก่อนเป็นอันดับแรก
  try {
    const isAuth = sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === 'true';
    const action = isAuth ? 'adminAll' : 'publicInit';
    const headers = isAuth ? { 'x-admin-pass': getSessionAdminPass() } : {};
    const res = await fetch(`/api/data?action=${action}`, { headers, cache: 'no-store' });

    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data && data.ok && data.cloud === 'netlify-blobs') {
          isNetlifyCloudActive = true;
          if (data.settings && Object.keys(data.settings).length > 0) {
            const incomingSettings = { ...data.settings };
            if (Number(incomingSettings.regOpenPolicyVersion || 0) < 2) {
              incomingSettings.regOpen = 'closed';
            }
            if (Number(incomingSettings.regOpenPolicyVersion || 0) < 3) {
              incomingSettings.showLookupMenu = 'hide';
              incomingSettings.regOpenPolicyVersion = 3;
            }
            if (incomingSettings.navTitle === 'ระบบรับสมัครการประกวดวาดภาพระบายสี งาน Open House') {
              incomingSettings.navTitle = DEFAULT_SETTINGS.navTitle;
            }
            if (incomingSettings.heroMainTitle && incomingSettings.heroMainTitle.startsWith('การแข่งขันทักษะวิชาการ')) {
              incomingSettings.heroMainTitle = DEFAULT_SETTINGS.heroMainTitle;
            }
            appSettings = { ...DEFAULT_SETTINGS, ...appSettings, ...incomingSettings };
            saveSettingsLocal();
          }
          if (Array.isArray(data.registrations)) {
            registrations = data.registrations;
            saveRegistrationsLocal();
          }
          applySettingsToUI();
          setFormLevel(document.getElementById('selectedLevel')?.value || 'primary');
          renderPublicLookup();
          if (isAuth) {
            populateSettingsForm();
            updateAdminStats();
            renderAdminTable();
          }
          if (notifyUser) showToast('ซิงก์ข้อมูลล่าสุดจากระบบคลาวด์เรียบร้อยแล้ว');
          return;
        }
      }
    }
  } catch (err) {
    // หากเปิดในเครื่อง localhost จะไม่มี /api/data ให้ทำงานผ่าน LocalStorage / Google Sheets แทน
    isNetlifyCloudActive = false;
  }

  // 2. หากไม่ได้อยู่บน Netlify Cloud แต่ตั้งค่า Google Sheets ไว้ ให้ซิงก์จาก Google Sheets
  if (getActiveGasUrl()) {
    await syncFromGoogleSheets(notifyUser);
  } else {
    applySettingsToUI();
    if (notifyUser) showToast('อัปเดตข้อมูลในเบราว์เซอร์เรียบร้อยแล้ว');
  }
}

/* ==================== APPLY ALL CMS SETTINGS TO FRONTEND UI ==================== */
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function applySettingsToUI() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };

  // โลโก้ทุกจุดบนเว็บ
  const logoSrc = s.customLogoData || 'logo.png';
  document.querySelectorAll('.js-school-logo').forEach(img => {
    img.src = logoSrc;
  });

  // ภาพงานศิลปะพื้นหลังเว็บ และความอ่อน-เข้ม
  const artBgCss = s.customArtBgData ? `url("${s.customArtBgData}")` : "url('pastel-cream-bg.jpg')";
  document.documentElement.style.setProperty('--art-bg-url', artBgCss);
  document.documentElement.style.setProperty('--art-bg-veil', s.artBgSoftness || '0.12');

  // ส่วนหัวเว็บ & Top bar
  document.title = `${s.navTitle} - ${s.topSchool}`;
  setText('displayTopSchool', s.topSchool);
  setText('displayTopDistrict', s.topDistrict);

  const navTitleEl = document.getElementById('navEventName');
  if (navTitleEl) {
    const t = String(s.navTitle || '');
    const splitToken = t.includes('• Open House')
      ? '• Open House'
      : t.includes('งาน Open House')
        ? 'งาน Open House'
        : t.includes('Open House')
          ? 'Open House'
          : '';
    const splitIdx = splitToken ? t.indexOf(splitToken) : -1;
    if (splitIdx > 0) {
      const firstPart = t.slice(0, splitIdx).trim();
      const secondPart = t.slice(splitIdx).trim();
      navTitleEl.innerHTML = `${escapeHtml(firstPart)} <span class="brand-pink-line">${escapeHtml(secondPart)}</span>`;
    } else {
      navTitleEl.textContent = t;
    }
  }
  setText('navDeptSubtitle', s.navSubtitle);

  // สถานะเปิด/ปิดรับสมัคร (เมื่อปิดจะซ่อนเมนู ปุ่มสมัคร และหน้าฟอร์มรับสมัครทั้งหมดไม่ให้เห็น)
  const isOpen = isRegistrationOpenNow(s);
  const badgeStatus = document.getElementById('badgeStatus');
  const heroRegBtn = document.getElementById('heroRegisterBtn');
  const navRegBtn = document.getElementById('navBtnRegister');
  const cat1Btn = document.getElementById('displayCat1Btn');
  const cat2Btn = document.getElementById('displayCat2Btn');
  const lookupRegBtn = document.getElementById('lookupRegisterBtn');
  const regFormEl = document.getElementById('registrationForm');
  const closedBoxEl = document.getElementById('closedNoticeBox');
  const viewRegEl = document.getElementById('viewRegister');
  const quickToggleBtn = document.getElementById('quickToggleRegBtn');

  if (isOpen) {
    if (badgeStatus) {
      badgeStatus.innerHTML = `<span class="status-dot"></span> ${escapeHtml(s.openBadgeText)}`;
      badgeStatus.className = 'status-tag open';
    }
    if (navRegBtn) navRegBtn.style.display = '';
    if (cat1Btn) cat1Btn.style.display = '';
    if (cat2Btn) cat2Btn.style.display = '';
    if (lookupRegBtn) lookupRegBtn.style.display = '';
    if (regFormEl) regFormEl.style.display = 'block';
    if (closedBoxEl) closedBoxEl.style.display = 'none';
    if (heroRegBtn) heroRegBtn.style.display = 'inline-flex';
    if (quickToggleBtn) {
      quickToggleBtn.textContent = 'ปิดและซ่อนหน้ารับสมัคร';
      quickToggleBtn.className = 'btn btn-sm btn-danger';
    }
  } else {
    if (badgeStatus) {
      badgeStatus.innerHTML = `<span class="status-dot"></span> ${escapeHtml(s.closedBadgeText)}`;
      badgeStatus.className = 'status-tag closed';
    }
    if (navRegBtn) navRegBtn.style.display = 'none';
    if (cat1Btn) cat1Btn.style.display = 'none';
    if (cat2Btn) cat2Btn.style.display = 'none';
    if (lookupRegBtn) lookupRegBtn.style.display = 'none';
    if (regFormEl) regFormEl.style.display = 'none';
    if (closedBoxEl) closedBoxEl.style.display = 'none';
    if (heroRegBtn) heroRegBtn.style.display = 'none';
    if (quickToggleBtn) {
      quickToggleBtn.textContent = 'เปิดหน้ารับสมัคร';
      quickToggleBtn.className = 'btn btn-sm btn-green';
    }
    // หากผู้เข้าชมกำลังอยู่หน้า #register ให้พากลับหน้าแรกทันที
    if (viewRegEl && viewRegEl.classList.contains('active')) {
      switchView('home', true);
    }
  }

  // ซ่อน/แสดงเมนู "ตรวจสอบรายชื่อผู้สมัคร" และ "ประกาศผลรางวัล"
  const showLookup = s.showLookupMenu === 'show';
  const showResultsMenu = s.resultsPublished === 'show';
  const navLookupBtn = document.getElementById('navBtnLookup');
  const navResultsBtn = document.getElementById('navBtnResults');
  const viewLookupEl = document.getElementById('viewLookup');
  const viewResultsEl = document.getElementById('viewResults');
  const quickLookupBtn = document.getElementById('quickToggleLookupBtn');

  if (navLookupBtn) navLookupBtn.style.display = showLookup ? '' : 'none';
  if (quickLookupBtn) {
    quickLookupBtn.textContent = showLookup ? 'ซ่อนเมนูตรวจรายชื่อ' : 'แสดงเมนูตรวจรายชื่อ';
  }
  if (!showLookup && viewLookupEl && viewLookupEl.classList.contains('active')) {
    switchView('home', true);
  }

  if (navResultsBtn) navResultsBtn.style.display = showResultsMenu ? '' : 'none';
  if (!showResultsMenu && viewResultsEl && viewResultsEl.classList.contains('active')) {
    switchView('home', true);
  }

  // Hero Banner (โทนเขียวฟอเรสต์ + ป้ายพู่กันสีชมพูโรส)
  setText('badgeAcademicYear', s.eventTitle);
  setText('displayHeroKicker', s.heroKicker);
  setText('displayHeroKickerSub', s.heroKickerSub);

  const heroTitleEl = document.getElementById('displayHeroMainTitle');
  if (heroTitleEl) {
    const rawLines = String(s.heroMainTitle || '').split('\n').map(l => l.trim()).filter(Boolean);
    if (rawLines.length >= 4) {
      heroTitleEl.innerHTML = `
        <span class="clean-line-green">${escapeHtml(rawLines[0])}</span>
        <span class="clean-line-green">${escapeHtml(rawLines[1])}</span>
        <span class="clean-line-green">${escapeHtml(rawLines[2])}</span>
        <span class="watercolor-pink-brush">${escapeHtml(rawLines.slice(3).join(' '))}</span>
      `;
    } else if (rawLines.length === 3) {
      heroTitleEl.innerHTML = `
        <span class="clean-line-green">${escapeHtml(rawLines[0])}</span>
        <span class="clean-line-green">${escapeHtml(rawLines[1])}</span>
        <span class="watercolor-pink-brush">${escapeHtml(rawLines[2])}</span>
      `;
    } else if (rawLines.length === 2) {
      heroTitleEl.innerHTML = `
        <span class="clean-line-green">${escapeHtml(rawLines[0])}</span>
        <span class="watercolor-pink-brush">${escapeHtml(rawLines[1])}</span>
      `;
    } else {
      heroTitleEl.innerHTML = `<span class="clean-line-green">${escapeHtml(s.heroMainTitle)}</span>`;
    }
  }
  setText('displayHeroSubtitle', s.heroSubtitle);

  // หัวข้อการประกวด
  setText('displayTopicLabel', s.topicLabel);

  const pTopic = (s.topicPrimary || '').trim() || s.topicMain;
  const jTopic = (s.topicJunior || '').trim() || s.topicMain;
  setText('cardTopicPrimary', pTopic);
  setText('cardTopicJunior', jTopic);

  const topicMainEl = document.getElementById('displayTopicMain');
  if (topicMainEl) {
    if ((s.topicPrimary || '').trim() && (s.topicJunior || '').trim() && pTopic !== jTopic) {
      topicMainEl.innerHTML = `
        <div style="font-size:0.92em; line-height:1.42; margin-bottom:0.2rem;"><span style="color:var(--rose-600); font-weight:600;">ป.4–ป.6 :</span> ${escapeHtml(pTopic)}</div>
        <div style="font-size:0.92em; line-height:1.42;"><span style="color:var(--forest-800); font-weight:600;">ม.1–ม.3 :</span> ${escapeHtml(jTopic)}</div>
      `;
    } else {
      topicMainEl.textContent = s.topicMain;
    }
  }

  if ((s.topicSubNote || '').trim()) {
    setText('displayTopicNote', s.topicSubNote.trim());
  } else if (s.topicPrimary || s.topicJunior) {
    setText('displayTopicNote', `${s.cat1ShortName}: ${pTopic} | ${s.cat2ShortName}: ${jTopic}`);
  } else {
    setText(
      'displayTopicNote',
      `${s.cat1ShortName} (${s.cat1Technique} • ${s.cat1PaperSize}) | ${s.cat2ShortName} (${s.cat2Technique} • ${s.cat2PaperSize})`
    );
  }

  // กำหนดการ
  setText('displayScheduleHeading', s.scheduleHeading);
  setText('displayDeadline', s.deadline);
  setText('displayCompDate', s.compDate);
  setText('displayCompTime', s.compTime);
  setText('displayVenue', s.venue);
  const schedNoteEl = document.getElementById('displayScheduleNote');
  if (schedNoteEl) {
    const cleanNote = String(s.scheduleNote || '').replace(/^หมายเหตุ\s*:\s*/i, '');
    schedNoteEl.innerHTML = `<strong>หมายเหตุ :</strong> ${escapeHtml(cleanNote)}`;
  }

  // ประเภทการแข่งขัน 1 & 2
  setText('displayCatSecTitle', s.catSecTitle);
  setText('displayCatSecDesc', s.catSecDesc);

  setText('displayCat1Tag', s.cat1Tag);
  setText('displayCat1Title', s.cat1Title);
  setText('displayCat1Subtitle', s.cat1Subtitle);
  setText('displayCat1Eligibility', s.cat1Eligibility);
  setText('displayCat1Format', s.cat1FormatText);
  setText('displayCat1Technique', s.cat1Technique);
  setText('displayCat1PaperSize', s.cat1PaperSize);
  setText('displayCat1Btn', `เลือกสมัคร ${s.cat1ShortName}`);

  setText('displayCat2Tag', s.cat2Tag);
  setText('displayCat2Title', s.cat2Title);
  setText('displayCat2Subtitle', s.cat2Subtitle);
  setText('displayCat2Eligibility', s.cat2Eligibility);
  setText('displayCat2Format', s.cat2FormatText);
  setText('displayCat2Technique', s.cat2Technique);
  setText('displayCat2PaperSize', s.cat2PaperSize);
  setText('displayCat2Btn', `เลือกสมัคร ${s.cat2ShortName}`);

  // ปุ่มเลือกประเภทในฟอร์มใบสมัคร
  setText('optPrimaryTitle', s.cat1ShortName);
  setText('optPrimaryBadge', s.cat1Mode === 'team2' ? 'ประเภททีมคู่ (2 คน)' : 'ประเภทเดี่ยว (1 คน)');
  setText('optPrimaryMeta', `${s.cat1Technique} • ${s.cat1PaperSize}`);

  setText('optJuniorTitle', s.cat2ShortName);
  setText('optJuniorBadge', s.cat2Mode === 'team2' ? 'ประเภททีมคู่ (2 คน)' : 'ประเภทเดี่ยว (1 คน)');
  setText('optJuniorMeta', `${s.cat2Technique} • ${s.cat2PaperSize}`);

  // ตัวเลือกกรองตารางและป้ายสถิติ
  setText('publicOptPrimary', s.cat1ShortName);
  setText('publicOptJunior', s.cat2ShortName);
  setText('adminOptPrimary', s.cat1ShortName);
  setText('adminOptJunior', s.cat2ShortName);
  setText('statLabelCat1', s.cat1ShortName);
  setText('statLabelCat2', s.cat2ShortName);

  // ระเบียบการ (ข้อ 1, ข้อ 2) + รางวัล + ติดต่อ
  setText('displayRulesMainTitle', s.rulesMainTitle);
  setText('displayRulesDeptLabel', s.rulesDeptLabel);
  setText('displayClause1Title', s.clause1Title);
  setText('displayClause2Title', s.clause2Title);

  const c1Ul = document.getElementById('displayClause1List');
  const c1Lines = (s.clause1Text || '').split('\n').map(x => x.trim()).filter(Boolean);
  if (c1Ul && c1Lines.length > 0) {
    c1Ul.innerHTML = c1Lines.map(line => `<li>${escapeHtml(line)}</li>`).join('');
  }

  const c2Ul = document.getElementById('displayCustomRules');
  const c2Lines = (s.rulesText || '').split('\n').map(x => x.trim()).filter(Boolean);
  if (c2Ul && c2Lines.length > 0) {
    c2Ul.innerHTML = c2Lines.map(line => `<li>${escapeHtml(line)}</li>`).join('');
  }

  const awardsBox = document.getElementById('awardsDisplayBox');
  if (awardsBox) {
    if (s.awardsEnabled === 'show') {
      awardsBox.style.display = 'block';
      setText('displayAwardsTitle', s.awardsTitle);
      const awLines = (s.awardsText || '').split('\n').map(x => x.trim()).filter(Boolean);
      document.getElementById('displayAwardsList').innerHTML = awLines
        .map(line => `<li>${escapeHtml(line)}</li>`)
        .join('');
    } else {
      awardsBox.style.display = 'none';
    }
  }

  setText('displayContactInfo', `ติดต่อสอบถามรายละเอียดเพิ่มเติม: ${s.contact}`);

  // แบบฟอร์มใบสมัคร & ปิดรับสมัคร
  setText('displayFormSecTitle', s.formSecTitle);
  setText('displayFormSecDesc', s.formSecDesc);
  setText('displayFormDocTitle', s.formDocTitle);
  setText('displayFormDocSub', s.formDocSub);
  setText('displayFormConfirmNote', s.formConfirmNote);
  setText('displayClosedTitle', s.closedTitle);
  setText('displayClosedDesc', s.closedDesc);
  setText('slipSubHeader', `${s.eventTitle} • ${s.formDocSub}`);

  const attachSec = document.getElementById('formAttachmentSection');
  const docReqLabel = document.getElementById('docReqLabel');
  if (attachSec && docReqLabel) {
    if (s.requireDoc === 'hidden') {
      attachSec.style.display = 'none';
    } else {
      attachSec.style.display = 'block';
      if (s.requireDoc === 'required') {
        docReqLabel.innerHTML = `${escapeHtml(s.docInstruction)} <strong class="req">(กำหนดให้ต้องแนบไฟล์ประกอบการสมัคร)</strong>`;
      } else {
        docReqLabel.textContent = s.docInstruction;
      }
    }
  }

  // ส่วนท้ายเว็บไซต์ (Footer)
  setText('displayFooterTitle', s.footerTitle);
  setText('displayFooterDesc', s.footerDesc);
  setText('displayFooterSub', s.footerSub);
  setText('displayFooterCredit', s.footerCredit);
  setText('displayFooterCat1', `1. ${s.cat1ShortName} : ${s.cat1FormatText} • ${s.cat1Technique} • ${s.cat1PaperSize}`);
  setText('displayFooterCat2', `2. ${s.cat2ShortName} : ${s.cat2FormatText} • ${s.cat2Technique} • ${s.cat2PaperSize}`);

  // สถานะฐานข้อมูลในหลังบ้าน
  const syncEl = document.getElementById('syncStatusIndicator');
  if (syncEl) {
    if (isNetlifyCloudActive) {
      syncEl.innerHTML =
        'สถานะฐานข้อมูล: <strong style="color:var(--gov-green-800);">เชื่อมต่อระบบคลาวด์ออนไลน์ (Netlify Cloud) อัตโนมัติแล้ว</strong> — ข้อมูลหน้าบ้านและใบสมัครซิงก์ตรงกันทุกเครื่องทันที';
    } else if (getActiveGasUrl()) {
      syncEl.innerHTML =
        'สถานะฐานข้อมูล: <strong style="color:var(--gov-green-800);">เชื่อมต่อฐานข้อมูล Google Sheets เรียบร้อยแล้ว</strong>';
    } else {
      syncEl.textContent =
        'โหมดทดสอบในเครื่อง (Local): เมื่ออัปโหลดขึ้นเว็บ Netlify ระบบจะเชื่อมต่อฐานข้อมูลคลาวด์ออนไลน์ให้อัตโนมัติ';
    }
  }

  if (typeof updateExtendedFeaturesUI === 'function') {
    updateExtendedFeaturesUI();
  }
}

/* ==================== UI & NAVIGATION ==================== */
function switchView(viewName, updateHash = true) {
  document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  if (viewName === 'home') {
    document.getElementById('viewHome').classList.add('active');
    document.getElementById('navBtnHome').classList.add('active');
    if (updateHash) history.replaceState(null, '', '#home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (viewName === 'register') {
    if (!isRegistrationOpenNow()) {
      document.getElementById('viewHome').classList.add('active');
      document.getElementById('navBtnHome').classList.add('active');
      if (updateHash) history.replaceState(null, '', '#home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById('viewRegister').classList.add('active');
    document.getElementById('navBtnRegister').classList.add('active');
    if (updateHash) history.replaceState(null, '', '#register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (viewName === 'lookup') {
    if ((appSettings.showLookupMenu || DEFAULT_SETTINGS.showLookupMenu) !== 'show') {
      document.getElementById('viewHome').classList.add('active');
      document.getElementById('navBtnHome').classList.add('active');
      if (updateHash) history.replaceState(null, '', '#home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById('viewLookup').classList.add('active');
    document.getElementById('navBtnLookup').classList.add('active');
    renderPublicLookup();
    if (updateHash) history.replaceState(null, '', '#lookup');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (viewName === 'results') {
    if ((appSettings.resultsPublished || DEFAULT_SETTINGS.resultsPublished) !== 'show') {
      document.getElementById('viewHome').classList.add('active');
      document.getElementById('navBtnHome').classList.add('active');
      if (updateHash) history.replaceState(null, '', '#home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById('viewResults').classList.add('active');
    document.getElementById('navBtnResults').classList.add('active');
    if (typeof renderPublicResultsView === 'function') renderPublicResultsView();
    if (updateHash) history.replaceState(null, '', '#results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (viewName === 'admin') {
    document.getElementById('viewAdmin').classList.add('active');
    const adminBtn = document.getElementById('navBtnAdmin');
    if (adminBtn) adminBtn.classList.add('active');
    if (updateHash) history.replaceState(null, '', '#admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function goToRegister() {
  if (!isRegistrationOpenNow()) {
    switchView('home', true);
    return;
  }
  switchView('register', true);
}

function selectCategoryAndScroll(level) {
  if (!isRegistrationOpenNow()) {
    switchView('home', true);
    return;
  }
  setFormLevel(level);
  switchView('register', true);
}

async function quickToggleRegistrationOpen() {
  const nextState = appSettings.regOpen === 'open' ? 'closed' : 'open';
  appSettings.regOpen = nextState;
  appSettings.regOpenPolicyVersion = 3;

  const setRegEl = document.getElementById('setRegOpen');
  if (setRegEl) setRegEl.value = nextState;

  const msg =
    nextState === 'open'
      ? 'เปิดระบบรับสมัครแล้ว (แสดงเมนูและหน้าฟอร์มรับสมัครบนหน้าเว็บ)'
      : 'ปิดและซ่อนหน้ารับสมัครแล้ว (ไม่แสดงเมนู ปุ่มสมัคร และแบบฟอร์มบนหน้าเว็บ)';

  if (typeof persistSettingsEverywhere === 'function') {
    await persistSettingsEverywhere(msg);
  } else {
    saveSettingsLocal();
    applySettingsToUI();
    showToast(msg);
  }
}

async function quickToggleLookupMenu() {
  const nextState = appSettings.showLookupMenu === 'show' ? 'hide' : 'show';
  appSettings.showLookupMenu = nextState;
  appSettings.regOpenPolicyVersion = 3;

  const setEl = document.getElementById('setShowLookupMenu');
  if (setEl) setEl.value = nextState;

  const msg =
    nextState === 'show'
      ? 'แสดงเมนู "ตรวจสอบรายชื่อผู้สมัคร" บนหน้าเว็บแล้ว'
      : 'ซ่อนเมนู "ตรวจสอบรายชื่อผู้สมัคร" บนหน้าเว็บแล้ว';

  if (typeof persistSettingsEverywhere === 'function') {
    await persistSettingsEverywhere(msg);
  } else {
    saveSettingsLocal();
    applySettingsToUI();
    showToast(msg);
  }
}

/* ==================== DYNAMIC FORM LEVEL SWITCHING ==================== */
function parseGradesToOptions(gradesStr, fallbackArr) {
  const list = String(gradesStr || '')
    .split(',')
    .map(g => g.trim())
    .filter(Boolean);
  const finalGrades = list.length > 0 ? list : fallbackArr;
  return finalGrades.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
}

function setFormLevel(level) {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  document.getElementById('selectedLevel').value = level;

  const optPrimary = document.getElementById('optPrimary');
  const optJunior = document.getElementById('optJunior');
  const summary = document.getElementById('selectedLevelSummary');
  const teamGroup = document.getElementById('teamNameGroup');
  const teamInput = document.getElementById('teamName');
  const student2Card = document.getElementById('student2Card');
  const s2NameInput = document.getElementById('s2Name');
  const s1Grade = document.getElementById('s1Grade');
  const s2Grade = document.getElementById('s2Grade');
  const s1Prefix = document.getElementById('s1Prefix');
  const student1Heading = document.getElementById('student1Heading');
  const studentSectionTitle = document.getElementById('studentSectionTitle');

  const isCat1 = level === 'primary';
  const mode = isCat1 ? s.cat1Mode : s.cat2Mode;
  const isTeam2 = mode === 'team2';

  optPrimary.className = isCat1 ? 'level-option selected-primary' : 'level-option';
  optJunior.className = !isCat1 ? 'level-option selected-junior' : 'level-option';

  const shortName = isCat1 ? s.cat1ShortName : s.cat2ShortName;
  const formatText = isCat1 ? s.cat1FormatText : s.cat2FormatText;
  const technique = isCat1 ? s.cat1Technique : s.cat2Technique;
  const paper = isCat1 ? s.cat1PaperSize : s.cat2PaperSize;

  summary.innerHTML = `ประเภทที่เลือก: <strong>${escapeHtml(shortName)}</strong> | รูปแบบ: <strong>${escapeHtml(formatText)}</strong> | เทคนิคสี: <strong>${escapeHtml(technique)}</strong> | ขนาด: <strong>${escapeHtml(paper)}</strong>`;

  if (isTeam2) {
    teamGroup.style.display = 'flex';
    teamInput.required = true;
    student2Card.style.display = 'block';
    s2NameInput.required = true;
    student1Heading.textContent = 'ผู้เข้าแข่งขันคนที่ 1';
    studentSectionTitle.textContent = 'ข้อมูลนักเรียนผู้เข้าแข่งขัน (ประเภททีมคู่ จำนวน 2 คน)';
  } else {
    teamGroup.style.display = 'none';
    teamInput.required = false;
    student2Card.style.display = 'none';
    s2NameInput.required = false;
    student1Heading.textContent = 'ข้อมูลผู้เข้าแข่งขัน (ประเภทเดี่ยว)';
    studentSectionTitle.textContent = 'ข้อมูลนักเรียนผู้เข้าแข่งขัน (ประเภทเดี่ยว จำนวน 1 คน)';
  }

  if (isCat1) {
    s1Prefix.innerHTML = `
      <option value="เด็กชาย">เด็กชาย</option>
      <option value="เด็กหญิง">เด็กหญิง</option>
      <option value="นาย">นาย</option>
      <option value="นางสาว">นางสาว</option>
    `;
    const opts = parseGradesToOptions(s.cat1Grades, ['ป.3', 'ป.4', 'ป.5', 'ป.6']);
    s1Grade.innerHTML = opts;
    s2Grade.innerHTML = opts;
  } else {
    s1Prefix.innerHTML = `
      <option value="เด็กชาย">เด็กชาย</option>
      <option value="เด็กหญิง">เด็กหญิง</option>
      <option value="นาย">นาย</option>
      <option value="นางสาว">นางสาว</option>
    `;
    const opts = parseGradesToOptions(s.cat2Grades, ['ม.1', 'ม.2', 'ม.3']);
    s1Grade.innerHTML = opts;
    s2Grade.innerHTML = opts;
  }
}

/* ==================== FILE UPLOAD & CUSTOM LOGO ==================== */
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 4.2 * 1024 * 1024) {
    showToast('ขนาดไฟล์เกิน 4 MB กรุณาเลือกไฟล์ที่มีขนาดไม่เกินกำหนด');
    event.target.value = '';
    return;
  }

  if (file.type.startsWith('image/')) {
    compressImageFile(file, 1200, 'image/jpeg', 0.78, (dataUrl) => {
      selectedAttachment = {
        name: file.name,
        type: 'image/jpeg',
        size: Math.round((dataUrl.length * 3) / 4),
        dataUrl
      };
      updateFilePreviewUI();
    });
  } else {
    const reader = new FileReader();
    reader.onload = (e) => {
      selectedAttachment = {
        name: file.name,
        type: file.type || 'application/pdf',
        size: file.size,
        dataUrl: e.target.result
      };
      updateFilePreviewUI();
    };
    reader.readAsDataURL(file);
  }
}

function handleCustomLogoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  compressImageFile(file, 260, 'image/png', 0.9, (dataUrl) => {
    appSettings.customLogoData = dataUrl;
    applySettingsToUI();
    showToast('เปลี่ยนรูปตราสัญลักษณ์แล้ว (อย่าลืมกดปุ่ม "บันทึกข้อมูลหน้าบ้านทั้งหมด" เพื่อบันทึกถาวร)');
  });
}

function resetCustomLogo() {
  appSettings.customLogoData = '';
  const inp = document.getElementById('cmsLogoUpload');
  if (inp) inp.value = '';
  applySettingsToUI();
  showToast('คืนค่าเป็นตราโรงเรียนวชิรธรรมสาธิตเริ่มต้นแล้ว (กดบันทึกเพื่อยืนยัน)');
}

function handleCustomArtBgUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  compressImageFile(file, 1360, 'image/jpeg', 0.8, (dataUrl) => {
    appSettings.customArtBgData = dataUrl;
    applySettingsToUI();
    showToast('เปลี่ยนภาพงานศิลปะพื้นหลังแล้ว (กดปุ่ม "บันทึกข้อมูลหน้าบ้านทั้งหมด" เพื่อบันทึกถาวร)');
  });
}

function resetCustomArtBg() {
  appSettings.customArtBgData = '';
  const inp = document.getElementById('cmsBgArtUpload');
  if (inp) inp.value = '';
  applySettingsToUI();
  showToast('คืนค่าเป็นภาพงานศิลปะสีน้ำ-ดอกราชพฤกษ์เริ่มต้นแล้ว (กดบันทึกเพื่อยืนยัน)');
}

function compressImageFile(file, maxDim, outMime, quality, callback) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      callback(canvas.toDataURL(outMime, quality));
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function updateFilePreviewUI() {
  const box = document.getElementById('filePreviewBox');
  const label = document.getElementById('filePreviewName');
  if (selectedAttachment) {
    const kb = Math.max(1, Math.round(selectedAttachment.size / 1024));
    label.textContent = `ไฟล์แนบ: ${selectedAttachment.name} (${kb} KB)`;
    box.style.display = 'flex';
  } else {
    box.style.display = 'none';
  }
}

function clearSelectedFile() {
  selectedAttachment = null;
  document.getElementById('docFile').value = '';
  updateFilePreviewUI();
}

/* ==================== FORM SUBMISSION ==================== */
function generateRegId(level) {
  const prefix = level === 'primary' ? 'WT-PRI-' : 'WT-JHS-';
  const existingNums = registrations
    .filter(r => r.regId && r.regId.startsWith(prefix))
    .map(r => parseInt(r.regId.replace(prefix, ''), 10))
    .filter(n => !isNaN(n));
  const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1;
  return prefix + String(nextNum).padStart(3, '0');
}

function isRegistrationOpenNow(settingsObj) {
  const s = settingsObj || { ...DEFAULT_SETTINGS, ...appSettings };
  if (s.regOpen === 'closed') return false;
  const iso = (s.deadlineIso || '').trim();
  if (iso) {
    const cutoff = Date.parse(iso);
    if (!isNaN(cutoff) && Date.now() >= cutoff) return false;
  }
  return true;
}

async function handleRegistrationSubmit(event) {
  event.preventDefault();
  const s = { ...DEFAULT_SETTINGS, ...appSettings };

  if (!isRegistrationOpenNow(s)) {
    applySettingsToUI();
    showToast('ขณะนี้สิ้นสุดระยะเวลารับสมัครแล้ว (ปิดรับสมัครวันที่ 6 มกราคม 2570 เวลา 16.00 น.)');
    return;
  }

  if (s.requireDoc === 'required' && !selectedAttachment) {
    showToast('กรุณาแนบไฟล์เอกสารหลักฐานประกอบการสมัคร');
    return;
  }

  const level = document.getElementById('selectedLevel').value;
  const schoolNameInput = document.getElementById('schoolName').value.trim();

  if (typeof checkClientSideQuota === 'function') {
    const quotaErr = checkClientSideQuota(level, schoolNameInput);
    if (quotaErr) {
      showToast(quotaErr);
      return;
    }
  }

  const isCat1 = level === 'primary';
  const isTeam2 = (isCat1 ? s.cat1Mode : s.cat2Mode) === 'team2';

  const s1FullName = `${document.getElementById('s1Prefix').value}${document.getElementById('s1Name').value.trim()}`;
  const s1Grade = document.getElementById('s1Grade').value;

  let s2FullName = '-';
  let s2Grade = '-';
  if (isTeam2) {
    s2FullName = `${document.getElementById('s2Prefix').value}${document.getElementById('s2Name').value.trim()}`;
    s2Grade = document.getElementById('s2Grade').value;
  }

  const newEntry = {
    regId: generateRegId(level),
    createdAt: new Date().toISOString(),
    level,
    levelLabel: isCat1 ? s.cat1ShortName : s.cat2ShortName,
    formatLabel: isCat1 ? s.cat1FormatText : s.cat2FormatText,
    colorTechnique: isCat1 ? s.cat1Technique : s.cat2Technique,
    paperSize: isCat1 ? s.cat1PaperSize : s.cat2PaperSize,
    schoolName: document.getElementById('schoolName').value.trim(),
    schoolAffiliation: document.getElementById('schoolAffiliation').value,
    schoolProvince: document.getElementById('schoolProvince').value.trim(),
    teamName: isTeam2 ? document.getElementById('teamName').value.trim() : '-',
    student1Name: s1FullName,
    student1Grade: s1Grade,
    student2Name: s2FullName,
    student2Grade: s2Grade,
    teacherName: document.getElementById('teacherName').value.trim(),
    teacherPhone: document.getElementById('teacherPhone').value.trim(),
    teacherLine: document.getElementById('teacherLine').value.trim() || '-',
    teacherEmail: document.getElementById('teacherEmail').value.trim() || '-',
    remark: (document.getElementById('remarkNote')?.value || '').trim() || '-',
    status: 'pending',
    attachmentName: selectedAttachment ? selectedAttachment.name : '',
    attachmentType: selectedAttachment ? selectedAttachment.type : '',
    attachmentData: selectedAttachment ? selectedAttachment.dataUrl : '',
    attachmentDriveUrl: '',
    fileKey: ''
  };

  const submitBtn = document.getElementById('submitRegBtn');
  const origBtnText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = 'กำลังบันทึกข้อมูลใบสมัคร...';

  // 1. บันทึกขึ้น Netlify Cloud (หากออนไลน์อยู่บน Netlify)
  if (isNetlifyCloudActive) {
    try {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', payload: newEntry })
      });
      const data = await res.json();
      if (!res.ok || (data && data.ok === false)) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origBtnText;
        showToast(data?.error || 'ไม่สามารถลงทะเบียนได้ กรุณาตรวจสอบโควตาการรับสมัคร');
        return;
      }
      if (data && data.ok) {
        if (data.regId) newEntry.regId = data.regId;
        if (data.fileKey) {
          newEntry.fileKey = data.fileKey;
          newEntry.attachmentData = '';
        }
      }
    } catch (err) {
      console.warn('Netlify Cloud save warning:', err);
    }
  }

  // 2. สำรองส่งไปยัง Google Sheets (หากตั้งค่า URL ไว้ด้วย)
  const gasUrl = getActiveGasUrl();
  if (gasUrl) {
    try {
      const res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'register', payload: newEntry })
      });
      const data = await res.json();
      if (data && data.ok) {
        if (!isNetlifyCloudActive && data.regId) newEntry.regId = data.regId;
        if (data.driveUrl) {
          newEntry.attachmentDriveUrl = data.driveUrl;
          newEntry.attachmentData = '';
        }
      }
    } catch (err) {
      console.warn('Google Sheets sync warning:', err);
    }
  }

  registrations.unshift(newEntry);
  saveRegistrationsLocal();

  submitBtn.disabled = false;
  submitBtn.innerHTML = origBtnText;

  document.getElementById('registrationForm').reset();
  clearSelectedFile();
  setFormLevel(level);
  renderPublicLookup();
  if (typeof updateExtendedFeaturesUI === 'function') updateExtendedFeaturesUI();

  openSlipModal(newEntry);
  showToast('บันทึกใบสมัครเข้าสู่ระบบเรียบร้อยแล้ว');
}

/* ==================== OFFICIAL REGISTRATION SLIP MODAL ==================== */
function openSlipModal(entry) {
  document.getElementById('slipRegId').textContent = entry.regId;
  const hasSecondStudent = entry.student2Name && entry.student2Name !== '-';
  const studentsHtml = hasSecondStudent
    ? `1. ${escapeHtml(entry.student1Name)} (ชั้น ${escapeHtml(entry.student1Grade)})<br/>2. ${escapeHtml(entry.student2Name)} (ชั้น ${escapeHtml(entry.student2Grade)})`
    : `${escapeHtml(entry.student1Name)} (ชั้น ${escapeHtml(entry.student1Grade)})`;

  const topicText = entry.level === 'primary'
    ? ((appSettings.topicPrimary || '').trim() || appSettings.topicMain)
    : ((appSettings.topicJunior || '').trim() || appSettings.topicMain);

  document.getElementById('slipDetailsGrid').innerHTML = `
    <div>
      <strong>ระดับชั้นและประเภทการแข่งขัน</strong>
      ${escapeHtml(entry.levelLabel)} • ${escapeHtml(entry.formatLabel)}
    </div>
    <div>
      <strong>เทคนิคสี และขนาดผลงาน</strong>
      ${escapeHtml(entry.colorTechnique)} • ${escapeHtml(entry.paperSize)}
    </div>
    <div>
      <strong>สถานศึกษาต้นสังกัด</strong>
      ${escapeHtml(entry.schoolName)} (${escapeHtml(entry.schoolProvince)})
    </div>
    <div>
      <strong>ชื่อทีมผู้เข้าแข่งขัน</strong>
      ${escapeHtml(entry.teamName || '-')}
    </div>
    <div style="grid-column: 1 / -1;">
      <strong>รายชื่อผู้เข้าแข่งขัน</strong>
      ${studentsHtml}
    </div>
    <div>
      <strong>ครูผู้ฝึกสอน / ผู้ประสานงาน</strong>
      ${escapeHtml(entry.teacherName || '-')}
    </div>
    <div>
      <strong>หัวข้อการแข่งขัน</strong>
      ${escapeHtml(topicText)}
    </div>
  `;

  document.getElementById('slipModal').classList.add('open');
}

function closeSlipModal() {
  document.getElementById('slipModal').classList.remove('open');
}

function printSlip() {
  document.body.classList.add('printing-slip');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-slip'), 500);
}

/* ==================== PUBLIC LOOKUP (PDPA SAFE) ==================== */
function renderPublicLookup() {
  const tbody = document.getElementById('publicLookupTbody');
  if (!tbody) return;

  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const allowPublicCert = s.certPublicDownload === 'enable';
  const certHead = document.getElementById('publicCertColHead');
  if (certHead) certHead.style.display = allowPublicCert ? '' : 'none';

  const q = (document.getElementById('publicSearchInput')?.value || '').trim().toLowerCase();
  const filterLevel = document.getElementById('publicFilterLevel')?.value || 'all';

  const filtered = registrations.filter(r => {
    if (filterLevel !== 'all' && r.level !== filterLevel) return false;
    if (!q) return true;
    const hay = [r.regId, r.schoolName, r.teamName, r.student1Name, r.student2Name]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="${allowPublicCert ? 6 : 5}" style="text-align:center; padding:2.2rem; color:var(--text-muted);">
          ${registrations.length === 0 ? 'ยังไม่มีข้อมูลการลงทะเบียนในระบบ' : 'ไม่พบข้อมูลผู้สมัครที่ตรงกับคำค้นหา'}
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const levelTag = r.level === 'primary'
      ? `<span class="formal-tag pink">${escapeHtml(r.levelLabel || s.cat1ShortName)}</span>`
      : `<span class="formal-tag green">${escapeHtml(r.levelLabel || s.cat2ShortName)}</span>`;

    const hasSecond = r.student2Name && r.student2Name !== '-';
    const contestantHtml = hasSecond
      ? `${r.teamName && r.teamName !== '-' ? `<div><strong>ทีม: ${escapeHtml(r.teamName)}</strong></div>` : ''}
         <div style="font-size:0.86rem; color:var(--text-secondary);">1. ${escapeHtml(r.student1Name)} (${escapeHtml(r.student1Grade)})<br/>2. ${escapeHtml(r.student2Name)} (${escapeHtml(r.student2Grade)})</div>`
      : `<div><strong>${escapeHtml(r.student1Name)}</strong> (${escapeHtml(r.student1Grade)})</div>`;

    let certTd = '';
    if (allowPublicCert) {
      if (r.status === 'approved' || r.award) {
        certTd = `<td><button type="button" class="btn btn-green btn-sm" onclick="openCertModal('${escapeHtml(r.regId)}')">ดาวน์โหลดเกียรติบัตร</button></td>`;
      } else {
        certTd = `<td><span style="font-size:0.8rem; color:var(--text-muted);">รอยืนยันสิทธิ์</span></td>`;
      }
    }

    return `
      <tr>
        <td><strong>${escapeHtml(r.regId)}</strong></td>
        <td>${levelTag}<div style="font-size:0.78rem; color:var(--text-muted); margin-top:2px;">${escapeHtml(r.colorTechnique || '')}</div></td>
        <td>
          <strong>${escapeHtml(r.schoolName)}</strong>
          <div style="font-size:0.82rem; color:var(--text-muted);">${escapeHtml(r.schoolAffiliation || '')} • ${escapeHtml(r.schoolProvince || '')}</div>
        </td>
        <td>${contestantHtml}</td>
        <td>${renderStatusBadge(r.status)}</td>
        ${certTd}
      </tr>
    `;
  }).join('');
}

function renderStatusBadge(status) {
  if (status === 'approved') {
    return '<span class="status-badge status-approved">ยืนยันสิทธิ์แล้ว</span>';
  }
  if (status === 'issue') {
    return '<span class="status-badge status-issue">รอตรวจสอบเอกสารเพิ่มเติม</span>';
  }
  return '<span class="status-badge status-pending">อยู่ระหว่างตรวจสอบ</span>';
}

/* ==================== ADMIN AUTH & DASHBOARD ==================== */
function openAdminView(updateHash = true) {
  switchView('admin', updateHash);
  const isAuth = sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === 'true';
  if (isAuth) {
    showAdminDashboard();
  } else {
    document.getElementById('adminLoginBox').style.display = 'block';
    document.getElementById('adminDashboardBox').style.display = 'none';
  }
}

async function handleAdminLogin(event) {
  event.preventDefault();
  const pass = document.getElementById('adminPassInput').value;
  const btn = document.getElementById('adminLoginSubmitBtn');
  if (btn) btn.disabled = true;

  let authed = false;
  if (isNetlifyCloudActive) {
    try {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', password: pass })
      });
      const data = await res.json();
      authed = Boolean(data && data.ok);
    } catch (e) {
      authed = pass === appSettings.adminPass;
    }
  } else {
    authed = pass === appSettings.adminPass;
  }

  if (btn) btn.disabled = false;

  if (authed) {
    sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, 'true');
    sessionStorage.setItem(STORAGE_KEYS.ADMIN_PASS_TOKEN, pass);
    document.getElementById('adminPassInput').value = '';
    await refreshAllData(false);
    showAdminDashboard();
    showToast('เข้าสู่ระบบเจ้าหน้าที่เรียบร้อยแล้ว');
  } else {
    showToast('รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
  }
}

function adminLogout() {
  sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
  sessionStorage.removeItem(STORAGE_KEYS.ADMIN_PASS_TOKEN);
  document.getElementById('adminLoginBox').style.display = 'block';
  document.getElementById('adminDashboardBox').style.display = 'none';
}

function showAdminDashboard() {
  document.getElementById('adminLoginBox').style.display = 'none';
  document.getElementById('adminDashboardBox').style.display = 'block';
  populateSettingsForm();
  updateAdminStats();
  renderAdminTable();
}

function switchAdminTab(tab) {
  const map = {
    list: ['adminTabList', 'tabBtnList'],
    judging: ['adminTabJudging', 'tabBtnJudging'],
    cert: ['adminTabCert', 'tabBtnCert'],
    settings: ['adminTabSettings', 'tabBtnSettings'],
    qrpdf: ['adminTabQrPdf', 'tabBtnQrPdf'],
    cloud: ['adminTabCloud', 'tabBtnCloud']
  };
  Object.entries(map).forEach(([key, [panelId, btnId]]) => {
    const panel = document.getElementById(panelId);
    const btn = document.getElementById(btnId);
    if (panel) panel.style.display = key === tab ? 'block' : 'none';
    if (btn) btn.classList.toggle('active', key === tab);
  });

  if (tab === 'judging' && typeof renderJudgingTable === 'function') renderJudgingTable();
  if (tab === 'cert' && typeof renderCertAdminTable === 'function') renderCertAdminTable();
  if (tab === 'qrpdf' && typeof renderPosterQrCode === 'function') renderPosterQrCode();
}

function updateAdminStats() {
  const primaryList = registrations.filter(r => r.level === 'primary');
  const juniorList = registrations.filter(r => r.level === 'junior');
  const uniqueSchools = new Set(
    registrations.map(r => (r.schoolName || '').trim().toLowerCase()).filter(Boolean)
  );

  const cat1People = primaryList.reduce(
    (sum, r) => sum + (r.student2Name && r.student2Name !== '-' ? 2 : 1),
    0
  );
  const cat2People = juniorList.reduce(
    (sum, r) => sum + (r.student2Name && r.student2Name !== '-' ? 2 : 1),
    0
  );

  document.getElementById('statTotal').textContent = `${registrations.length} รายการ`;
  document.getElementById('statPrimary').textContent =
    appSettings.cat1Mode === 'team2'
      ? `${primaryList.length} ทีม (${cat1People} คน)`
      : `${cat1People} คน`;
  document.getElementById('statJunior').textContent =
    appSettings.cat2Mode === 'team2'
      ? `${juniorList.length} ทีม (${cat2People} คน)`
      : `${cat2People} คน`;
  document.getElementById('statSchools').textContent = `${uniqueSchools.size} แห่ง`;
}

function renderAdminTable() {
  const tbody = document.getElementById('adminTableTbody');
  if (!tbody) return;

  const q = (document.getElementById('adminSearchInput')?.value || '').trim().toLowerCase();
  const filterLevel = document.getElementById('adminFilterLevel')?.value || 'all';

  const filtered = registrations.filter(r => {
    if (filterLevel !== 'all' && r.level !== filterLevel) return false;
    if (!q) return true;
    const hay = [
      r.regId,
      r.schoolName,
      r.schoolProvince,
      r.teamName,
      r.student1Name,
      r.student2Name,
      r.teacherName,
      r.teacherPhone
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding:2.2rem; color:var(--text-muted);">
          ยังไม่มีข้อมูลผู้สมัครในรายการ (สามารถคลิกปุ่ม "เพิ่มข้อมูลจำลองสำหรับทดสอบ" เพื่อทดสอบระบบตารางและการส่งออกไฟล์ Excel)
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const levelTag = r.level === 'primary'
      ? `<span class="formal-tag pink">${escapeHtml(r.levelLabel || 'ประเภทที่ 1')}</span>`
      : `<span class="formal-tag green">${escapeHtml(r.levelLabel || 'ประเภทที่ 2')}</span>`;

    const hasSecond = r.student2Name && r.student2Name !== '-';
    const students = hasSecond
      ? `${r.teamName && r.teamName !== '-' ? `<div><strong>ทีม: ${escapeHtml(r.teamName)}</strong></div>` : ''}
         <div style="font-size:0.84rem;">1. ${escapeHtml(r.student1Name)} (${escapeHtml(r.student1Grade)})</div>
         <div style="font-size:0.84rem;">2. ${escapeHtml(r.student2Name)} (${escapeHtml(r.student2Grade)})</div>`
      : `<div><strong>${escapeHtml(r.student1Name)}</strong> (${escapeHtml(r.student1Grade)})</div>`;

    let docCell = '<span style="color:var(--text-muted); font-size:0.82rem;">ไม่ได้แนบไฟล์</span>';
    if (r.attachmentDriveUrl) {
      docCell = `<a href="${escapeHtml(r.attachmentDriveUrl)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">เปิดไฟล์ Drive</a>`;
    } else if (r.fileKey || r.attachmentData) {
      docCell = `<button type="button" class="btn btn-sm btn-outline" onclick="viewAttachment('${escapeHtml(r.regId)}')">ดูเอกสาร</button>`;
    }

    return `
      <tr>
        <td>
          <strong>${escapeHtml(r.regId)}</strong>
          <div style="font-size:0.76rem; color:var(--text-muted);">${formatThaiDate(r.createdAt)}</div>
        </td>
        <td>${levelTag}</td>
        <td>
          <strong>${escapeHtml(r.schoolName)}</strong>
          <div style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(r.schoolAffiliation || '')} • ${escapeHtml(r.schoolProvince || '')}</div>
        </td>
        <td>${students}</td>
        <td>
          <div><strong>${escapeHtml(r.teacherName || '-')}</strong></div>
          <div style="font-size:0.83rem;">โทร. ${escapeHtml(r.teacherPhone || '-')}</div>
          <div style="font-size:0.78rem; color:var(--text-muted);">Line: ${escapeHtml(r.teacherLine || '-')}</div>
        </td>
        <td>${docCell}</td>
        <td>
          <select class="form-control" style="padding:0.35rem 0.5rem; font-size:0.83rem; min-width:145px;" onchange="updateRegStatus('${escapeHtml(r.regId)}', this.value)">
            <option value="pending" ${r.status === 'pending' ? 'selected' : ''}>อยู่ระหว่างตรวจสอบ</option>
            <option value="approved" ${r.status === 'approved' ? 'selected' : ''}>ยืนยันสิทธิ์แล้ว</option>
            <option value="issue" ${r.status === 'issue' ? 'selected' : ''}>แก้ไขเอกสารเพิ่มเติม</option>
          </select>
        </td>
        <td>
          <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-outline" onclick="openEditRegModal('${escapeHtml(r.regId)}')">แก้ไข</button>
            <button type="button" class="btn btn-sm btn-outline" onclick="openCertModal('${escapeHtml(r.regId)}')">เกียรติบัตร</button>
            <button type="button" class="btn btn-sm btn-outline" onclick="previewSlipById('${escapeHtml(r.regId)}')">ใบยืนยัน</button>
            <button type="button" class="btn btn-sm btn-danger" onclick="deleteRegById('${escapeHtml(r.regId)}')">ลบ</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* ==================== EDIT APPLICANT RECORD (ADMIN) ==================== */
function openEditRegModal(regId) {
  const item = registrations.find(r => r.regId === regId);
  if (!item) return;

  document.getElementById('editRegModalTitle').textContent = `แก้ไขข้อมูลผู้สมัคร รหัสทะเบียน ${item.regId}`;
  document.getElementById('editRegId').value = item.regId;
  document.getElementById('editSchoolName').value = item.schoolName || '';
  document.getElementById('editSchoolAffiliation').value = item.schoolAffiliation || '';
  document.getElementById('editSchoolProvince').value = item.schoolProvince || '';
  document.getElementById('editTeamName').value = item.teamName || '-';
  document.getElementById('editS1Name').value = item.student1Name || '';
  document.getElementById('editS1Grade').value = item.student1Grade || '';
  document.getElementById('editS2Name').value = item.student2Name || '-';
  document.getElementById('editS2Grade').value = item.student2Grade || '-';
  document.getElementById('editTeacherName').value = item.teacherName || '';
  document.getElementById('editTeacherPhone').value = item.teacherPhone || '';
  document.getElementById('editTeacherLine').value = item.teacherLine || '-';
  document.getElementById('editTeacherEmail').value = item.teacherEmail || '-';
  document.getElementById('editRemark').value = item.remark || '-';

  document.getElementById('editRegModal').classList.add('open');
}

function closeEditRegModal() {
  document.getElementById('editRegModal').classList.remove('open');
}

async function saveEditedRegistration(event) {
  event.preventDefault();
  const regId = document.getElementById('editRegId').value;
  const item = registrations.find(r => r.regId === regId);
  if (!item) return;

  item.schoolName = document.getElementById('editSchoolName').value.trim();
  item.schoolAffiliation = document.getElementById('editSchoolAffiliation').value.trim();
  item.schoolProvince = document.getElementById('editSchoolProvince').value.trim();
  item.teamName = document.getElementById('editTeamName').value.trim() || '-';
  item.student1Name = document.getElementById('editS1Name').value.trim();
  item.student1Grade = document.getElementById('editS1Grade').value.trim();
  item.student2Name = document.getElementById('editS2Name').value.trim() || '-';
  item.student2Grade = document.getElementById('editS2Grade').value.trim() || '-';
  item.teacherName = document.getElementById('editTeacherName').value.trim();
  item.teacherPhone = document.getElementById('editTeacherPhone').value.trim();
  item.teacherLine = document.getElementById('editTeacherLine').value.trim() || '-';
  item.teacherEmail = document.getElementById('editTeacherEmail').value.trim() || '-';
  item.remark = document.getElementById('editRemark').value.trim() || '-';

  saveRegistrationsLocal();
  updateAdminStats();
  renderAdminTable();
  renderPublicLookup();
  closeEditRegModal();

  if (isNetlifyCloudActive) {
    try {
      await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': getSessionAdminPass()
        },
        body: JSON.stringify({ action: 'updateRegistration', payload: item })
      });
    } catch (e) {
      console.warn('Cloud update warning:', e);
    }
  }

  showToast(`บันทึกการแก้ไขข้อมูล ${regId} เรียบร้อยแล้ว`);
}

async function updateRegStatus(regId, newStatus) {
  const item = registrations.find(r => r.regId === regId);
  if (!item) return;
  item.status = newStatus;
  saveRegistrationsLocal();
  renderPublicLookup();
  showToast(`บันทึกสถานะทะเบียน ${regId} เรียบร้อยแล้ว`);

  if (isNetlifyCloudActive) {
    try {
      await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': getSessionAdminPass()
        },
        body: JSON.stringify({ action: 'updateStatus', regId, status: newStatus })
      });
    } catch (e) {
      console.warn(e);
    }
  }

  const gasUrl = getActiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'updateStatus', regId, status: newStatus })
      });
    } catch (e) {
      console.warn(e);
    }
  }
}

function previewSlipById(regId) {
  const item = registrations.find(r => r.regId === regId);
  if (item) openSlipModal(item);
}

async function deleteRegById(regId) {
  if (!confirm(`ยืนยันการลบข้อมูลใบสมัครรหัสทะเบียน ${regId} ใช่หรือไม่?`)) return;
  registrations = registrations.filter(r => r.regId !== regId);
  saveRegistrationsLocal();
  updateAdminStats();
  renderAdminTable();
  renderPublicLookup();
  showToast(`ลบข้อมูลรหัส ${regId} เรียบร้อยแล้ว`);

  if (isNetlifyCloudActive) {
    try {
      await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': getSessionAdminPass()
        },
        body: JSON.stringify({ action: 'deleteReg', regId })
      });
    } catch (e) {
      console.warn(e);
    }
  }

  const gasUrl = getActiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'deleteReg', regId })
      });
    } catch (e) {
      console.warn(e);
    }
  }
}

async function viewAttachment(regId) {
  const item = registrations.find(r => r.regId === regId);
  if (!item) return;

  let dataUrl = item.attachmentData || '';
  let mimeType = item.attachmentType || '';
  let fileName = item.attachmentName || `${item.regId}_document`;

  const body = document.getElementById('docModalBody');
  document.getElementById('docModalTitle').textContent = `เอกสารหลักฐาน: ${item.regId} (${fileName})`;

  if (!dataUrl && item.fileKey && isNetlifyCloudActive) {
    body.innerHTML = '<p style="padding:2rem;">กำลังโหลดเอกสารจากระบบคลาวด์...</p>';
    document.getElementById('docModal').classList.add('open');
    try {
      const res = await fetch(`/api/data?action=file&key=${encodeURIComponent(item.fileKey)}`, {
        headers: { 'x-admin-pass': getSessionAdminPass() }
      });
      const data = await res.json();
      if (data && data.ok && data.file) {
        dataUrl = data.file.dataUrl;
        mimeType = data.file.type || mimeType;
        fileName = data.file.name || fileName;
      }
    } catch (e) {
      body.innerHTML = '<p style="padding:2rem; color:#991b1b;">ไม่สามารถโหลดไฟล์เอกสารได้</p>';
      return;
    }
  }

  if (!dataUrl) return;

  if (mimeType.startsWith('image/')) {
    body.innerHTML = `
      <img src="${dataUrl}" alt="เอกสารหลักฐาน" style="max-width:100%; max-height:65vh; border:1px solid var(--border-default);" />
      <div style="margin-top:1rem;">
        <a href="${dataUrl}" download="${escapeHtml(fileName)}" class="btn btn-green btn-sm">ดาวน์โหลดไฟล์เอกสาร</a>
      </div>
    `;
  } else {
    body.innerHTML = `
      <iframe src="${dataUrl}" style="width:100%; height:62vh; border:1px solid var(--border-default);"></iframe>
      <div style="margin-top:1rem;">
        <a href="${dataUrl}" download="${escapeHtml(fileName)}" class="btn btn-green btn-sm">ดาวน์โหลดไฟล์ PDF</a>
      </div>
    `;
  }

  document.getElementById('docModal').classList.add('open');
}

function closeDocModal() {
  document.getElementById('docModal').classList.remove('open');
}

/* ==================== FULL CMS SETTINGS FORM BINDINGS ==================== */
const CMS_FIELD_MAP = {
  setTopicLabel: 'topicLabel',
  setRegOpen: 'regOpen',
  setShowLookupMenu: 'showLookupMenu',
  setTopicMain: 'topicMain',
  setTopicPrimary: 'topicPrimary',
  setTopicJunior: 'topicJunior',
  setTopicSubNote: 'topicSubNote',
  setScheduleHeading: 'scheduleHeading',
  setDeadline: 'deadline',
  setCompDate: 'compDate',
  setCompTime: 'compTime',
  setVenue: 'venue',
  setScheduleNote: 'scheduleNote',
  setQuotaMaxCat1: 'quotaMaxCat1',
  setQuotaMaxCat2: 'quotaMaxCat2',
  setQuotaPerSchoolCat1: 'quotaPerSchoolCat1',
  setQuotaPerSchoolCat2: 'quotaPerSchoolCat2',
  setShowSeatCounter: 'showSeatCounter',

  setTopSchool: 'topSchool',
  setTopDistrict: 'topDistrict',
  setNavTitle: 'navTitle',
  setNavSubtitle: 'navSubtitle',
  setArtBgSoftness: 'artBgSoftness',
  setOpenBadgeText: 'openBadgeText',
  setEventTitle: 'eventTitle',
  setHeroKicker: 'heroKicker',
  setHeroKickerSub: 'heroKickerSub',
  setHeroMainTitle: 'heroMainTitle',
  setHeroSubtitle: 'heroSubtitle',

  setCatSecTitle: 'catSecTitle',
  setCatSecDesc: 'catSecDesc',
  setCat1Tag: 'cat1Tag',
  setCat1Title: 'cat1Title',
  setCat1ShortName: 'cat1ShortName',
  setCat1Subtitle: 'cat1Subtitle',
  setCat1Eligibility: 'cat1Eligibility',
  setCat1Mode: 'cat1Mode',
  setCat1FormatText: 'cat1FormatText',
  setCat1Technique: 'cat1Technique',
  setCat1PaperSize: 'cat1PaperSize',
  setCat1Grades: 'cat1Grades',

  setCat2Tag: 'cat2Tag',
  setCat2Title: 'cat2Title',
  setCat2ShortName: 'cat2ShortName',
  setCat2Subtitle: 'cat2Subtitle',
  setCat2Eligibility: 'cat2Eligibility',
  setCat2Mode: 'cat2Mode',
  setCat2FormatText: 'cat2FormatText',
  setCat2Technique: 'cat2Technique',
  setCat2PaperSize: 'cat2PaperSize',
  setCat2Grades: 'cat2Grades',

  setRulesMainTitle: 'rulesMainTitle',
  setRulesDeptLabel: 'rulesDeptLabel',
  setClause1Title: 'clause1Title',
  setClause1Text: 'clause1Text',
  setClause2Title: 'clause2Title',
  setRulesText: 'rulesText',
  setAwardsEnabled: 'awardsEnabled',
  setAwardsTitle: 'awardsTitle',
  setAwardsText: 'awardsText',
  setContact: 'contact',

  setFormSecTitle: 'formSecTitle',
  setFormSecDesc: 'formSecDesc',
  setFormDocTitle: 'formDocTitle',
  setFormDocSub: 'formDocSub',
  setRequireDoc: 'requireDoc',
  setDocInstruction: 'docInstruction',
  setFormConfirmNote: 'formConfirmNote',
  setClosedBadgeText: 'closedBadgeText',
  setClosedTitle: 'closedTitle',
  setClosedDesc: 'closedDesc',
  setFooterTitle: 'footerTitle',
  setFooterDesc: 'footerDesc',
  setFooterSub: 'footerSub',
  setFooterCredit: 'footerCredit'
};

function populateSettingsForm() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  Object.entries(CMS_FIELD_MAP).forEach(([inputId, key]) => {
    const el = document.getElementById(inputId);
    if (el) el.value = s[key] ?? '';
  });
  const gasEl = document.getElementById('setGasUrl');
  if (gasEl) gasEl.value = s.gasUrl || '';
}

async function saveEventSettings(event) {
  event.preventDefault();

  Object.entries(CMS_FIELD_MAP).forEach(([inputId, key]) => {
    const el = document.getElementById(inputId);
    if (el) appSettings[key] = el.value.trim();
  });
  appSettings.regOpenPolicyVersion = 3;

  const newPass = (document.getElementById('setNewAdminPass')?.value || '').trim();
  const currentAdminPass = getSessionAdminPass();
  if (newPass) {
    if (newPass.length < 4) {
      showToast('รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร');
      return;
    }
    appSettings.adminPass = newPass;
  }

  const saveBtn = document.getElementById('saveCmsBtn');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'กำลังบันทึกขึ้นหน้าเว็บ...';
  }

  saveSettingsLocal();
  applySettingsToUI();
  setFormLevel(document.getElementById('selectedLevel')?.value || 'primary');
  updateAdminStats();
  renderAdminTable();
  renderPublicLookup();

  const publicSettings = { ...appSettings };
  delete publicSettings.adminPass;
  delete publicSettings.gasUrl;

  if (isNetlifyCloudActive) {
    try {
      const res = await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': currentAdminPass
        },
        body: JSON.stringify({
          action: 'saveSettings',
          settings: publicSettings,
          newAdminPass: newPass || ''
        })
      });
      const data = await res.json();
      if (data && data.ok && newPass) {
        sessionStorage.setItem(STORAGE_KEYS.ADMIN_PASS_TOKEN, newPass);
        document.getElementById('setNewAdminPass').value = '';
      }
    } catch (e) {
      console.warn('Netlify Cloud CMS save warning:', e);
    }
  } else if (newPass) {
    sessionStorage.setItem(STORAGE_KEYS.ADMIN_PASS_TOKEN, newPass);
    document.getElementById('setNewAdminPass').value = '';
  }

  const gasUrl = getActiveGasUrl();
  if (gasUrl) {
    try {
      await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'saveSettings', settings: publicSettings })
      });
    } catch (e) {
      console.warn('Google Sheets settings sync warning:', e);
    }
  }

  if (saveBtn) {
    saveBtn.disabled = false;
    saveBtn.textContent = 'บันทึกข้อมูลหน้าบ้านทั้งหมด';
  }
  showToast('บันทึกข้อมูลหน้าบ้านทั้งหมดเรียบร้อยแล้ว!');
}

async function resetSettingsToDefault() {
  if (!confirm('ต้องการคืนค่าข้อความหน้าบ้านทั้งหมดกลับเป็นค่าเริ่มต้นของโรงเรียนวชิรธรรมสาธิตใช่หรือไม่? (รายชื่อผู้สมัครจะไม่ถูกลบ)')) {
    return;
  }
  const keepPass = appSettings.adminPass;
  const keepGas = appSettings.gasUrl;
  appSettings = { ...DEFAULT_SETTINGS, adminPass: keepPass, gasUrl: keepGas };
  populateSettingsForm();
  saveSettingsLocal();
  applySettingsToUI();
  setFormLevel('primary');

  if (isNetlifyCloudActive) {
    const publicSettings = { ...appSettings };
    delete publicSettings.adminPass;
    delete publicSettings.gasUrl;
    await fetch('/api/data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pass': getSessionAdminPass()
      },
      body: JSON.stringify({ action: 'saveSettings', settings: publicSettings })
    });
  }

  showToast('คืนค่าข้อความเริ่มต้นทั้งหมดเรียบร้อยแล้ว');
}

async function saveGasUrl() {
  appSettings.gasUrl = document.getElementById('setGasUrl').value.trim();
  saveSettingsLocal();
  applySettingsToUI();
  if (appSettings.gasUrl) {
    await syncFromGoogleSheets(true);
  } else {
    showToast('บันทึกการตั้งค่าแล้ว');
  }
}

async function syncFromGoogleSheets(notifyUser = false) {
  const gasUrl = getActiveGasUrl();
  if (!gasUrl) {
    if (notifyUser) showToast('กรุณาระบุ Google Apps Script URL ก่อน');
    return;
  }

  try {
    if (notifyUser) showToast('กำลังดึงข้อมูลจาก Google Sheets...');
    const res = await fetch(`${gasUrl}?action=getAll`);
    const data = await res.json();
    if (data && data.ok) {
      if (data.settings && Object.keys(data.settings).length > 0) {
        const incomingSettings = { ...data.settings };
        if (Number(incomingSettings.regOpenPolicyVersion || 0) < 2) {
          incomingSettings.regOpen = 'closed';
        }
        if (Number(incomingSettings.regOpenPolicyVersion || 0) < 3) {
          incomingSettings.showLookupMenu = 'hide';
          incomingSettings.regOpenPolicyVersion = 3;
        }
        if (incomingSettings.navTitle === 'ระบบรับสมัครการประกวดวาดภาพระบายสี งาน Open House') {
          incomingSettings.navTitle = DEFAULT_SETTINGS.navTitle;
        }
        if (incomingSettings.heroMainTitle && incomingSettings.heroMainTitle.startsWith('การแข่งขันทักษะวิชาการ')) {
          incomingSettings.heroMainTitle = DEFAULT_SETTINGS.heroMainTitle;
        }
        appSettings = { ...appSettings, ...incomingSettings };
        saveSettingsLocal();
        applySettingsToUI();
      }
      if (!isNetlifyCloudActive && Array.isArray(data.registrations)) {
        registrations = data.registrations;
        saveRegistrationsLocal();
        renderPublicLookup();
        if (sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION) === 'true') {
          updateAdminStats();
          renderAdminTable();
        }
      }
      if (notifyUser) showToast('ดึงข้อมูลจาก Google Sheets สำเร็จ');
    }
  } catch (err) {
    if (notifyUser) showToast('ไม่สามารถเชื่อมต่อ Google Sheets ได้ กรุณาตรวจสอบ URL');
  }
}

async function clearAllRegistrationsData() {
  if (!confirm('ยืนยันการล้างข้อมูลใบสมัครทั้งหมดใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้')) return;

  if (isNetlifyCloudActive) {
    try {
      await fetch('/api/data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pass': getSessionAdminPass()
        },
        body: JSON.stringify({ action: 'clearAll' })
      });
    } catch (e) {
      console.warn(e);
    }
  }

  registrations = [];
  saveRegistrationsLocal();
  updateAdminStats();
  renderAdminTable();
  renderPublicLookup();
  showToast('ล้างข้อมูลใบสมัครทั้งหมดเรียบร้อยแล้ว');
}

/* ==================== EXPORT EXCEL (.XLSX) & CSV & PRINT SHEET ==================== */
function mapRowForExport(r, idx) {
  const statusMap = {
    pending: 'อยู่ระหว่างตรวจสอบ',
    approved: 'ยืนยันสิทธิ์แล้ว',
    issue: 'รอแก้ไขเอกสาร'
  };
  return {
    'ลำดับ': idx + 1,
    'รหัสทะเบียน': r.regId,
    'วันที่บันทึกสมัคร': formatThaiDate(r.createdAt),
    'ระดับชั้น': r.levelLabel,
    'ประเภทการแข่งขัน': r.formatLabel,
    'เทคนิคสี': r.colorTechnique,
    'ขนาดกระดาษ': r.paperSize,
    'สถานศึกษาต้นสังกัด': r.schoolName,
    'หน่วยงานต้นสังกัด': r.schoolAffiliation,
    'จังหวัด/เขต': r.schoolProvince,
    'ชื่อทีม': r.teamName,
    'ชื่อ-นามสกุล ผู้เข้าแข่งขันคนที่ 1': r.student1Name,
    'ชั้นเรียนคนที่ 1': r.student1Grade,
    'ชื่อ-นามสกุล ผู้เข้าแข่งขันคนที่ 2': r.student2Name,
    'ชั้นเรียนคนที่ 2': r.student2Grade,
    'ครูผู้ฝึกสอน': r.teacherName,
    'หมายเลขโทรศัพท์': r.teacherPhone,
    'Line ID': r.teacherLine,
    'อีเมล': r.teacherEmail,
    'หมายเหตุ': r.remark,
    'คะแนนรวม (100)': r.totalScore ?? '-',
    'รางวัลที่ได้รับ': r.award || '-',
    'ระดับเหรียญ': r.medal || '-',
    'สถานะการตรวจสอบ': statusMap[r.status] || r.status,
    'เอกสารหลักฐาน': r.attachmentDriveUrl || (r.attachmentName ? `แนบไฟล์ในระบบ (${r.attachmentName})` : '-')
  };
}

function exportToExcel() {
  if (registrations.length === 0) {
    showToast('ยังไม่มีข้อมูลผู้สมัครสำหรับส่งออกไฟล์ Excel');
    return;
  }

  const sorted = [...registrations].reverse();
  const primaryRows = sorted.filter(r => r.level === 'primary').map(mapRowForExport);
  const juniorRows = sorted.filter(r => r.level === 'junior').map(mapRowForExport);
  const allRows = sorted.map(mapRowForExport);

  if (typeof XLSX !== 'undefined') {
    const wb = XLSX.utils.book_new();
    const wsAll = XLSX.utils.json_to_sheet(allRows);
    XLSX.utils.book_append_sheet(wb, wsAll, 'ทะเบียนรวมทั้งหมด');

    if (primaryRows.length > 0) {
      const wsPri = XLSX.utils.json_to_sheet(primaryRows);
      XLSX.utils.book_append_sheet(wb, wsPri, 'ประเภทที่1_ประถม');
    }
    if (juniorRows.length > 0) {
      const wsJun = XLSX.utils.json_to_sheet(juniorRows);
      XLSX.utils.book_append_sheet(wb, wsJun, 'ประเภทที่2_มัธยม');
    }

    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `ทะเบียนผู้สมัครวาดภาพ_OpenHouse_วชิรธรรมสาธิต_${dateStr}.xlsx`);
    showToast('ดาวน์โหลดไฟล์ Excel (.xlsx) เรียบร้อยแล้ว');
  } else {
    exportToCSV();
  }
}

function exportToCSV() {
  if (registrations.length === 0) {
    showToast('ยังไม่มีข้อมูลผู้สมัครสำหรับส่งออกไฟล์ CSV');
    return;
  }
  const sorted = [...registrations].reverse().map(mapRowForExport);
  const headers = Object.keys(sorted[0]);
  const csvLines = [
    headers.join(','),
    ...sorted.map(row =>
      headers.map(h => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
    )
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ทะเบียนผู้สมัครวาดภาพ_วชิรธรรมสาธิต_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('ดาวน์โหลดไฟล์ CSV เรียบร้อยแล้ว');
}

function printAttendanceSheet() {
  if (registrations.length === 0) {
    showToast('ยังไม่มีรายชื่อผู้สมัครสำหรับพิมพ์ใบลงทะเบียน');
    return;
  }

  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const filterLevel = document.getElementById('adminFilterLevel')?.value || 'all';
  const sorted = [...registrations]
    .reverse()
    .filter(r => filterLevel === 'all' || r.level === filterLevel);

  const titleSuffix = filterLevel === 'primary'
    ? `${s.cat1ShortName} (${s.cat1FormatText} • ${s.cat1Technique} • ${s.cat1PaperSize})`
    : filterLevel === 'junior'
      ? `${s.cat2ShortName} (${s.cat2FormatText} • ${s.cat2Technique} • ${s.cat2PaperSize})`
      : `รวมทุกประเภทการแข่งขัน (${s.cat1ShortName} และ ${s.cat2ShortName})`;

  const rowsHtml = sorted.map((r, i) => {
    const hasSecond = r.student2Name && r.student2Name !== '-';
    const names = hasSecond
      ? `${r.teamName && r.teamName !== '-' ? `<strong>ทีม: ${escapeHtml(r.teamName)}</strong><br/>` : ''}1. ${escapeHtml(r.student1Name)} (${escapeHtml(r.student1Grade)})<br/>2. ${escapeHtml(r.student2Name)} (${escapeHtml(r.student2Grade)})`
      : `${escapeHtml(r.student1Name)} (${escapeHtml(r.student1Grade)})`;

    return `
      <tr>
        <td style="text-align:center; padding:7px;">${i + 1}</td>
        <td style="padding:7px;">${escapeHtml(r.regId)}</td>
        <td style="padding:7px;">${escapeHtml(r.schoolName)}</td>
        <td style="padding:7px;">${names}</td>
        <td style="padding:7px;">${escapeHtml(r.teacherName || '-')}<br/><small>โทร. ${escapeHtml(r.teacherPhone || '-')}</small></td>
        <td style="width:145px; padding:7px;"></td>
      </tr>
    `;
  }).join('');

  const logoSrc = s.customLogoData || 'logo.png';

  document.getElementById('printSheetArea').innerHTML = `
    <div style="text-align:center; margin-bottom:1.1rem; font-family:'Sarabun',sans-serif;">
      <img src="${logoSrc}" alt="ตราสัญลักษณ์" style="width:64px; height:64px; object-fit:contain; margin-bottom:0.35rem;" />
      <h2 style="font-size:1.2rem; margin-bottom:0.2rem;">บัญชีลงทะเบียนรายงานตัวผู้เข้าแข่งขันประกวดวาดภาพระบายสี</h2>
      <p style="font-size:1rem; font-weight:600;">${escapeHtml(s.eventTitle)} • ${escapeHtml(s.formDocSub)}</p>
      <p style="font-size:0.92rem; margin-top:0.2rem;">${escapeHtml(titleSuffix)}</p>
      <p style="font-size:0.86rem; color:#334155;">หัวข้อการแข่งขัน: ${escapeHtml(s.topicMain)} | วันที่แข่งขัน: ${escapeHtml(s.compDate)}</p>
    </div>
    <table style="width:100%; border-collapse:collapse; font-size:0.86rem; font-family:'Sarabun',sans-serif;" border="1">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="padding:8px; text-align:center;">ลำดับ</th>
          <th style="padding:8px;">รหัสทะเบียน</th>
          <th style="padding:8px;">สถานศึกษา</th>
          <th style="padding:8px;">ชื่อทีม / รายชื่อผู้เข้าแข่งขัน</th>
          <th style="padding:8px;">ครูผู้ฝึกสอน</th>
          <th style="padding:8px; text-align:center;">ลายมือชื่อรายงานตัว</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  document.body.classList.add('printing-sheet');
  window.print();
  setTimeout(() => document.body.classList.remove('printing-sheet'), 500);
}

/* ==================== SAMPLE DEMO DATA FOR TESTING ==================== */
async function addSampleData() {
  const s = { ...DEFAULT_SETTINGS, ...appSettings };
  const demoPrimary = {
    regId: generateRegId('primary'),
    createdAt: new Date().toISOString(),
    level: 'primary',
    levelLabel: s.cat1ShortName,
    formatLabel: s.cat1FormatText,
    colorTechnique: s.cat1Technique,
    paperSize: s.cat1PaperSize,
    schoolName: 'โรงเรียนวัดวชิรธรรมสาธิต',
    schoolAffiliation: 'กทม.',
    schoolProvince: 'กรุงเทพมหานคร',
    teamName: 'เยาวชนศิลป์พระโขนง',
    student1Name: 'เด็กหญิงพิมพ์ชนก รักศิลป์',
    student1Grade: 'ป.5',
    student2Name: 'เด็กชายธนกฤต วาดฝัน',
    student2Grade: 'ป.6',
    teacherName: 'นางสาวกมลวรรณ ศิลปะดี',
    teacherPhone: '089-123-4567',
    teacherLine: 'kru_art01',
    teacherEmail: 'kamonwan@school.ac.th',
    remark: 'ข้อมูลจำลองเพื่อการทดสอบระบบ',
    status: 'approved',
    attachmentName: '',
    attachmentType: '',
    attachmentData: '',
    attachmentDriveUrl: ''
  };

  const demoJunior = {
    regId: generateRegId('junior'),
    createdAt: new Date().toISOString(),
    level: 'junior',
    levelLabel: s.cat2ShortName,
    formatLabel: s.cat2FormatText,
    colorTechnique: s.cat2Technique,
    paperSize: s.cat2PaperSize,
    schoolName: 'โรงเรียนวชิรธรรมสาธิต',
    schoolAffiliation: 'สพฐ.',
    schoolProvince: 'กรุงเทพมหานคร',
    teamName: '-',
    student1Name: 'นายภูริภัทร สร้างสรรค์',
    student1Grade: 'ม.3',
    student2Name: '-',
    student2Grade: '-',
    teacherName: 'นายวิศรุต จิตรกร',
    teacherPhone: '081-987-6543',
    teacherLine: 'wisarut_art',
    teacherEmail: 'wisarut@wt.ac.th',
    remark: 'ข้อมูลจำลองเพื่อการทดสอบระบบ',
    status: 'pending',
    attachmentName: '',
    attachmentType: '',
    attachmentData: '',
    attachmentDriveUrl: ''
  };

  if (isNetlifyCloudActive) {
    try {
      const r1 = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', payload: demoPrimary })
      });
      const d1 = await r1.json();
      if (d1?.regId) demoPrimary.regId = d1.regId;

      const r2 = await fetch('/api/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'register', payload: demoJunior })
      });
      const d2 = await r2.json();
      if (d2?.regId) demoJunior.regId = d2.regId;
    } catch (e) {
      console.warn(e);
    }
  }

  registrations.unshift(demoPrimary);
  registrations.unshift(demoJunior);

  saveRegistrationsLocal();
  updateAdminStats();
  renderAdminTable();
  renderPublicLookup();
  showToast('เพิ่มข้อมูลจำลองสำหรับทดสอบระบบเรียบร้อยแล้ว');
}

/* ==================== UTILITIES ==================== */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatThaiDate(isoStr) {
  if (!isoStr) return '-';
  try {
    const d = new Date(isoStr);
    return d.toLocaleDateString('th-TH', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return isoStr;
  }
}

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById('toastMsg');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
}
