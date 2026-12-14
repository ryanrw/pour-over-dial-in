import { createContext, useContext, type ReactNode } from 'react'
import type { BrewStyle, FlavorNote, Flaw, JarKey, LevelKey, Liking, ScoreKey } from './types'

export type Lang = 'en' | 'th'

export const LANGS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'th', label: 'ไทย' },
]

export const en = {
  appName: 'Pour-over Dial-in',
  tagline: 'Log every brew and change one variable at a time until you nail the cup.',
  welcomeStart: 'Start with the coffee you’re about to brew.',
  startDialIn: 'Start dialing in',
  haveBackup: 'Have a backup file? Import it',
  invalidFile: 'Invalid file',

  coffees: 'Coffees',
  newCoffee: 'New coffee',
  editCoffee: 'Edit coffee',
  deleteCoffee: 'Delete coffee',
  confirmDeleteCoffee: (coffee: string, n: number) =>
    `Delete "${coffee}" and all ${n} ${n === 1 ? 'note' : 'notes'}?`,
  brews: (n: number) => `${n} ${n === 1 ? 'brew' : 'brews'}`,
  storageNote: 'Data stays on this device · back it up to a file',
  storageNoteCloud: 'Saved to your account · you can still export a backup file',
  confirmImport: (sessions: number, drips: number) =>
    `Import ${sessions} coffees / ${drips} notes? Your current data will be replaced.`,
  addToHome: 'Add to Home Screen',
  close: 'Close',
  save: 'Save',
  edit: 'Edit',
  delete: 'Delete',
  language: 'Language',

  coffeeName: 'Other name · optional',
  coffeeNamePlaceholder: 'e.g. Akagera Red Bourbon',
  coffeeNameHint: 'Leave empty to name it after origin and farm',
  origin: 'Origin',
  originPlaceholder: 'e.g. Rwanda',
  farm: 'Farm',
  farmPlaceholder: 'e.g. West Akagera',
  variety: 'Variety',
  varietyPlaceholder: 'e.g. Red Bourbon',
  process: 'Process',
  processPlaceholder: 'e.g. Natural',
  setupSection: 'Brewing setup',
  addPhoto: 'Add a photo of the bag',
  optional: 'Optional',
  changePhoto: 'Change',
  removePhoto: 'Remove',
  photoFailed: 'Couldn’t read that photo. Try another one.',
  dripper: 'Dripper',
  dripperPlaceholder: 'e.g. V60 02',
  grinder: 'Grinder',
  grinderPlaceholder: 'e.g. Comandante C40',
  waterTds: 'Water TDS',
  tdsPlaceholder: 'e.g. 80',

  newNote: 'New note',
  editNote: 'Edit note',
  confirmDeleteNote: 'Delete this note?',
  noNotes: 'No notes yet. Tap New note to log your first brew.',
  useAsBase: 'Use as the base for a new note',
  lastTimeAdjust: 'Last time you planned to',

  dose: 'Dose',
  ratio: 'Ratio',
  water: 'Water',
  useComputedWater: (g: number) => `Use ${g} g (dose × ratio)`,
  grind: 'Grind size',
  grindPlaceholder: 'e.g. 24',
  temp: 'Temp',
  finishTime: 'Finish time',
  recipe: 'Recipe',
  recipePlaceholder: 'e.g. bloom 40g 45s, then 3 pours of 70g',
  comment: 'Comment',
  commentPlaceholder: 'How did it taste?',
  adjustment: 'Next adjustment',
  adjustmentPlaceholder: 'What will you change next time?',

  styleLabel: 'Style',
  style: { hot: 'Hot', iced: 'Iced' } satisfies Record<BrewStyle, string>,
  allStyles: 'All',
  balance: 'Balance',
  balanceHint: 'Just right?',
  justRight: 'Just right',
  jarEnds: {
    acidity: ['Flat, dull', 'Sharp, sour'],
    bitterness: ['No structure', 'Harsh bitter'],
    body: ['Thin, watery', 'Heavy, muddy'],
  } satisfies Record<JarKey, [string, string]>,
  /** short "too little / too much" words for a drip card, e.g. "+1 too sour" */
  jarOff: {
    acidity: ['flat', 'too sour'],
    bitterness: ['no structure', 'too bitter'],
    body: ['thin', 'heavy'],
  } satisfies Record<JarKey, [string, string]>,
  moreIsBetter: 'More is better',
  levels: {
    sweetness: ['None', 'A little', 'Clear'],
    aftertaste: ['None', 'Short', 'Long'],
  } satisfies Record<LevelKey, [string, string, string]>,
  aftertasteHint: 'Lingers but unpleasant (harsh, astringent)? Tick it under Flaws.',
  likingTitle: 'How much did you like it?',
  liking: { dislike: 'Didn’t like', neutral: 'It’s okay', like: 'Liked' } satisfies Record<Liking, string>,
  best: 'Best of the bag',
  bestStar: (style: string) => `☆ Best · ${style}`,
  bestMove: (style: string, n: number) => `☆ Best · ${style} — move the star from #${n} here`,
  bestStarred: (style: string) => `★ Best · ${style}`,
  bestNone: 'Not picked yet',
  notesTitle: 'Flavor notes',
  notesHint: 'Pick any',
  flawsTitle: 'Flaws',
  flavorNotes: {
    fruity: 'Fruity',
    citrus: 'Citrus',
    berry: 'Berry',
    floral: 'Floral',
    tea: 'Tea-like',
    caramel: 'Caramel',
    chocolate: 'Chocolate',
    nutty: 'Nutty',
  } satisfies Record<FlavorNote, string>,
  flaws: {
    dry: 'Dry',
    hollow: 'Hollow',
    muddy: 'Muddy',
    harsh: 'Harsh',
    papery: 'Papery',
    astringent: 'Astringent',
  } satisfies Record<Flaw, string>,

  chip: { dose: 'dose', ratio: 'ratio', water: 'water', grind: 'grind', temp: 'temp', time: 'time' },
  scores: {
    sweetness: 'Sweetness',
    acidity: 'Acidity',
    aroma: 'Aroma',
    body: 'Body',
    bitterness: 'Bitterness',
    aftertaste: 'Aftertaste',
  } satisfies Record<ScoreKey, string>,
  scoresShort: {
    sweetness: 'Sweet',
    acidity: 'Acid',
    aroma: 'Aroma',
    body: 'Body',
    bitterness: 'Bitter',
    aftertaste: 'After',
  } satisfies Record<ScoreKey, string>,

  account: {
    pitch: 'Sign in to keep your notes in the cloud and open them on any device.',
    signOut: 'Sign out',
    failed: 'Couldn’t sign in. Please try again.',
    unavailable: 'Google sign-in isn’t available right now. Check your connection.',
    confirmSignOut: (n: number) =>
      `${n} ${n === 1 ? 'change hasn’t' : 'changes haven’t'} reached the cloud yet and will be lost if you sign out now. Sign out anyway?`,
  },

  sync: {
    synced: (_n: number) => 'Synced',
    syncing: (_n: number) => 'Syncing…',
    offline: (n: number) => (n ? `Offline · ${n} ${n === 1 ? 'change' : 'changes'} waiting` : 'Offline'),
    error: (n: number) => (n ? `Couldn’t sync · ${n} waiting, will retry` : 'Couldn’t sync, will retry'),
  },

  cloudUpload: {
    title: 'Move your notes to the cloud',
    found: (coffees: number, brews: number) =>
      `This device has ${coffees} ${coffees === 1 ? 'coffee' : 'coffees'} and ${brews} ${brews === 1 ? 'brew' : 'brews'} saved from before you signed in.`,
    where: (email: string) => `They’ll be uploaded to ${email} so you can open them on any device.`,
    backup: 'A copy stays on this device as a backup.',
    later: 'Later',
    upload: 'Upload',
  },

  install: {
    title: 'Add to Home Screen',
    pitch: 'Open it straight from your home screen, full screen like an app.',
    later: 'Later',
    install: 'Install',
    gotIt: 'Got it',
    iosShare: (b: (s: string) => ReactNode) => <>Tap {b('Share')}</>,
    iosShareHint: 'In the address bar, or under the ⋯ menu',
    iosAdd: (b: (s: string) => ReactNode) => <>Choose {b('Add to Home Screen')}</>,
    iosAddHint: 'You may need to scroll down',
    iosConfirmIcon: 'Add',
    iosConfirm: (b: (s: string) => ReactNode) => <>Tap {b('Add')} in the top corner</>,
    androidMenu: (b: (s: string) => ReactNode) => <>Open the browser menu {b('⋮')}</>,
    androidAdd: (b: (s: string) => ReactNode) => (
      <>
        Choose {b('Install app')} or {b('Add to Home screen')}
      </>
    ),
  },
}

