export type SceneLocation = "mejaNongkrong" | "kamar" | "kafe";

export type CharacterPose =
  | "duduk"
  | "berdiri"
  | "nunjuk"
  | "membungkuk"
  | "bersandar"
  | "menunduk";

export type CharacterExpression = "normal" | "melas" | "marah" | "sedih";

export type PropInHand = "none" | "hp" | "dompet" | "uang" | "kopi";

export type CikoPoseKey =
  | "sombong"
  | "santaiBuka"
  | "santaiTutup"
  | "ngakak"
  | "nunjuk"
  | "ngopi"
  | "syok"
  | "none";

export interface CameraKeyframe {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}

export interface CharacterCue {
  visible: boolean;
  position: [number, number, number];
  rotationY: number;
  pose: CharacterPose;
  expression: CharacterExpression;
  propInHand: PropInHand;
  /** Optional second hand prop (e.g. phone alongside coffee cup in Scene 6). */
  secondaryPropInHand?: PropInHand;
}

export interface SceneConfig {
  id: number;
  title: string;
  chipLabel: string;
  startSec: number;
  endSec: number;
  narasi: string;
  /** Shortened <=2-line mobile subtitle text + emphasized keywords for high readability. */
  subtitleLines: string;
  highlightWords: string[];
  highlightColor?: "yellow" | "red";
  teksLayar: string;
  secondaryTeksSec?: number;
  secondaryTeks?: string;
  lokasi: SceneLocation;
  hideCharacters?: boolean;
  cameraStart: CameraKeyframe;
  cameraEnd: CameraKeyframe;
  /** Optional mid-scene cut/subshot time (seconds from video start). */
  cutSec?: number;
  cameraAfterCutStart?: CameraKeyframe;
  cameraAfterCutEnd?: CameraKeyframe;
  charA: CharacterCue;
  charAAfterCut?: CharacterCue;
  charB: CharacterCue;
  charBAfterCut?: CharacterCue;
  poseCiko: CikoPoseKey;
  cikoLayout: "center" | "corner" | "hidden";
  cikoAppearSec?: number;
  cikoCardText?: string;
  cikoCardVariant?: "yellow" | "pink";
  sfxTriggers: Array<{ atSec: number; key: SfxKey; volume?: number }>;
}

/**
 * Audio-first master toggle.
 * Keep `false` while placeholders are not yet placed in `public/audio/`
 * so preview & headless render won't throw 404.
 */
export const ENABLE_AUDIO = false;

export const EPS2_FPS = 30;
export const EPS2_DURATION_SEC = 50;
export const EPS2_TOTAL_FRAMES = Math.round(EPS2_DURATION_SEC * EPS2_FPS); // 1500 frames

export const AUDIO_PATHS = {
  vo: "audio/vo-eps2.mp3",
  bgm: "audio/bgm-eps2.mp3",
} as const;

export type SfxKey =
  | "whoosh"
  | "bassDrop"
  | "pop"
  | "paperCash"
  | "chatTing"
  | "meow"
  | "revUp"
  | "ding"
  | "calendarFlip"
  | "windSilence"
  | "recordScratch"
  | "cameraClick"
  | "huh"
  | "vineBoom"
  | "sadViolin";

export const SFX_PATHS: Record<SfxKey, string> = {
  whoosh: "audio/sfx/whoosh.mp3",
  bassDrop: "audio/sfx/bass-drop.mp3",
  pop: "audio/sfx/pop.mp3",
  paperCash: "audio/sfx/uang-kertas.mp3",
  chatTing: "audio/sfx/ting-chat.mp3",
  meow: "audio/sfx/meong-pelan.mp3",
  revUp: "audio/sfx/mesin-naik.mp3",
  ding: "audio/sfx/ding.mp3",
  calendarFlip: "audio/sfx/kalender-cepat.mp3",
  windSilence: "audio/sfx/angin-sepi.mp3",
  recordScratch: "audio/sfx/record-scratch.wav",
  cameraClick: "audio/sfx/klik-kamera.mp3",
  huh: "audio/sfx/huh.mp3",
  vineBoom: "audio/sfx/vine-boom.mp3",
  sadViolin: "audio/sfx/biola-sedih.mp3",
};

export const CIKO_POSE_FILES: Record<Exclude<CikoPoseKey, "none">, string> = {
  sombong: "ciko/gaya sombong.png",
  santaiBuka: "ciko/santai mulut terbuka.png",
  santaiTutup: "ciko/santai mulut tertutup.png",
  ngakak: "ciko/ngakak.png",
  nunjuk: "ciko/menunjuk (mengajar).png",
  ngopi: "ciko/ngopi.png",
  syok: "ciko/syok.png",
};

export const BGM_NORMAL_VOLUME = 0.15;
export const BGM_CUT_WINDOWS_SEC: Array<[number, number]> = [
  [29.45, 29.95], // before Scene 6 punchline
  [35.45, 35.95], // before Scene 7 punchline
];

export function bgmVolume(frame: number): number {
  const sec = frame / EPS2_FPS;
  if (frame < 6) return BGM_NORMAL_VOLUME * (0.4 + (0.6 * frame) / 6);
  if (frame >= EPS2_TOTAL_FRAMES - 6) {
    const rem = EPS2_TOTAL_FRAMES - frame;
    return BGM_NORMAL_VOLUME * (0.4 + (0.6 * rem) / 6);
  }
  for (let i = 0; i < BGM_CUT_WINDOWS_SEC.length; i++) {
    const [start, end] = BGM_CUT_WINDOWS_SEC[i];
    if (sec >= start && sec <= end) return 0;
  }
  return BGM_NORMAL_VOLUME;
}

export const SCENES: SceneConfig[] = [
  {
    id: 1,
    title: "Hook Amnesia",
    chipLabel: "KEBOHONGAN TERBESAR #2",
    startSec: 0,
    endSec: 4,
    narasi:
      "Kalimat 'gajian nanti gue bayar' itu sebenarnya bukan janji, tapi mantra hilang ingatan.",
    subtitleLines: `"Gajian nanti gue bayar"\ntapi mantra hilang ingatan.`,
    highlightWords: ["mantra hilang ingatan"],
    highlightColor: "yellow",
    teksLayar: `"GAJIAN GUE BAYAR" = AMNESIA!`,
    secondaryTeksSec: 2,
    secondaryTeks: "MANTRA HILANG INGATAN!",
    lokasi: "mejaNongkrong",
    hideCharacters: true,
    // Slightly elevated wide 3D establishing angle matching Scene 9 loop endpoint
    cameraStart: { position: [0.35, 2.05, 5.95], lookAt: [0, 0.92, 0], fov: 46 },
    cameraEnd: { position: [0.15, 1.88, 5.35], lookAt: [0, 0.92, 0], fov: 44 },
    charA: { visible: false, position: [-0.9, 0, 0], rotationY: 0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    charB: { visible: false, position: [0.9, 0, 0], rotationY: -0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    poseCiko: "sombong",
    cikoLayout: "center",
    sfxTriggers: [
      { atSec: 0, key: "whoosh", volume: 0.7 },
      { atSec: 2, key: "bassDrop", volume: 0.8 },
    ],
  },
  {
    id: 2,
    title: "Pas Lagi Butuh Duit",
    chipLabel: "LOKASI 1 • MEJA NONGKRONG",
    startSec: 4,
    endSec: 10,
    narasi:
      "Coba perhatiin deh, pas lagi butuh duit, temen lo bakal jadi manusia paling ramah sedunia.",
    subtitleLines: `Pas lagi butuh duit,\ntemen jadi paling ramah sedunia.`,
    highlightWords: ["butuh duit", "paling ramah"],
    highlightColor: "yellow",
    teksLayar: "MODE RAMAH SEDUNIA 🙏",
    lokasi: "mejaNongkrong",
    // Wide elevated 3/4 view -> Medium 3/4 push-in on handoff
    cameraStart: { position: [0.75, 1.98, 5.95], lookAt: [0, 0.84, 0], fov: 48 },
    cameraEnd: { position: [0.38, 1.78, 5.45], lookAt: [0, 0.84, 0], fov: 47 },
    cutSec: 7,
    cameraAfterCutStart: { position: [-0.72, 1.62, 4.65], lookAt: [-0.15, 0.86, 0.05], fov: 45 },
    cameraAfterCutEnd: { position: [-0.92, 1.54, 4.2], lookAt: [-0.24, 0.88, 0.05], fov: 44 },
    // Rotated 25–35 deg toward camera (3/4 view: ±0.92 instead of pure 90 deg side!)
    charA: { visible: true, position: [-0.9, 0, 0], rotationY: 0.92, pose: "duduk", expression: "normal", propInHand: "none" },
    charAAfterCut: { visible: true, position: [-0.9, 0, 0], rotationY: 0.84, pose: "duduk", expression: "normal", propInHand: "dompet", secondaryPropInHand: "uang" },
    charB: { visible: true, position: [0.9, 0, 0], rotationY: -0.92, pose: "membungkuk", expression: "melas", propInHand: "none" },
    charBAfterCut: { visible: true, position: [0.9, 0, 0], rotationY: -0.96, pose: "membungkuk", expression: "normal", propInHand: "none" },
    poseCiko: "santaiBuka",
    cikoLayout: "hidden",
    sfxTriggers: [
      { atSec: 4, key: "pop", volume: 0.75 },
      { atSec: 7, key: "paperCash", volume: 0.8 },
    ],
  },
  {
    id: 3,
    title: "Chat 0.1 Detik & Muka Melas",
    chipLabel: "DIBALES SEPERSEKIAN DETIK",
    startSec: 10,
    endSec: 15,
    narasi:
      "Chat dibales sepersekian detik, mukanya melas banget kayak kucing belum dikasih makan tiga hari.",
    subtitleLines: `Chat dibales cepat, mukanya melas\nkayak kucing kelaparan.`,
    highlightWords: ["mukanya melas", "kucing"],
    highlightColor: "yellow",
    teksLayar: "MUKA KUCING KELAPERAN 😿",
    lokasi: "mejaNongkrong",
    // Elevated medium 3/4 wide -> close-up 3/4 on Character B face
    cameraStart: { position: [-0.55, 1.92, 5.85], lookAt: [0, 1.0, 0], fov: 48 },
    cameraEnd: { position: [-0.25, 1.84, 5.5], lookAt: [0.1, 1.0, 0], fov: 48 },
    cutSec: 12,
    cameraAfterCutStart: { position: [1.35, 1.56, 3.6], lookAt: [0.85, 0.96, 0.05], fov: 44 },
    cameraAfterCutEnd: { position: [1.15, 1.48, 3.18], lookAt: [0.88, 0.98, 0.05], fov: 43 },
    charA: { visible: true, position: [-0.9, 0, 0], rotationY: 0.92, pose: "duduk", expression: "normal", propInHand: "hp" },
    charAAfterCut: { visible: true, position: [-0.9, 0, 0], rotationY: 0.95, pose: "duduk", expression: "normal", propInHand: "hp" },
    charB: { visible: true, position: [0.9, 0, 0], rotationY: -0.92, pose: "duduk", expression: "melas", propInHand: "hp" },
    charBAfterCut: { visible: true, position: [0.9, 0, 0], rotationY: -0.45, pose: "duduk", expression: "melas", propInHand: "hp" },
    poseCiko: "syok",
    cikoLayout: "corner",
    cikoAppearSec: 12.6,
    cikoCardText: "MELAS MODE ON!",
    cikoCardVariant: "yellow",
    sfxTriggers: [
      { atSec: 10, key: "chatTing", volume: 0.75 },
      { atSec: 10.6, key: "chatTing", volume: 0.65 },
      { atSec: 12.6, key: "meow", volume: 0.8 },
    ],
  },
  {
    id: 4,
    title: "Meteran Amnesia Mendadak",
    chipLabel: "LOKASI 2 • KAMAR",
    startSec: 15,
    endSec: 21,
    narasi:
      "Tapi begitu tanggal gajian tiba, meteran amnesia mendadaknya langsung mentok ke angka seratus persen.",
    subtitleLines: `Begitu gajian, meteran amnesia\nmentok seratus persen!`,
    highlightWords: ["amnesia", "seratus persen"],
    highlightColor: "red",
    teksLayar: "TANGGAL GAJIAN TIBA 💸",
    lokasi: "kamar",
    cameraStart: { position: [0.85, 1.82, 4.45], lookAt: [-0.35, 0.88, -0.1], fov: 49 },
    cameraEnd: { position: [0.45, 1.72, 4.15], lookAt: [-0.4, 0.88, -0.1], fov: 49 },
    cutSec: 17,
    cameraAfterCutStart: { position: [0.45, 1.72, 4.2], lookAt: [-0.35, 1.1, -0.1], fov: 50 },
    cameraAfterCutEnd: { position: [0.15, 1.66, 3.95], lookAt: [-0.35, 1.1, -0.1], fov: 50 },
    charA: { visible: true, position: [-0.45, 0.25, -0.1], rotationY: 0.42, pose: "duduk", expression: "normal", propInHand: "hp" },
    charAAfterCut: { visible: true, position: [-0.45, 0.25, -0.1], rotationY: 0.42, pose: "duduk", expression: "sedih", propInHand: "hp" },
    charB: { visible: false, position: [0.9, 0, 0], rotationY: -0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    poseCiko: "nunjuk",
    cikoLayout: "hidden",
    sfxTriggers: [
      { atSec: 17, key: "revUp", volume: 0.7 },
      { atSec: 19.2, key: "ding", volume: 0.8 },
    ],
  },
  {
    id: 5,
    title: "Centang Satu Januari–Desember",
    chipLabel: "CENTANG SATU SETAHUN",
    startSec: 21,
    endSec: 27,
    narasi:
      "Bubble chat yang tadinya ramah, mendadak jadi centang satu dari Januari sampai Desember.",
    subtitleLines: `Chat yang ramah mendadak jadi\ncentang satu dari JAN sampai DES.`,
    highlightWords: ["centang satu", "JAN sampai DES"],
    highlightColor: "red",
    teksLayar: "JANUARI → DESEMBER ❌",
    lokasi: "kamar",
    cameraStart: { position: [0.25, 1.7, 4.1], lookAt: [-0.35, 1.08, -0.1], fov: 50 },
    cameraEnd: { position: [-0.15, 1.62, 3.85], lookAt: [-0.35, 1.08, -0.1], fov: 49 },
    cutSec: 24,
    cameraAfterCutStart: { position: [-0.15, 1.62, 4.0], lookAt: [-0.35, 1.08, -0.1], fov: 50 },
    cameraAfterCutEnd: { position: [0.35, 1.68, 4.22], lookAt: [-0.35, 1.08, -0.1], fov: 50 },
    charA: { visible: true, position: [-0.45, 0.25, -0.1], rotationY: 0.4, pose: "duduk", expression: "sedih", propInHand: "hp" },
    charB: { visible: false, position: [0.9, 0, 0], rotationY: -0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    poseCiko: "ngopi",
    cikoLayout: "hidden",
    sfxTriggers: [
      { atSec: 24, key: "calendarFlip", volume: 0.75 },
      { atSec: 25.5, key: "windSilence", volume: 0.6 },
    ],
  },
  {
    id: 6,
    title: "Ngopi di Kafe",
    chipLabel: "LOKASI 3 • KAFE MAHAL",
    startSec: 27,
    endSec: 33,
    narasi:
      "Anehnya, status medsosnya tetep aktif, lagi nongkrong santai minum kopi mahal di kafe!",
    subtitleLines: `Status medsos aktif terus,\nminum kopi mahal di kafe!`,
    highlightWords: ["kopi mahal", "kafe"],
    highlightColor: "yellow",
    teksLayar: "KATANYA LAGI SUSAH?",
    lokasi: "kafe",
    // Elevated diagonal cafe angle -> push in to SocialFrame
    cameraStart: { position: [-0.65, 1.72, 4.4], lookAt: [0.0, 0.78, -0.05], fov: 48 },
    cameraEnd: { position: [-0.2, 1.56, 4.05], lookAt: [0.0, 0.76, -0.05], fov: 47 },
    cutSec: 30,
    cameraAfterCutStart: { position: [-0.1, 1.52, 4.0], lookAt: [0.0, 0.72, -0.05], fov: 46 },
    cameraAfterCutEnd: { position: [0.22, 1.46, 3.65], lookAt: [0.0, 0.72, -0.05], fov: 45 },
    charA: { visible: false, position: [-0.9, 0, 0], rotationY: 0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    charB: {
      visible: true,
      position: [0.05, 0, -0.05],
      rotationY: -0.35,
      pose: "bersandar",
      expression: "normal",
      propInHand: "kopi",
      secondaryPropInHand: "hp",
    },
    poseCiko: "syok",
    cikoLayout: "hidden",
    sfxTriggers: [
      { atSec: 27, key: "recordScratch", volume: 0.8 },
      { atSec: 30, key: "cameraClick", volume: 0.85 },
    ],
  },
  {
    id: 7,
    title: "Ditagih Malah Lebih Galak",
    chipLabel: "LOKASI 1 • KONFRONTASI",
    startSec: 33,
    endSec: 39,
    narasi:
      "Nah, pas lo beraniin diri nagih baik-baik, eh malah dia yang lebih galak daripada debt collector.",
    subtitleLines: `Berani nagih baik-baik,\nlebih galak dari debt collector!`,
    highlightWords: ["nagih baik-baik", "debt collector"],
    highlightColor: "red",
    teksLayar: "LEBIH GALAK DARI DEBT COLLECTOR!",
    lokasi: "mejaNongkrong",
    // Standing characters step cleanly forward (+0.48 Z) and wider (+-1.04 X) while CafeSet pushes empty chairs back -> ZERO leg or table clipping!
    cameraStart: { position: [-0.45, 1.84, 5.65], lookAt: [0.0, 0.94, 0.15], fov: 49 },
    cameraEnd: { position: [-0.25, 1.76, 5.35], lookAt: [0.0, 0.94, 0.15], fov: 49 },
    cutSec: 36,
    cameraAfterCutStart: { position: [0.3, 1.7, 5.35], lookAt: [0.0, 0.96, 0.18], fov: 49 },
    cameraAfterCutEnd: { position: [0.45, 1.64, 5.1], lookAt: [0.0, 0.96, 0.18], fov: 48 },
    charA: { visible: true, position: [-1.02, 0, 0.48], rotationY: 0.9, pose: "nunjuk", expression: "normal", propInHand: "hp" },
    charAAfterCut: { visible: true, position: [-1.02, 0, 0.48], rotationY: 0.9, pose: "berdiri", expression: "sedih", propInHand: "hp" },
    charB: { visible: true, position: [0.9, 0, 0], rotationY: -0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    charBAfterCut: { visible: true, position: [1.02, 0, 0.48], rotationY: -0.9, pose: "nunjuk", expression: "marah", propInHand: "none" },
    poseCiko: "santaiBuka",
    cikoLayout: "hidden",
    sfxTriggers: [
      { atSec: 36, key: "huh", volume: 0.8 },
      { atSec: 36.25, key: "vineBoom", volume: 0.85 },
    ],
  },
  {
    id: 8,
    title: "Berasa Ngemis Duit Sendiri",
    chipLabel: "PADAHAL ITU HAK LO!",
    startSec: 39,
    endSec: 45,
    narasi:
      "Ujung-ujungnya lo yang ngerasa bersalah, kayak lagi ngemis duit sendiri, padahal itu hak lo!",
    subtitleLines: `Malah berasa ngemis duit sendiri,\npadahal itu hak lo!`,
    highlightWords: ["ngemis duit sendiri", "hak lo"],
    highlightColor: "red",
    teksLayar: "NGEMIS DUIT SENDIRI!",
    lokasi: "mejaNongkrong",
    // Medium-close 3/4 view looking cleanly at Character A's sad expression & empty wallet
    cameraStart: { position: [-0.15, 1.62, 4.45], lookAt: [-0.88, 0.88, 0], fov: 46 },
    cameraEnd: { position: [-0.45, 1.52, 3.95], lookAt: [-0.88, 0.9, 0], fov: 45 },
    cutSec: 42,
    cameraAfterCutStart: { position: [-0.45, 1.52, 3.95], lookAt: [-0.88, 0.92, 0], fov: 45 },
    cameraAfterCutEnd: { position: [-0.62, 1.46, 3.65], lookAt: [-0.88, 0.94, 0], fov: 44 },
    charA: { visible: true, position: [-0.9, 0, 0], rotationY: 0.45, pose: "menunduk", expression: "sedih", propInHand: "dompet" },
    charB: { visible: false, position: [0.9, 0, 0], rotationY: -0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    poseCiko: "ngakak",
    cikoLayout: "corner",
    cikoAppearSec: 42,
    cikoCardText: "NGEMIS DUIT SENDIRI!",
    cikoCardVariant: "pink",
    sfxTriggers: [{ atSec: 39.2, key: "sadViolin", volume: 0.75 }],
  },
  {
    id: 9,
    title: "Looping CTA",
    chipLabel: "MASIH ADA YANG NGUTANG?",
    startSec: 45,
    endSec: 50,
    narasi: "Ada yang masih ngutang sama lo? Kirim video ini ke orangnya, soalnya...",
    subtitleLines: `Ada yang masih ngutang sama lo?\nKirim video ini ke orangnya!`,
    highlightWords: ["masih ngutang", "Kirim video ini"],
    highlightColor: "yellow",
    teksLayar: "KIRIM VIDEO INI KE ORANGNYA!",
    lokasi: "mejaNongkrong",
    hideCharacters: true,
    // Seamlessly matches Scene 1 Frame 0 camera at frame 1499
    cameraStart: { position: [0.15, 1.88, 5.35], lookAt: [0, 0.92, 0], fov: 44 },
    cameraEnd: { position: [0.35, 2.05, 5.95], lookAt: [0, 0.92, 0], fov: 46 },
    charA: { visible: false, position: [-0.9, 0, 0], rotationY: 0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    charB: { visible: false, position: [0.9, 0, 0], rotationY: -0.95, pose: "duduk", expression: "normal", propInHand: "none" },
    poseCiko: "nunjuk",
    cikoLayout: "center",
    sfxTriggers: [{ atSec: 45, key: "whoosh", volume: 0.7 }],
  },
];

export function getSceneAtFrame(frame: number): SceneConfig {
  const sec = frame / EPS2_FPS;
  for (let i = SCENES.length - 1; i >= 0; i--) {
    if (sec >= SCENES[i].startSec) return SCENES[i];
  }
  return SCENES[0];
}