export type Dict = typeof en

const th: Dict = {
  appName: 'Pour-over Dial-in',
  tagline: 'จดทุกครั้งที่ดริป แล้วปรับทีละตัวแปรจนได้แก้วที่ใช่',
  welcomeStart: 'เริ่มจากกาแฟที่กำลังจะชงตัวแรก',
  startDialIn: 'เริ่ม dial-in',
  haveBackup: 'มีไฟล์สำรองอยู่แล้ว? นำเข้าข้อมูล',
  invalidFile: 'ไฟล์ไม่ถูกต้อง',

  coffees: 'รายการกาแฟ',
  newCoffee: 'กาแฟตัวใหม่',
  editCoffee: 'แก้ไขกาแฟ',
  deleteCoffee: 'ลบกาแฟ',
  confirmDeleteCoffee: (coffee, n) => `ลบ "${coffee}" และโน้ตทั้งหมด ${n} ครั้ง?`,
  brews: (n) => `${n} ครั้ง`,
  storageNote: 'ข้อมูลเก็บไว้ในเครื่องนี้ · สำรองไว้เป็นไฟล์ได้',
  storageNoteCloud: 'บันทึกไว้ในบัญชีแล้ว · ยัง export เป็นไฟล์สำรองได้',
  confirmImport: (sessions, drips) =>
    `นำเข้า ${sessions} กาแฟ / ${drips} โน้ต? ข้อมูลปัจจุบันจะถูกแทนที่`,
  addToHome: 'เพิ่มลงหน้าโฮม',
  close: 'ปิด',
  save: 'บันทึก',
  edit: 'แก้ไข',
  delete: 'ลบ',
  language: 'ภาษา',

  coffeeName: 'ชื่อเรียกอื่น · ไม่บังคับ',
  coffeeNamePlaceholder: 'เช่น Akagera Red Bourbon',
  coffeeNameHint: 'ถ้าเว้นว่าง จะใช้แหล่งปลูกกับ Farm เป็นชื่อแทน',
  origin: 'แหล่งปลูก',
  originPlaceholder: 'เช่น Rwanda',
  farm: 'Farm',
  farmPlaceholder: 'เช่น West Akagera',
  variety: 'สายพันธุ์',
  varietyPlaceholder: 'เช่น Red Bourbon',
  process: 'Process',
  processPlaceholder: 'เช่น Natural',
  setupSection: 'อุปกรณ์ที่ใช้',
  addPhoto: 'ถ่ายหรือเลือกรูปหน้าซอง',
  optional: 'ไม่บังคับ',
  changePhoto: 'เปลี่ยนรูป',
  removePhoto: 'ลบรูป',
  photoFailed: 'เปิดรูปนี้ไม่ได้ ลองรูปอื่นดู',
  dripper: 'ดริปเปอร์',
  dripperPlaceholder: 'เช่น V60 02',
  grinder: 'Grinder',
  grinderPlaceholder: 'เช่น Comandante C40',
  waterTds: 'TDS น้ำ',
  tdsPlaceholder: 'เช่น 80',

  newNote: 'New note',
  editNote: 'แก้ไขโน้ต',
  confirmDeleteNote: 'ลบโน้ตนี้?',
  noNotes: 'ยังไม่มีโน้ต กด New note เพื่อจดการดริปครั้งแรก',
  useAsBase: 'ใช้เป็นฐานของโน้ตใหม่',
  lastTimeAdjust: 'รอบที่แล้วบอกว่าจะปรับ',

  dose: 'กาแฟ',
  ratio: 'อัตราส่วน',
  water: 'น้ำ',
  useComputedWater: (g) => `ใช้ ${g} g (กาแฟ × อัตราส่วน)`,
  grind: 'เบอร์บด',
  grindPlaceholder: 'เช่น 24',
  temp: 'อุณหภูมิ',
  finishTime: 'เวลาจบ',
  recipe: 'วิธีชง',
  recipePlaceholder: 'เช่น bloom 40g 45s, pour 3 รอบ ๆ ละ 70g',
  comment: 'Comment',
  commentPlaceholder: 'รสชาติเป็นยังไง',
  adjustment: 'แนวทางปรับ',
  adjustmentPlaceholder: 'รอบหน้าจะลองเปลี่ยนอะไร',

  styleLabel: 'สไตล์',
  style: { hot: 'ร้อน', iced: 'เย็น' },
  allStyles: 'ทั้งหมด',
  balance: 'สมดุล',
  balanceHint: 'พอดีไหม?',
  justRight: 'พอดี',
  jarEnds: {
    acidity: ['แบน ไม่สดชื่น', 'เปรี้ยวแหลม'],
    bitterness: ['ไม่มีโครง', 'ขมติดคอ'],
    body: ['บาง เหมือนน้ำ', 'หนัก ขุ่น'],
  },
  jarOff: {
    acidity: ['แบน', 'เปรี้ยวไป'],
    bitterness: ['ไม่มีโครง', 'ขมไป'],
    body: ['บาง', 'หนักไป'],
  },
  moreIsBetter: 'ยิ่งมากยิ่งดี',
  levels: {
    sweetness: ['ไม่มี', 'นิดหน่อย', 'หวานชัด'],
    aftertaste: ['ไม่มี', 'สั้นๆ', 'ยาว'],
  },
  aftertasteHint: 'ค้างแต่ไม่น่าอยากได้ (ขมติดคอ, ฝาด) → ติ๊กใน Flaws',
  likingTitle: 'ชอบแค่ไหน',
  liking: { dislike: 'ไม่ชอบ', neutral: 'เฉยๆ', like: 'ชอบ' },
  best: 'ดีที่สุด',
  bestStar: (style) => `☆ ดีที่สุด · ${style}`,
  bestMove: (style, n) => `☆ ดีที่สุด · ${style} — ย้ายดาวจาก #${n} มาที่นี่`,
  bestStarred: (style) => `★ ดีที่สุด · ${style}`,
  bestNone: 'ยังไม่ได้เลือก',
  notesTitle: 'รสที่เจอ',
  notesHint: 'ติ๊กได้หลายอัน',
  flawsTitle: 'ข้อบกพร่อง',
  flavorNotes: {
    fruity: 'Fruity',
    citrus: 'Citrus',
    berry: 'Berry',
    floral: 'Floral',
    tea: 'Tea-like',
    caramel: 'Caramel',
    chocolate: 'Chocolate',
    nutty: 'Nutty',
  },
  flaws: {
    dry: 'Dry',
    hollow: 'Hollow',
    muddy: 'Muddy',
    harsh: 'Harsh',
    papery: 'Papery',
    astringent: 'Astringent',
  },

  chip: { dose: 'กาแฟ', ratio: 'ratio', water: 'น้ำ', grind: 'บด', temp: 'temp', time: 'เวลา' },
  scores: {
    sweetness: 'หวาน',
    acidity: 'เปรี้ยว',
    aroma: 'กลิ่น',
    body: 'บอดี้',
    bitterness: 'ขม',
    aftertaste: 'รสค้าง',
  },
  scoresShort: {
    sweetness: 'หวาน',
    acidity: 'เปรี้ยว',
    aroma: 'กลิ่น',
    body: 'บอดี้',
    bitterness: 'ขม',
    aftertaste: 'รสค้าง',
  },

  account: {
    pitch: 'เข้าสู่ระบบเพื่อเก็บโน้ตไว้บน cloud และเปิดดูได้จากทุกเครื่อง',
    signOut: 'ออกจากระบบ',
    failed: 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง',
    unavailable: 'ตอนนี้ใช้ Google sign-in ไม่ได้ ลองเช็คอินเทอร์เน็ตดู',
    confirmSignOut: (n) => `มี ${n} รายการที่ยังไม่ได้ขึ้น cloud ถ้าออกจากระบบตอนนี้จะหายไป ออกจากระบบเลยไหม?`,
  },

  sync: {
    synced: () => 'ซิงค์แล้ว',
    syncing: () => 'กำลังซิงค์…',
    offline: (n) => (n ? `ออฟไลน์ · รอส่ง ${n} รายการ` : 'ออฟไลน์'),
    error: (n) => (n ? `ซิงค์ไม่สำเร็จ · รอส่ง ${n} รายการ จะลองใหม่` : 'ซิงค์ไม่สำเร็จ จะลองใหม่'),
  },

  cloudUpload: {
    title: 'ย้ายโน้ตขึ้น cloud',
    found: (coffees, brews) => `ในเครื่องนี้มีกาแฟ ${coffees} ตัว และโน้ตการดริป ${brews} ครั้ง ที่บันทึกไว้ก่อนเข้าสู่ระบบ`,
    where: (email) => `จะอัปโหลดเข้าบัญชี ${email} เพื่อให้เปิดดูได้จากทุกเครื่อง`,
    backup: 'ข้อมูลเดิมจะยังเก็บไว้ในเครื่องนี้เป็น backup',
    later: 'ไว้ทีหลัง',
    upload: 'อัปโหลด',
  },

  install: {
    title: 'เพิ่มลงหน้าโฮม',
    pitch: 'เปิดจากหน้าโฮมได้ทันที เต็มจอเหมือนแอป ไม่ต้องพิมพ์ลิงก์',
    later: 'ไว้ทีหลัง',
    install: 'ติดตั้ง',
    gotIt: 'เข้าใจแล้ว',
    iosShare: (b) => <>แตะปุ่ม {b('แชร์')}</>,
    iosShareHint: 'อยู่ที่แถบที่อยู่ หรือในเมนู ⋯',
    iosAdd: (b) => <>เลือก {b('เพิ่มไปยังหน้าจอโฮม')}</>,
    iosAddHint: 'Add to Home Screen · อาจต้องเลื่อนลงไปหา',
    iosConfirmIcon: 'เพิ่ม',
    iosConfirm: (b) => <>แตะ {b('เพิ่ม')} มุมขวาบน</>,
    androidMenu: (b) => <>แตะเมนู {b('⋮')} ของเบราว์เซอร์</>,
    androidAdd: (b) => (
      <>
        เลือก {b('ติดตั้งแอป')} หรือ {b('เพิ่มลงในหน้าจอหลัก')}
      </>
    ),
  },
}

export const dicts: Record<Lang, Dict> = { en, th }
export const LOCALES: Record<Lang, string> = { en: 'en-US', th: 'th-TH' }

export interface I18n {
  lang: Lang
  setLang: (lang: Lang) => void
  t: Dict
  /** English labels, used as a secondary hint next to Thai ones */
  en: Dict
  formatDateTime: (ts: number) => string
  formatDay: (ts: number) => string
}

export const I18nContext = createContext<I18n | null>(null)

export function useI18n(): I18n {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
