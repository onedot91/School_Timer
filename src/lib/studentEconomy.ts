import { isPenaltyTier, type PenaltyTier } from './penalty.js';
import type { CurrencyHistoryReason } from './currency.js';
import { isPersistedStudentNumber } from './studentIdentity.js';

export const STUDENT_ECONOMY_AMOUNT_STEP = 5;
export const STUDENT_ECONOMY_AMOUNT_MAX = 500;
export const STUDENT_DEPOSIT_MINIMUM = 10;
export const STUDENT_LOAN_MAXIMUM = 50;
export const STUDENT_TRANSFER_MAXIMUM = 30;
const BANK_INTEREST_RATE = 0.1;

export const STUDENT_CHARACTER_DRAW_PRICE = 50;
export const STUDENT_CHARACTER_DOUBLE_DRAW_CHANCE = 0.1;
export const STUDENT_CHARACTER_INITIAL_CHOICE_CHANCE = 0.3;

// 초성으로 바꿨을 때 비속어·은어로 읽히는 묶음. 한 단어 안에서 이어진 초성만 본다.
const STUDENT_CHARACTER_BLOCKED_INITIALS = [
  'ㅂㅅ', 'ㅅㅂ', 'ㅆㅂ', 'ㅅㅍ', 'ㅆㅍ', 'ㅁㅊ', 'ㅈㄹ', 'ㅈㄴ', 'ㅅㄲ', 'ㅆㄲ', 'ㄴㄱㅁ', 'ㅈㄲ', 'ㄲㅈ', 'ㄷㅊ', 'ㅈㅈ', 'ㅅㅅ',
] as const;

export const getStudentCharacterInitials = (name: string): string => {
  const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const stem = name.endsWith(' 고마') ? name.slice(0, -3) : name;
  const masked = Array.from(stem, (letter) => {
    const code = letter.codePointAt(0) ?? 0;
    return code >= 0xac00 && code <= 0xd7a3 ? initials[Math.floor((code - 0xac00) / 588)] : letter;
  }).join('');
  return name.endsWith(' 고마') ? `${masked} 고마` : masked;
};

// 한글 이름이 있고 초성이 비속어처럼 읽히지 않는 스킨만 초성 카드 후보가 된다.
export const hasStudentCharacterInitials = (name: string): boolean => {
  if (!/[가-힣]/.test(name.endsWith(' 고마') ? name.slice(0, -3) : name)) return false;
  const initials = getStudentCharacterInitials(name);
  return !STUDENT_CHARACTER_BLOCKED_INITIALS.some((pattern) => initials.includes(pattern));
};
export const STUDENT_CUSTOM_HOUSE_COUPON_PRICE = 50;

export interface StudentShopCatalogItem {
  id: string;
  name: string;
  price: number;
  isActive: boolean;
}

export const DEFAULT_STUDENT_SHOP_CATALOG: StudentShopCatalogItem[] = [
  { id: 'pencil', name: '연필', price: 10, isActive: true },
  { id: 'snack', name: '간식 쿠폰', price: 25, isActive: true },
  { id: 'seat', name: '자리 선택권', price: 50, isActive: true },
];

export const STUDENT_SHOP_ITEMS = [
  { id: 'pencil', name: '연필', emoji: '✏️', price: 10 },
  { id: 'snack', name: '간식 쿠폰', emoji: '🍪', price: 25 },
  { id: 'seat', name: '자리 선택권', emoji: '🪑', price: 50 },
  { id: 'house_repair', name: '집 고치기', imageSrc: '/student-house-after.webp', price: 100 },
] as const;

export const STUDENT_CHARACTER_PRIZES = [
  { id: 'character-1', name: '늑대 고마', imageSrc: '/goma-skins/늑대 고마.png' },
  { id: 'character-2', name: '돼지 고마', imageSrc: '/goma-skins/돼지 고마.png' },
  { id: 'character-3', name: '배드민턴 고마', imageSrc: '/goma-skins/배드민턴 고마.png' },
  { id: 'character-4', name: '상어 고마', imageSrc: '/goma-skins/상어 고마.png' },
  { id: 'character-5', name: '야구 고마', imageSrc: '/goma-skins/야구 고마.png' },
  { id: 'character-6', name: '여우 고마', imageSrc: '/goma-skins/여우 고마.png' },
  { id: 'character-7', name: '오리너구리 고마', imageSrc: '/goma-skins/오리너구리 고마.png' },
  { id: 'character-8', name: '축구 고마', imageSrc: '/goma-skins/축구 고마.png' },
  { id: 'character-9', name: '카멜레온 고마', imageSrc: '/goma-skins/카멜레온 고마.png' },
  { id: 'character-10', name: '피구 고마', imageSrc: '/goma-skins/피구 고마.png' },
  { id: 'character-11', name: '강아지 고마', imageSrc: '/goma-skins/강아지 고마.png' },
  { id: 'character-12', name: '고래 고마', imageSrc: '/goma-skins/고래 고마.png' },
  { id: 'character-13', name: '고릴라 고마', imageSrc: '/goma-skins/고릴라 고마.png' },
  { id: 'character-14', name: '고양이 고마', imageSrc: '/goma-skins/고양이 고마.png' },
  { id: 'character-15', name: '농구 고마', imageSrc: '/goma-skins/농구 고마.png' },
  { id: 'character-16', name: '사마귀 고마', imageSrc: '/goma-skins/mantis-goma.png' },
  { id: 'character-17', name: '배추흰나비 고마', imageSrc: '/goma-skins/cabbage-butterfly-goma.png' },
  { id: 'character-18', name: '몽타주 고마', imageSrc: '/goma-skins/montage-goma.png' },
  { id: 'character-19', name: '냉장고 고마', imageSrc: '/goma-skins/refrigerator-goma.png' },
  { id: 'character-20', name: '거꾸로 고마', imageSrc: '/goma-skins/upside-down-goma.png' },
  { id: 'character-21', name: '3D 고마', imageSrc: '/goma-skins/three-dimensional-goma.png' },
  { id: 'character-22', name: '책상 고마', imageSrc: '/goma-skins/desk-goma.png' },
  { id: 'character-23', name: '점묘법 고마', imageSrc: '/goma-skins/stipple-goma.png' },
  { id: 'character-24', name: '장수풍뎅이 고마', imageSrc: '/goma-skins/stag-beetle-goma.png' },
  { id: 'character-25', name: '컷아웃 고마', imageSrc: '/goma-skins/cutout-goma.png' },
  { id: 'character-26', name: '카피바라 고마', imageSrc: '/goma-skins/capybara-goma.png' },
  { id: 'character-27', name: '오리 고마', imageSrc: '/goma-skins/duck-goma.png' },
  { id: 'character-28', name: '선풍기 고마', imageSrc: '/goma-skins/fan-goma.png' },
  { id: 'character-29', name: '칠판 고마', imageSrc: '/goma-skins/chalkboard-goma.png' },
  { id: 'character-30', name: '청소기 고마', imageSrc: '/goma-skins/vacuum-goma.png' },
  { id: 'character-31', name: '사슴벌레 고마', imageSrc: '/goma-skins/beetle-goma.png' },
  { id: 'character-32', name: '간호사 고마', imageSrc: '/goma-skins/nurse-goma.png' },
  { id: 'character-33', name: '경찰관 고마', imageSrc: '/goma-skins/police-goma.png' },
  { id: 'character-34', name: '고전 게임 고마', imageSrc: '/goma-skins/retro-game-goma.png' },
  { id: 'character-35', name: '골판지 고마', imageSrc: '/goma-skins/cardboard-goma.png' },
  { id: 'character-36', name: '과학자 고마', imageSrc: '/goma-skins/scientist-goma.png' },
  { id: 'character-37', name: '교사 고마', imageSrc: '/goma-skins/teacher-goma.png' },
  { id: 'character-38', name: '구름 고마', imageSrc: '/goma-skins/cloud-goma.png' },
  { id: 'character-39', name: '군인 고마', imageSrc: '/goma-skins/soldier-goma.png' },
  { id: 'character-40', name: '금속 고마', imageSrc: '/goma-skins/metal-goma.png' },
  { id: 'character-41', name: '나무 고마', imageSrc: '/goma-skins/wood-goma.png' },
  { id: 'character-42', name: '리코더 고마', imageSrc: '/goma-skins/recorder-goma.png' },
  { id: 'character-43', name: '무지개 고마', imageSrc: '/goma-skins/rainbow-goma.png' },
  { id: 'character-44', name: '물 고마', imageSrc: '/goma-skins/water-goma.png' },
  { id: 'character-45', name: '바람 고마', imageSrc: '/goma-skins/wind-goma.png' },
  { id: 'character-46', name: '바이올린 고마', imageSrc: '/goma-skins/violin-goma.png' },
  { id: 'character-47', name: '불 고마', imageSrc: '/goma-skins/fire-goma.png' },
  { id: 'character-48', name: '색종이 고마', imageSrc: '/goma-skins/origami-goma.png' },
  { id: 'character-49', name: '소방관 고마', imageSrc: '/goma-skins/firefighter-goma.png' },
  { id: 'character-50', name: '얼음 고마', imageSrc: '/goma-skins/ice-goma.png' },
  { id: 'character-51', name: '우쿨렐레 고마', imageSrc: '/goma-skins/ukulele-goma.png' },
  { id: 'character-52', name: '유리 고마', imageSrc: '/goma-skins/glass-goma.png' },
  { id: 'character-53', name: '의사 고마', imageSrc: '/goma-skins/doctor-goma.png' },
  { id: 'character-54', name: '전기 고마', imageSrc: '/goma-skins/electric-goma.png' },
  { id: 'character-55', name: '제빵사 고마', imageSrc: '/goma-skins/baker-goma.png' },
  { id: 'character-56', name: '피아노 고마', imageSrc: '/goma-skins/piano-goma.png' },
  { id: 'character-57', name: '구미호 고마', imageSrc: '/goma-skins/gumiho-goma.png' },
  { id: 'character-58', name: '굴인형 고마', imageSrc: '/goma-skins/oyster-doll-goma.png' },
  { id: 'character-59', name: '기사 고마', imageSrc: '/goma-skins/knight-goma.png' },
  { id: 'character-60', name: '나는 고마가 아니고마', imageSrc: '/goma-skins/not-goma-goma.png' },
  { id: 'character-61', name: '나무 마법사 고마', imageSrc: '/goma-skins/wood-wizard-goma.png' },
  { id: 'character-62', name: '낙서 고마', imageSrc: '/goma-skins/doodle-goma.png' },
  { id: 'character-63', name: '대두 고마', imageSrc: '/goma-skins/big-head-goma.png' },
  { id: 'character-64', name: '도깨비 고마', imageSrc: '/goma-skins/goblin-goma.png' },
  { id: 'character-65', name: '도적 고마', imageSrc: '/goma-skins/rogue-goma.png' },
  { id: 'character-66', name: '독 마법사 고마', imageSrc: '/goma-skins/poison-wizard-goma.png' },
  { id: 'character-67', name: '라부부 고마', imageSrc: '/goma-skins/labubu-goma.png' },
  { id: 'character-68', name: '로블록스 고마', imageSrc: '/goma-skins/roblox-goma.png' },
  { id: 'character-69', name: '마술사 고마', imageSrc: '/goma-skins/magician-goma.png' },
  { id: 'character-70', name: '마크 고마', imageSrc: '/goma-skins/minecraft-goma.png' },
  { id: 'character-71', name: '모나리자 고마', imageSrc: '/goma-skins/mona-lisa-goma.png' },
  { id: 'character-72', name: '목사 고마', imageSrc: '/goma-skins/pastor-goma.png' },
  { id: 'character-73', name: '몬치치 고마', imageSrc: '/goma-skins/monchhichi-goma.png' },
  { id: 'character-74', name: '변신 로봇 고마', imageSrc: '/goma-skins/transformer-goma.png' },
  { id: 'character-75', name: '별이 빛나는 고마', imageSrc: '/goma-skins/starry-night-goma.png' },
  { id: 'character-76', name: '보석 고마', imageSrc: '/goma-skins/jewel-goma.png' },
  { id: 'character-77', name: '복서 고마', imageSrc: '/goma-skins/boxer-goma.png' },
  { id: 'character-78', name: '불 마법사 고마', imageSrc: '/goma-skins/fire-wizard-goma.png' },
  { id: 'character-79', name: '비눗방울 고마', imageSrc: '/goma-skins/bubble-goma.png' },
  { id: 'character-80', name: '사또 고마', imageSrc: '/goma-skins/hatto-goma.png' },
  { id: 'character-81', name: '수녀 고마', imageSrc: '/goma-skins/nun-goma.png' },
  { id: 'character-82', name: '수묵 고마', imageSrc: '/goma-skins/ink-goma.png' },
  { id: 'character-83', name: '수염 고마', imageSrc: '/goma-skins/bearded-goma.png' },
  { id: 'character-84', name: '스님 고마', imageSrc: '/goma-skins/monk-goma.png' },
  { id: 'character-85', name: '스케이트보드 고마', imageSrc: '/goma-skins/skateboard-goma.png' },
  { id: 'character-86', name: '스프레이 고마', imageSrc: '/goma-skins/spray-goma.png' },
  { id: 'character-87', name: '악마 고마', imageSrc: '/goma-skins/devil-goma.png' },
  { id: 'character-88', name: '알록달록 고마', imageSrc: '/goma-skins/colorful-goma.png' },
  { id: 'character-89', name: '얼룩덜룩 고마', imageSrc: '/goma-skins/spotted-goma.png' },
  { id: 'character-90', name: '얼음 마법사 고마', imageSrc: '/goma-skins/ice-wizard-goma.png' },
  { id: 'character-91', name: '오방색 고마', imageSrc: '/goma-skins/obangsaek-goma.png' },
  { id: 'character-92', name: '유령 고마', imageSrc: '/goma-skins/ghost-goma.png' },
  { id: 'character-93', name: '전기 마법사 고마', imageSrc: '/goma-skins/lightning-wizard-goma.png' },
  { id: 'character-94', name: '전통무늬 고마', imageSrc: '/goma-skins/traditional-pattern-goma.png' },
  { id: 'character-95', name: '절규 고마', imageSrc: '/goma-skins/scream-goma.png' },
  { id: 'character-96', name: '조각 고마', imageSrc: '/goma-skins/sculpture-goma.png' },
  { id: 'character-97', name: '진주 귀걸이를 한 고마', imageSrc: '/goma-skins/pearl-earring-goma.png' },
  { id: 'character-98', name: '탈 고마', imageSrc: '/goma-skins/mask-goma.png' },
  { id: 'character-99', name: '팝아트 고마', imageSrc: '/goma-skins/pop-art-goma.png' },
  { id: 'character-100', name: '풍선 고마', imageSrc: '/goma-skins/balloon-goma.png' },
  { id: 'character-101', name: '흑백 고마', imageSrc: '/goma-skins/grayscale-goma.png' },
  { id: 'character-102', name: '힐러 고마', imageSrc: '/goma-skins/healer-goma.png' },
  { id: 'character-103', name: '대륙사슴 고마', imageSrc: '/goma-skins/continental-deer-goma.png' },
  { id: 'character-104', name: '무산쇠족제비 고마', imageSrc: '/goma-skins/musan-weasel-goma.png' },
  { id: 'character-105', name: '반달가슴곰 고마', imageSrc: '/goma-skins/asiatic-black-bear-goma.png' },
  { id: 'character-106', name: '수달 고마', imageSrc: '/goma-skins/otter-goma.png' },
  { id: 'character-107', name: '산양 고마', imageSrc: '/goma-skins/goral-goma.png' },
  { id: 'character-108', name: '붉은박쥐 고마', imageSrc: '/goma-skins/red-bat-goma.png' },
  { id: 'character-109', name: '표범 고마', imageSrc: '/goma-skins/leopard-goma.png' },
  { id: 'character-110', name: '호랑이 고마', imageSrc: '/goma-skins/tiger-goma.png' },
  { id: 'character-111', name: '거북이 고마', imageSrc: '/goma-skins/turtle-goma.png' },
  { id: 'character-112', name: '떡볶이 고마', imageSrc: '/goma-skins/tteokbokki-goma.png' },
  { id: 'character-113', name: '샐러드 고마', imageSrc: '/goma-skins/salad-goma.png' },
  { id: 'character-114', name: '삼겹살 고마', imageSrc: '/goma-skins/samgyeopsal-goma.png' },
  { id: 'character-115', name: '마라탕 고마', imageSrc: '/goma-skins/malatang-goma.png' },
  { id: 'character-116', name: '라임소다 고마', imageSrc: '/goma-skins/lime-soda-goma.png' },
  { id: 'character-117', name: '수학 고마', imageSrc: '/goma-skins/math-goma.png' },
  { id: 'character-118', name: '시계 고마', imageSrc: '/goma-skins/clock-goma.png' },
  { id: 'character-119', name: '장동초 고마', imageSrc: '/goma-skins/jangdong-school-goma.png' },
  { id: 'character-120', name: '치킨 고마', imageSrc: '/goma-skins/chicken-goma.png' },
  { id: 'character-121', name: '팝콘 고마', imageSrc: '/goma-skins/popcorn-goma.png' },
  { id: 'character-122', name: '태극기 고마', imageSrc: '/goma-skins/taegeukgi-goma.png' },
  { id: 'character-123', name: '콧물 고마', imageSrc: '/goma-skins/runny-nose-goma.png' },
  { id: 'character-124', name: '콜라 고마', imageSrc: '/goma-skins/cola-goma.png' },
  { id: 'character-125', name: '푸딩 고마', imageSrc: '/goma-skins/pudding-goma.png' },
  { id: 'character-126', name: '피자 고마', imageSrc: '/goma-skins/pizza-goma.png' },
  { id: 'character-127', name: '필통 고마', imageSrc: '/goma-skins/pencil-case-goma.png' },
  { id: 'character-128', name: '마녀 고마', imageSrc: '/goma-skins/halloween-witch-goma.png' },
  { id: 'character-129', name: '미라 고마', imageSrc: '/goma-skins/halloween-mummy-goma.png' },
  { id: 'character-130', name: '박쥐 고마', imageSrc: '/goma-skins/halloween-bat-goma.png' },
  { id: 'character-131', name: '꼬마 유령 고마', imageSrc: '/goma-skins/halloween-ghost-goma.png' },
  { id: 'character-132', name: '호박 고마', imageSrc: '/goma-skins/halloween-pumpkin-goma.png' },
  { id: 'character-133', name: '늑대인간 고마', imageSrc: '/goma-skins/halloween-werewolf-goma.png' },
] as const;

export const CHRISTMAS_GOMA_SKINS = [
  { id: 'character-134', name: '산타 고마', imageSrc: '/goma-skins/christmas-santa-goma.webp' },
  { id: 'character-135', name: '루돌프 고마', imageSrc: '/goma-skins/christmas-reindeer-goma.webp' },
  { id: 'character-136', name: '눈사람 고마', imageSrc: '/goma-skins/christmas-snowman-goma.webp' },
  { id: 'character-137', name: '트리 고마', imageSrc: '/goma-skins/christmas-tree-goma.webp' },
  { id: 'character-138', name: '쿠키 고마', imageSrc: '/goma-skins/christmas-cookie-goma.webp' },
  { id: 'character-139', name: '호두까기 병정 고마', imageSrc: '/goma-skins/christmas-nutcracker-goma.webp' },
] as const;

// 선물은 소장 목록과 착용에만 포함하고, 일반 뽑기 후보와 분리한다.
export const STUDENT_CHARACTER_SKINS = [...STUDENT_CHARACTER_PRIZES, ...CHRISTMAS_GOMA_SKINS] as const;
export const isChristmasGiftOpen = (dateKey: string) => dateKey >= '2026-12-21' && dateKey <= '2026-12-25';

// 할로윈 스킨은 공개일(한국 날짜) 전에는 뽑기·도감에 나오지 않고, 공개일부터 일반 스킨처럼 뽑을 수 있다.
// 무료로 하나 고르는 할로윈 이벤트는 끝났다. 이미 받은 스킨과 halloweenCharacterClaimed 기록은 그대로 보존한다.
export const STUDENT_HALLOWEEN_SKIN_RELEASE_DATE_KEY = '2026-10-30';
export const STUDENT_HALLOWEEN_CHARACTER_IDS: readonly string[] = [
  'character-128', 'character-129', 'character-130', 'character-131', 'character-132', 'character-133',
];

export const isStudentHalloweenSkinReleased = (dateKey: string) => dateKey >= STUDENT_HALLOWEEN_SKIN_RELEASE_DATE_KEY;

export const getStudentCharacterPrizes = (dateKey: string) => (
  isStudentHalloweenSkinReleased(dateKey)
    ? STUDENT_CHARACTER_PRIZES
    : STUDENT_CHARACTER_PRIZES.filter((character) => !STUDENT_HALLOWEEN_CHARACTER_IDS.includes(character.id))
);

export const DEFAULT_STUDENT_CHARACTER = {
  id: null,
  name: '기본 고마',
  imageSrc: '/goma-canvas-character.webp',
} as const;

export const STUDENT_HOUSE_DESIGNS = [
  { id: 'student-house-18', name: '고마의 집', creatorStudentNumber: 18, imageSrc: '/student-house-designs/고마의 집(18번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-10', name: '꼬꼬댁 꼬꼬꼬', creatorStudentNumber: 10, imageSrc: '/student-house-designs/꼬꼬댁 꼬꼬꼬(10번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-13', name: '삼색 냥이의 집', creatorStudentNumber: 13, imageSrc: '/student-house-designs/삼색 냥이의 집(13번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-6', name: '소문의 낙원', creatorStudentNumber: 6, imageSrc: '/student-house-designs/소문의 낙원(6번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-16', name: '지이입', creatorStudentNumber: 16, imageSrc: '/student-house-designs/지이입(16번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-4', name: '초록 집', creatorStudentNumber: 4, imageSrc: '/student-house-designs/초록 집(4번).png', price: 100, stagePosition: { width: 30, left: 50, bottom: 20 } },
  { id: 'student-house-11', name: '금물에다 집', creatorStudentNumber: 11, imageSrc: '/student-house-designs/금물에다 집(11번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 11 } },
  { id: 'student-house-12', name: '2층 굴인형 집', creatorStudentNumber: 12, imageSrc: '/student-house-designs/2층 굴인형 집(12번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-8', name: '빵상', creatorStudentNumber: 8, imageSrc: '/student-house-designs/빵상(8번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-20', name: '성', creatorStudentNumber: 20, imageSrc: '/student-house-designs/성(20번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 11 } },
  { id: 'student-house-15', name: '알록달록 집', creatorStudentNumber: 15, imageSrc: '/student-house-designs/알록달록 집(15번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-7', name: '좋은 집', creatorStudentNumber: 7, imageSrc: '/student-house-designs/좋은 집(7번).png', price: 100, stagePosition: { width: 43, left: 50, bottom: 20 } },
  { id: 'student-house-21', name: '가나디 집', creatorStudentNumber: 21, imageSrc: '/student-house-designs/가나디 집(21번).png', price: 100, stagePosition: { width: 38, height: 64, left: 50, bottom: 26 } },
  { id: 'student-house-23', name: '거북이 집', creatorStudentNumber: 23, imageSrc: '/student-house-designs/거북이 집(23번).png', price: 100, stagePosition: { width: 38, height: 64, left: 50, bottom: 26 } },
  { id: 'pink-cottage', name: '달콤한 분홍집', imageSrc: '/student-house-designs/pink-cottage.png', price: 100, stagePosition: { width: 40.47, left: 49.43, bottom: 21.67 } },
  { id: 'orange-roof-cottage', name: '꽃창가 주황집', imageSrc: '/student-house-designs/orange-roof-cottage.png', price: 100, stagePosition: { width: 36.59, left: 49.62, bottom: 22.55 } },
  { id: 'pink-heart-house', name: '분홍 하트집', imageSrc: '/student-house-designs/pink-heart-house.png', price: 100, stagePosition: { width: 42.36, left: 49, bottom: 21.96 } },
  { id: 'blue-roof-house', name: '푸른 기와집', imageSrc: '/student-house-designs/blue-roof-house.png', price: 100, stagePosition: { width: 38.5, left: 49.07, bottom: 19.18 } },
  { id: 'mint-heart-house', name: '민트 하트집', imageSrc: '/student-house-designs/mint-heart-house.png', price: 100, stagePosition: { width: 39.52, left: 49.39, bottom: 21.28 } },
  { id: 'purple-heart-house', name: '보랏빛 꽃집', imageSrc: '/student-house-designs/purple-heart-house.png', price: 100, stagePosition: { width: 38.3, left: 49.33, bottom: 18.82 } },
  { id: 'teal-roof-house', name: '청록 기와집', imageSrc: '/student-house-designs/teal-roof-house.png', price: 100, stagePosition: { width: 35.59, left: 48.93, bottom: 19.92 } },
  { id: 'golden-roof-house', name: '황금 지붕집', imageSrc: '/student-house-designs/golden-roof-house.png', price: 100, stagePosition: { width: 38.53, left: 49.76, bottom: 19.23 } },
  { id: 'coral-teal-house', name: '산호빛 지붕집', imageSrc: '/student-house-designs/coral-teal-house.png', price: 100, stagePosition: { width: 41.06, left: 49.56, bottom: 20.83 } },
  { id: 'modern-house', name: '모던 정원집', imageSrc: '/student-house-designs/modern-house.png', price: 100, stagePosition: { width: 43.37, left: 49.97, bottom: 21.85 } },
  { id: 'stone-cottage', name: '돌담 오두막', imageSrc: '/student-house-designs/stone-cottage.png', price: 100, stagePosition: { width: 51.38, left: 49.71, bottom: 19.18 } },
  { id: 'two-story-house', name: '이층 꽃집', imageSrc: '/student-house-designs/two-story-house.png', price: 100, stagePosition: { width: 36.72, left: 49, bottom: 21.14 } },
  { id: 'blue-wing-house', name: '푸른 날개집', imageSrc: '/student-house-designs/blue-wing-house.png', price: 100, stagePosition: { width: 40.36, left: 49.33, bottom: 20.97 } },
] as const;

export const STUDENT_STOCKS = [
  { id: 'sunny', name: '냠냠푸드', emoji: '🍽️', basePrice: 15 },
  { id: 'sprout', name: '팡팡게임즈', emoji: '🎮', basePrice: 25 },
  { id: 'cloud', name: '척척테크', emoji: '💻', basePrice: 35 },
  { id: 'star', name: '반짝엔터', emoji: '✨', basePrice: 20 },
] as const;

export type StudentShopItemId = string;
export type StudentStockId = (typeof STUDENT_STOCKS)[number]['id'];
export type StudentInvestmentStage = 'big_rise' | 'rise' | 'flat' | 'fall' | 'big_fall';
export type StudentInvestmentRounding = 'round' | 'floor' | 'ceil';
export type StudentCharacterPrizeId = (typeof STUDENT_CHARACTER_SKINS)[number]['id'];
export type StudentHouseDesignId = (typeof STUDENT_HOUSE_DESIGNS)[number]['id'];
export type StudentCustomHouseTheme = 'natural' | 'blue' | 'green';

export interface StudentCustomHouseDesign {
  name: string;
  theme: StudentCustomHouseTheme;
}

export interface PendingTeacherDeduction {
  readonly id: string;
  readonly settlementRequestId: string;
  readonly amount: number;
  readonly teacherReason: string;
  readonly createdAt: string;
  readonly settleAt?: 'weekly';
  readonly penaltyTier?: PenaltyTier;
}

export const normalizePendingTeacherDeductions = (value: unknown): PendingTeacherDeduction[] => {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const source: Record<string, unknown> = Object.fromEntries(Object.entries(item));
    if (typeof source.id !== 'string' || !/^[a-zA-Z0-9_-]{1,200}$/.test(source.id)
      || typeof source.settlementRequestId !== 'string' || !/^pending-[a-zA-Z0-9_-]{1,40}$/.test(source.settlementRequestId)
      || seen.has(source.id) || typeof source.amount !== 'number' || !Number.isInteger(source.amount)
      || source.amount < 1 || source.amount > 999999 || typeof source.teacherReason !== 'string'
      || source.teacherReason.trim().length === 0 || typeof source.createdAt !== 'string'
      || !Number.isFinite(Date.parse(source.createdAt))) return [];
    seen.add(source.id);
    return [{
      id: source.id, settlementRequestId: source.settlementRequestId, amount: source.amount,
      teacherReason: source.teacherReason.trim().slice(0, 60), createdAt: source.createdAt,
      ...(source.settleAt === 'weekly' ? { settleAt: 'weekly' as const } : {}),
      ...(isPenaltyTier(source.penaltyTier) ? { penaltyTier: source.penaltyTier } : {}),
    }];
  });
};

export const getPendingTeacherDeductionAmount = (deductions: readonly PendingTeacherDeduction[]): number => (
  deductions.reduce((sum, deduction) => sum + deduction.amount, 0)
);

export const getStudentAvailableBalance = (
  wallet: number,
  state: Pick<StudentEconomyState, 'pendingDeductions'>,
  reservedBidAmount: number,
): number => Math.max(0, wallet - reservedBidAmount - getPendingTeacherDeductionAmount(state.pendingDeductions));

export interface StudentEconomyState {
  pendingDeductions: PendingTeacherDeduction[];
  deposit: number;
  deposits: StudentDeposit[];
  savings: number;
  loan: number;
  loanPrincipal: number;
  loanDueDate: string | null;
  lastTransferDateKey: string | null;
  lastTransferRecipientNumber: number | null;
  inventory: Record<StudentShopItemId, number>;
  holdings: Partial<Record<StudentStockId, number>>;
  stockPurchases: Partial<Record<StudentStockId, StudentStockPurchase>>;
  investments: Partial<Record<StudentStockId, StudentInvestmentPosition>>;
  ownedCharacterIds: StudentCharacterPrizeId[];
  activeCharacterId: StudentCharacterPrizeId | null;
  characterFreeDrawAvailable: boolean;
  pendingCharacterChoice: StudentCharacterChoice | null;
  halloweenCharacterClaimed: boolean;
  christmas2026Claimed: boolean;
  ownedHouseIds: StudentHouseDesignId[];
  activeHouseId: StudentHouseDesignId | 'custom' | null;
  hasCustomHouseCoupon: boolean;
  customHouseDesign: StudentCustomHouseDesign | null;
  processedRequestIds: string[];
}

export interface StudentCharacterChoice {
  drawRequestId: string;
  characterIds: StudentCharacterPrizeId[];
}

export interface StudentDeposit {
  id: string;
  principal: number;
  openedOn: string;
  maturityDate: string;
  interest: number;
}

export type StudentEconomyStates = Record<string, StudentEconomyState>;

export interface StudentStockPurchase {
  dateKey: string;
  price: number;
}

export interface StudentInvestmentPosition {
  investedAmount: number;
  currentAmount: number;
  lastSettledDateKey: string;
  lastChangeAmount: number;
  lastStage: StudentInvestmentStage;
}

export interface StudentInvestmentSettings {
  multipliers: Record<StudentInvestmentStage, number>;
  rounding: StudentInvestmentRounding;
  minimumAmount: number;
  maximumAmount: number;
}

export const DEFAULT_STUDENT_INVESTMENT_SETTINGS: StudentInvestmentSettings = {
  multipliers: { big_rise: 1.2, rise: 1.1, flat: 1, fall: 0.9, big_fall: 0.8 },
  rounding: 'round',
  minimumAmount: 5,
  maximumAmount: 500,
};

const INVESTMENT_STAGE_PRESENTATION: Record<StudentInvestmentStage, { symbol: string; studentLabel: string }> = {
  big_rise: { symbol: '▲▲', studentLabel: '많이 올랐어요' },
  rise: { symbol: '▲', studentLabel: '올랐어요' },
  flat: { symbol: '─', studentLabel: '그대로예요' },
  fall: { symbol: '▼', studentLabel: '내렸어요' },
  big_fall: { symbol: '▼▼', studentLabel: '많이 내렸어요' },
};

export const getInvestmentStagePresentation = (stage: StudentInvestmentStage) => INVESTMENT_STAGE_PRESENTATION[stage];

export const investmentPercentToMultiplier = (percent: number) => (
  1 + Math.max(-50, Math.min(50, Math.round(percent))) / 100
);

export const investmentMultiplierToPercent = (multiplier: number) => (
  Math.max(-50, Math.min(50, Math.round((multiplier - 1) * 100)))
);

export const getInvestmentStageFromPercent = (percent: number): StudentInvestmentStage => {
  const normalizedPercent = Math.max(-50, Math.min(50, Math.round(percent)));
  if (normalizedPercent >= 30) return 'big_rise';
  if (normalizedPercent > 0) return 'rise';
  if (normalizedPercent <= -30) return 'big_fall';
  if (normalizedPercent < 0) return 'fall';
  return 'flat';
};

export const getInvestmentWeekDateKeys = (dateKey: string) => {
  const selectedDate = new Date(`${dateKey}T12:00:00Z`);
  const selectedDay = selectedDate.getUTCDay();
  const daysFromMonday = selectedDay === 0 ? 6 : selectedDay - 1;
  selectedDate.setUTCDate(selectedDate.getUTCDate() - daysFromMonday);
  return Array.from({ length: 5 }, (_, index) => {
    const weekday = new Date(selectedDate);
    weekday.setUTCDate(selectedDate.getUTCDate() + index);
    return weekday.toISOString().slice(0, 10);
  });
};

export const calculateInvestmentAmount = (
  amount: number,
  multiplier: number,
  rounding: StudentInvestmentRounding,
) => Math.max(0, Math[rounding](amount * multiplier));

export interface StudentStockMarketEntry {
  dateKey: string;
  stage: StudentInvestmentStage;
  returnPercent?: number;
  isClosed?: boolean;
  comment: string;
}

export type StudentStockMarket = Partial<Record<StudentStockId, StudentStockMarketEntry[]>> & {
  settings?: StudentInvestmentSettings;
};

export type StudentEconomyAction =
  | { type: 'deposit'; amount: number }
  | { type: 'withdraw'; amount: number }
  | { type: 'save'; amount: number }
  | { type: 'open_deposit'; amount: number; dateKey: string }
  | { type: 'close_deposit'; depositId: string }
  | { type: 'claim_deposit'; depositId: string; dateKey: string }
  | { type: 'borrow'; amount: number; dateKey?: string }
  | { type: 'repay'; amount: number }
  | { type: 'settle_overdue_loan' }
  | { type: 'transfer'; amount: number; recipientNumber: number; dateKey: string }
  | { type: 'buy_item'; itemId: StudentShopItemId }
  | { type: 'draw_character' }
  | { type: 'choose_draw_character'; drawRequestId: string; characterId: StudentCharacterPrizeId }
  | { type: 'select_character'; characterId: StudentCharacterPrizeId | null }
  | { type: 'claim_christmas_character'; characterId: StudentCharacterPrizeId }
  | { type: 'claim_halloween_character'; characterId: StudentCharacterPrizeId }
  | { type: 'buy_house'; houseId: StudentHouseDesignId }
  | { type: 'select_house'; houseId: StudentHouseDesignId | 'custom' | null }
  | { type: 'buy_custom_house_coupon' }
  | { type: 'register_custom_house'; name: string; theme: StudentCustomHouseTheme }
  | { type: 'invest'; stockId: StudentStockId; amount: number; dateKey: string }
  | { type: 'withdraw_investment'; stockId: StudentStockId; dateKey: string }
  | { type: 'settle_investments'; dateKey: string };

export interface StudentEconomyResult {
  state: StudentEconomyState;
  wallet: number;
  reason: CurrencyHistoryReason;
  message: string;
  applied: boolean;
  /** 지갑과 본인 예금·투자·대출 사이에서 옮긴 원금(지갑 기준 부호). 이자·투자 손익은 포함하지 않는다. */
  ownAccountAmount: number;
  overdueLoan?: { repayment: number; penaltyTier: PenaltyTier };
}

export interface StudentEconomyTaxResult {
  state: StudentEconomyState;
  wallet: number;
}

export interface TeacherCurrencyDeductionResult {
  state: StudentEconomyState;
  wallet: number;
  walletDeduction: number;
  depositDeduction: number;
  investmentDeduction: number;
  applied: boolean;
}

const MAX_PROCESSED_REQUESTS = 24;
const MAX_STOCK_MARKET_HISTORY = 30;
const STOCK_IDS = new Set<string>(STUDENT_STOCKS.map((stock) => stock.id));
const CHARACTER_IDS = new Set<string>(STUDENT_CHARACTER_SKINS.map((character) => character.id));
const HOUSE_IDS = new Set<string>(STUDENT_HOUSE_DESIGNS.map((house) => house.id));
const INVESTMENT_STAGES = new Set<StudentInvestmentStage>(['big_rise', 'rise', 'flat', 'fall', 'big_fall']);

const clampAmount = (value: unknown) => {
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount) ? Math.max(0, Math.min(999_999, Math.floor(amount))) : 0;
};

const isDateKey = (value: unknown): value is string => (
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
);

const addDaysToDateKey = (dateKey: string, days: number) => {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const getDepositMaturityDate = (dateKey: string) => {
  if (!isDateKey(dateKey)) throw new Error('INVALID_BANK_DATE');
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
  if (day === 0 || day === 6) throw new Error('DEPOSIT_NOT_AVAILABLE_TODAY');
  return addDaysToDateKey(dateKey, day === 4 ? 4 : day === 5 ? 3 : 2);
};

export const getRelativeKoreanWeekdayLabel = (referenceDateKey: string, targetDateKey: string) => {
  if (!isDateKey(referenceDateKey) || !isDateKey(targetDateKey)) throw new Error('INVALID_BANK_DATE');
  const referenceDate = new Date(`${referenceDateKey}T12:00:00Z`);
  const targetDate = new Date(`${targetDateKey}T12:00:00Z`);
  const getMonday = (date: Date) => {
    const monday = new Date(date);
    const day = monday.getUTCDay();
    monday.setUTCDate(monday.getUTCDate() - (day === 0 ? 6 : day - 1));
    return monday;
  };
  const weekDifference = Math.round((getMonday(targetDate).getTime() - getMonday(referenceDate).getTime()) / (7 * 24 * 60 * 60 * 1000));
  const weekLabel = weekDifference === 0
    ? '이번주'
    : weekDifference === 1
      ? '다음주'
      : weekDifference === -1
        ? '지난주'
        : weekDifference > 1
          ? `${weekDifference}주 뒤`
          : `${Math.abs(weekDifference)}주 전`;
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][targetDate.getUTCDay()];
  return `${weekLabel} ${weekday}요일`;
};

export const getKoreanDateKey = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const calculateBankInterest = (principal: number) => Math.round(principal * BANK_INTEREST_RATE);

const normalizeStudentDeposits = (value: unknown): StudentDeposit[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return [];
    const source = entry as Record<string, unknown>;
    const id = typeof source.id === 'string' ? source.id : '';
    const principal = clampAmount(source.principal);
    const openedOn = isDateKey(source.openedOn) ? source.openedOn : '';
    const maturityDate = isDateKey(source.maturityDate) ? source.maturityDate : '';
    const interest = clampAmount(source.interest);
    return id && principal > 0 ? [{ id, principal, openedOn, maturityDate, interest }] : [];
  }).slice(-12);
};

const normalizeCountMap = <T extends string>(value: unknown, allowed: Set<string>) => {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return Object.entries(source).reduce<Partial<Record<T, number>>>((result, [key, count]) => {
    if (allowed.has(key)) result[key as T] = clampAmount(count);
    return result;
  }, {});
};

const normalizeInventory = (value: unknown) => {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return Object.entries(source).reduce<Record<string, number>>((result, [key, count]) => {
    if (/^[a-z0-9][a-z0-9_-]{0,63}$/.test(key)) result[key] = clampAmount(count);
    return result;
  }, {});
};

const normalizeIdList = <T extends string>(value: unknown, allowed: Set<string>) => (
  Array.isArray(value)
    ? [...new Set(value.filter((id): id is T => typeof id === 'string' && allowed.has(id)))]
    : []
);

const normalizeStockMarketEntry = (value: unknown): StudentStockMarketEntry | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const source = value as Record<string, unknown>;
  const dateKey = typeof source.dateKey === 'string' ? source.dateKey : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const comment = typeof source.comment === 'string' ? source.comment.trim().slice(0, 120) : '';
  if (source.isClosed === true) return { dateKey, stage: 'flat', isClosed: true, comment };
  const rawAmount = Number(source.changeAmount ?? source.changePercent ?? 0);
  const legacyStage: StudentInvestmentStage = rawAmount >= 5 ? 'big_rise'
    : rawAmount > 0 ? 'rise'
      : rawAmount <= -5 ? 'big_fall'
        : rawAmount < 0 ? 'fall' : 'flat';
  const rawReturnPercent = Number(source.returnPercent);
  const returnPercent = Number.isFinite(rawReturnPercent)
    ? Math.max(-50, Math.min(50, Math.round(rawReturnPercent)))
    : null;
  const stage = returnPercent === null
    ? typeof source.stage === 'string' && INVESTMENT_STAGES.has(source.stage as StudentInvestmentStage)
      ? source.stage as StudentInvestmentStage
      : legacyStage
    : getInvestmentStageFromPercent(returnPercent);
  return returnPercent === null ? { dateKey, stage, comment } : { dateKey, stage, returnPercent, comment };
};

export const normalizeStudentInvestmentSettings = (value: unknown): StudentInvestmentSettings => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
  const rawMultipliers = source.multipliers && typeof source.multipliers === 'object' && !Array.isArray(source.multipliers)
    ? source.multipliers as Record<string, unknown> : {};
  const multipliers = Object.fromEntries([...INVESTMENT_STAGES].map((stage) => {
    const candidate = Number(rawMultipliers[stage]);
    return [stage, Number.isFinite(candidate) && candidate >= 0.5 && candidate <= 1.5 ? candidate : DEFAULT_STUDENT_INVESTMENT_SETTINGS.multipliers[stage]];
  })) as Record<StudentInvestmentStage, number>;
  const minimumAmount = Math.max(1, Math.min(999_999, Math.round(Number(source.minimumAmount) || DEFAULT_STUDENT_INVESTMENT_SETTINGS.minimumAmount)));
  const maximumAmount = Math.max(minimumAmount, Math.min(999_999, Math.round(Number(source.maximumAmount) || DEFAULT_STUDENT_INVESTMENT_SETTINGS.maximumAmount)));
  const rounding = source.rounding === 'floor' || source.rounding === 'ceil' ? source.rounding : 'round';
  return { multipliers, minimumAmount, maximumAmount, rounding };
};

export const normalizeStudentStockMarket = (value: unknown): StudentStockMarket => {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const market = STUDENT_STOCKS.reduce<StudentStockMarket>((result, stock) => {
    const entries = Array.isArray(source[stock.id]) ? source[stock.id] as unknown[] : [];
    const uniqueEntries = new Map<string, StudentStockMarketEntry>();
    entries.forEach((entry) => {
      const normalized = normalizeStockMarketEntry(entry);
      if (normalized) uniqueEntries.set(normalized.dateKey, normalized);
    });
    result[stock.id] = [...uniqueEntries.values()]
      .sort((left, right) => right.dateKey.localeCompare(left.dateKey))
      .slice(0, MAX_STOCK_MARKET_HISTORY);
    return result;
  }, {});
  market.settings = normalizeStudentInvestmentSettings(source.settings);
  return market;
};

export const updateStudentInvestmentSettings = (value: unknown, settings: StudentInvestmentSettings) => ({
  ...normalizeStudentStockMarket(value),
  settings: normalizeStudentInvestmentSettings(settings),
});

export const upsertStudentStockMarketEntry = (
  value: unknown,
  stockId: StudentStockId,
  entry: StudentStockMarketEntry,
) => {
  const market = normalizeStudentStockMarket(value);
  return normalizeStudentStockMarket({
    ...market,
    [stockId]: [...(market[stockId] ?? []), entry],
  });
};

const STUDENT_STOCK_MARKET_STORAGE_KEY = 'school-timer-student-stock-market-v1';

export const loadStoredStudentStockMarket = () => {
  if (typeof window === 'undefined') return normalizeStudentStockMarket(undefined);
  try {
    const raw = window.localStorage.getItem(STUDENT_STOCK_MARKET_STORAGE_KEY);
    return raw === null ? normalizeStudentStockMarket(undefined) : normalizeStudentStockMarket(JSON.parse(raw));
  } catch {
    return normalizeStudentStockMarket(undefined);
  }
};

export const storeStudentStockMarket = (market: unknown) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STUDENT_STOCK_MARKET_STORAGE_KEY, JSON.stringify(normalizeStudentStockMarket(market)));
};

export const normalizeStudentShopCatalog = (value: unknown): StudentShopCatalogItem[] => {
  if (!Array.isArray(value)) return DEFAULT_STUDENT_SHOP_CATALOG.map((item) => ({ ...item }));
  const normalized = value.flatMap((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return [];
    const source = entry as Record<string, unknown>;
    const id = typeof source.id === 'string' ? source.id.trim() : '';
    const name = typeof source.name === 'string' ? source.name.trim().slice(0, 30) : '';
    const price = clampAmount(source.price);
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id) || !name || price < 1) return [];
    return [{ id, name, price, isActive: source.isActive !== false }];
  });
  return normalized.slice(0, 24);
};

const STUDENT_SHOP_CATALOG_STORAGE_KEY = 'school-timer-student-shop-catalog-v1';

export const loadStoredStudentShopCatalog = () => {
  if (typeof window === 'undefined') return normalizeStudentShopCatalog(undefined);
  try {
    const raw = window.localStorage.getItem(STUDENT_SHOP_CATALOG_STORAGE_KEY);
    return raw === null ? normalizeStudentShopCatalog(undefined) : normalizeStudentShopCatalog(JSON.parse(raw));
  } catch {
    return normalizeStudentShopCatalog(undefined);
  }
};

export const storeStudentShopCatalog = (catalog: unknown) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STUDENT_SHOP_CATALOG_STORAGE_KEY, JSON.stringify(normalizeStudentShopCatalog(catalog)));
};

export const createStudentEconomyState = (): StudentEconomyState => ({
  pendingDeductions: [],
  deposit: 0,
  deposits: [],
  savings: 0,
  loan: 0,
  loanPrincipal: 0,
  loanDueDate: null,
  lastTransferDateKey: null,
  lastTransferRecipientNumber: null,
  inventory: {},
  holdings: {},
  stockPurchases: {},
  investments: {},
  ownedCharacterIds: [],
  activeCharacterId: null,
  characterFreeDrawAvailable: true,
  pendingCharacterChoice: null,
  halloweenCharacterClaimed: false,
  christmas2026Claimed: false,
  ownedHouseIds: [],
  activeHouseId: null,
  hasCustomHouseCoupon: false,
  customHouseDesign: null,
  processedRequestIds: [],
});

export const normalizeStudentEconomyState = (value: unknown): StudentEconomyState => {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const deposits = normalizeStudentDeposits(source.deposits);
  const legacyDeposit = deposits.length === 0 ? clampAmount(source.deposit) : 0;
  const normalizedDeposits = legacyDeposit > 0
    ? [{ id: 'legacy-deposit', principal: legacyDeposit, openedOn: '', maturityDate: '', interest: 0 }]
    : deposits;
  const loan = clampAmount(source.loan);
  const storedLoanPrincipal = clampAmount(source.loanPrincipal);
  const loanPrincipal = loan === 0
    ? 0
    : Math.min(loan, storedLoanPrincipal || Math.floor((loan * 10) / 11));
  const ownedCharacterIds = normalizeIdList<StudentCharacterPrizeId>(source.ownedCharacterIds, CHARACTER_IDS);
  const choice = source.pendingCharacterChoice;
  const candidate = choice && typeof choice === 'object' && !Array.isArray(choice)
    ? choice as Record<string, unknown> : {};
  const characterIds = normalizeIdList<StudentCharacterPrizeId>(candidate.characterIds, CHARACTER_IDS)
    .filter((id) => !ownedCharacterIds.includes(id)).slice(0, 3);
  return {
    pendingDeductions: normalizePendingTeacherDeductions(source.pendingDeductions),
    deposit: normalizedDeposits.reduce((sum, deposit) => sum + deposit.principal, 0),
    deposits: normalizedDeposits,
    savings: clampAmount(source.savings),
    loan,
    loanPrincipal,
    loanDueDate: isDateKey(source.loanDueDate) ? source.loanDueDate : null,
    lastTransferDateKey: isDateKey(source.lastTransferDateKey) ? source.lastTransferDateKey : null,
    lastTransferRecipientNumber: typeof source.lastTransferRecipientNumber === 'number'
      && Number.isInteger(source.lastTransferRecipientNumber)
      && source.lastTransferRecipientNumber >= 1
      && source.lastTransferRecipientNumber <= 23
      ? source.lastTransferRecipientNumber
      : null,
    inventory: normalizeInventory(source.inventory),
    holdings: normalizeCountMap<StudentStockId>(source.holdings, STOCK_IDS),
    stockPurchases: normalizeStudentStockPurchases(source.stockPurchases),
    investments: normalizeStudentInvestments(source.investments),
    ownedCharacterIds,
    activeCharacterId: typeof source.activeCharacterId === 'string' && CHARACTER_IDS.has(source.activeCharacterId)
      ? source.activeCharacterId as StudentCharacterPrizeId
      : null,
    characterFreeDrawAvailable: source.characterFreeDrawAvailable !== false,
    pendingCharacterChoice: typeof candidate.drawRequestId === 'string'
      && candidate.drawRequestId.length >= 8 && candidate.drawRequestId.length <= 160
      && /^[a-zA-Z0-9-]+$/.test(candidate.drawRequestId) && characterIds.length > 0
      ? { drawRequestId: candidate.drawRequestId, characterIds } : null,
    halloweenCharacterClaimed: source.halloweenCharacterClaimed === true,
    christmas2026Claimed: source.christmas2026Claimed === true
      || CHRISTMAS_GOMA_SKINS.some(skin => ownedCharacterIds.includes(skin.id)),
    ownedHouseIds: normalizeIdList<StudentHouseDesignId>(source.ownedHouseIds, HOUSE_IDS),
    activeHouseId: source.activeHouseId === 'custom' || (typeof source.activeHouseId === 'string' && HOUSE_IDS.has(source.activeHouseId))
      ? source.activeHouseId as StudentHouseDesignId | 'custom'
      : null,
    hasCustomHouseCoupon: source.hasCustomHouseCoupon === true,
    customHouseDesign: source.customHouseDesign && typeof source.customHouseDesign === 'object' && !Array.isArray(source.customHouseDesign)
      && typeof (source.customHouseDesign as Record<string, unknown>).name === 'string'
      && ['natural', 'blue', 'green'].includes(String((source.customHouseDesign as Record<string, unknown>).theme))
      ? {
          name: String((source.customHouseDesign as Record<string, unknown>).name).trim().slice(0, 20),
          theme: (source.customHouseDesign as Record<string, unknown>).theme as StudentCustomHouseTheme,
        }
      : null,
    processedRequestIds: Array.isArray(source.processedRequestIds)
      ? source.processedRequestIds.filter((id): id is string => typeof id === 'string').slice(-MAX_PROCESSED_REQUESTS)
      : [],
  };
};

export const normalizeStudentEconomyStates = (value: unknown): StudentEconomyStates => {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return Object.entries(source).reduce<StudentEconomyStates>((states, [studentKey, state]) => {
    if (studentKey === String(Number(studentKey)) && isPersistedStudentNumber(Number(studentKey))) {
      states[studentKey] = normalizeStudentEconomyState(state);
    }
    return states;
  }, {});
};

export const getStudentEconomyState = (states: unknown, studentNumber: number) => (
  normalizeStudentEconomyStates(states)[String(studentNumber)] ?? createStudentEconomyState()
);

export const getStudentShopPurchaseLabels = (value: unknown, catalogValue: unknown) => {
  const state = normalizeStudentEconomyState(value);
  const catalog = normalizeStudentShopCatalog(catalogValue);
  return [
    ...catalog.flatMap((item) => (state.inventory[item.id] ?? 0) > 0 ? [`${item.name} ${state.inventory[item.id]}개`] : []),
    ...((state.inventory.house_repair ?? 0) > 0 ? ['집 고치기'] : []),
    ...(state.hasCustomHouseCoupon ? ['집 건축하기'] : []),
  ];
};

export const applyStudentEconomyTax = ({ state: rawState, wallet: rawWallet }: StudentEconomyTaxResult): StudentEconomyTaxResult => {
  const state = normalizeStudentEconomyState(rawState);
  const wallet = clampAmount(rawWallet);
  const depositPrincipal = state.deposits.reduce((sum, deposit) => sum + deposit.principal, 0);
  const taxableAmount = Math.max(0, wallet + depositPrincipal - state.loanPrincipal);
  let remainingTax = Math.floor(taxableAmount / 2);
  const walletTax = Math.min(wallet, remainingTax);
  remainingTax -= walletTax;
  const deposits = state.deposits.flatMap((deposit) => {
    const tax = Math.min(deposit.principal, remainingTax);
    remainingTax -= tax;
    const principal = deposit.principal - tax;
    return principal > 0 ? [{ ...deposit, principal, interest: calculateBankInterest(principal) }] : [];
  });
  return {
    wallet: wallet - walletTax,
    state: {
      ...state,
      deposit: deposits.reduce((sum, deposit) => sum + deposit.principal, 0),
      deposits,
    },
  };
};

const hashText = (value: string) => Array.from(value).reduce((hash, character) => (
  (hash * 31 + character.charCodeAt(0)) >>> 0
), 7);

const shuffleWithSeed = <T,>(items: readonly T[], seedSource: string) => {
  let seed = hashText(seedSource);
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(next() * (index + 1));
    const current = shuffled[index];
    const swap = shuffled[swapIndex];
    if (current === undefined || swap === undefined) continue;
    shuffled[index] = swap;
    shuffled[swapIndex] = current;
  }
  return shuffled;
};

export const orderStudentHouseShopCatalog = (
  dateKey: string,
  ownedHouseIds: readonly string[] = [],
) => {
  const studentHouses = STUDENT_HOUSE_DESIGNS.filter((house) => 'creatorStudentNumber' in house);
  const catalogHouses = STUDENT_HOUSE_DESIGNS.filter((house) => !('creatorStudentNumber' in house));
  const ordered = [...shuffleWithSeed(studentHouses, `student-house-shop:${dateKey}`), ...catalogHouses];
  if (ownedHouseIds.length === 0) return ordered;
  return [...ordered].sort((left, right) => (
    Number(ownedHouseIds.includes(left.id)) - Number(ownedHouseIds.includes(right.id))
  ));
};

export const orderTeacherHouseShopCatalog = () => {
  const studentHouses = STUDENT_HOUSE_DESIGNS
    .filter((house) => 'creatorStudentNumber' in house)
    .slice()
    .sort((left, right) => left.creatorStudentNumber - right.creatorStudentNumber);
  const catalogHouses = STUDENT_HOUSE_DESIGNS.filter((house) => !('creatorStudentNumber' in house));
  return [...studentHouses, ...catalogHouses];
};

export const getDailyStockQuotes = (dateKey: string, marketValue?: unknown) => {
  const market = normalizeStudentStockMarket(marketValue);
  return STUDENT_STOCKS.map((stock) => {
    const history = (market[stock.id] ?? []).filter((entry) => entry.dateKey <= dateKey);
    const currentEntry = history.find((entry) => entry.dateKey === dateKey) ?? null;
    return {
      ...stock,
      stage: currentEntry?.stage ?? 'flat',
      isClosed: !isWeekdayDateKey(dateKey) || currentEntry?.isClosed === true,
      changeAmount: currentEntry?.stage === 'big_rise' ? 2 : currentEntry?.stage === 'rise' ? 1 : currentEntry?.stage === 'fall' ? -1 : currentEntry?.stage === 'big_fall' ? -2 : 0,
      comment: currentEntry?.comment ?? '',
      history,
    };
  });
};

const normalizeStudentInvestments = (value: unknown) => {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
  return STUDENT_STOCKS.reduce<Partial<Record<StudentStockId, StudentInvestmentPosition>>>((positions, stock) => {
    const raw = source[stock.id];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return positions;
    const position = raw as Record<string, unknown>;
    const investedAmount = clampAmount(position.investedAmount);
    const currentAmount = clampAmount(position.currentAmount);
    const lastSettledDateKey = typeof position.lastSettledDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(position.lastSettledDateKey) ? position.lastSettledDateKey : '';
    const lastStage = typeof position.lastStage === 'string' && INVESTMENT_STAGES.has(position.lastStage as StudentInvestmentStage) ? position.lastStage as StudentInvestmentStage : 'flat';
    const lastChangeAmount = Number.isFinite(Number(position.lastChangeAmount)) ? Math.round(Number(position.lastChangeAmount)) : 0;
    if (investedAmount > 0 && currentAmount >= 0 && lastSettledDateKey) positions[stock.id] = { investedAmount, currentAmount, lastSettledDateKey, lastChangeAmount, lastStage };
    return positions;
  }, {});
};

const isWeekdayDateKey = (dateKey: string) => {
  const day = new Date(`${dateKey}T12:00:00Z`).getUTCDay();
  return day >= 1 && day <= 5;
};

export const isStudentStockMarketClosed = (dateKey: string, stockId: StudentStockId, marketValue: unknown) => (
  !isWeekdayDateKey(dateKey)
  || normalizeStudentStockMarket(marketValue)[stockId]?.some(entry => entry.dateKey === dateKey && entry.isClosed === true) === true
);

const getPendingWeekdayDateKeys = (afterDateKey: string, throughDateKey: string) => {
  const cursor = new Date(`${afterDateKey}T12:00:00Z`);
  const end = new Date(`${throughDateKey}T12:00:00Z`);
  const dateKeys: string[] = [];
  cursor.setUTCDate(cursor.getUTCDate() + 1);
  while (cursor <= end) {
    const dateKey = cursor.toISOString().slice(0, 10);
    if (isWeekdayDateKey(dateKey)) dateKeys.push(dateKey);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dateKeys;
};

export const settleStudentInvestments = (state: StudentEconomyState, dateKey: string, marketValue: unknown) => {
  const market = normalizeStudentStockMarket(marketValue);
  const settings = market.settings ?? DEFAULT_STUDENT_INVESTMENT_SETTINGS;
  const investments = { ...state.investments };
  STUDENT_STOCKS.forEach((stock) => {
    const current = investments[stock.id];
    if (!current) return;
    let next = current;
    getPendingWeekdayDateKeys(current.lastSettledDateKey, dateKey).forEach((pendingDateKey) => {
      const entry = (market[stock.id] ?? []).find((candidate) => candidate.dateKey === pendingDateKey);
      if (entry?.isClosed) {
        next = { ...next, lastChangeAmount: 0, lastStage: 'flat', lastSettledDateKey: pendingDateKey };
        return;
      }
      const stage = entry?.stage ?? 'flat';
      const multiplier = entry?.returnPercent === undefined
        ? settings.multipliers[stage]
        : investmentPercentToMultiplier(entry.returnPercent);
      const nextAmount = calculateInvestmentAmount(next.currentAmount, multiplier, settings.rounding);
      next = { ...next, currentAmount: nextAmount, lastChangeAmount: nextAmount - next.currentAmount, lastStage: stage, lastSettledDateKey: pendingDateKey };
    });
    investments[stock.id] = next;
  });
  return { ...state, investments };
};

const normalizeStudentStockPurchases = (value: unknown) => {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return STUDENT_STOCKS.reduce<Partial<Record<StudentStockId, StudentStockPurchase>>>((purchases, stock) => {
    const rawPurchase = source[stock.id];
    if (!rawPurchase || typeof rawPurchase !== 'object' || Array.isArray(rawPurchase)) return purchases;
    const purchase = rawPurchase as Record<string, unknown>;
    const dateKey = typeof purchase.dateKey === 'string' ? purchase.dateKey : '';
    const price = clampAmount(purchase.price);
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && price > 0) purchases[stock.id] = { dateKey, price };
    return purchases;
  }, {});
};

const assertTransactionAmount = (amount: number) => {
  if (!Number.isInteger(amount) || amount < STUDENT_ECONOMY_AMOUNT_STEP || amount > STUDENT_ECONOMY_AMOUNT_MAX) {
    throw new Error('INVALID_ECONOMY_AMOUNT');
  }
};

export const getStudentInvestmentBalance = (state: Pick<StudentEconomyState, 'investments'> | undefined): number => (
  STUDENT_STOCKS.reduce((sum, stock) => sum + (state?.investments[stock.id]?.currentAmount ?? 0), 0)
);

export const applyTeacherCurrencyDeduction = ({
  state: rawState,
  wallet: rawWallet,
  amount,
  requestId,
}: {
  state: unknown;
  wallet: number;
  amount: number;
  requestId: string;
}): TeacherCurrencyDeductionResult => {
  const state = normalizeStudentEconomyState(rawState);
  const wallet = clampAmount(rawWallet);
  if (state.processedRequestIds.includes(requestId)) {
    return { state, wallet, walletDeduction: 0, depositDeduction: 0, investmentDeduction: 0, applied: false };
  }
  if (!Number.isInteger(amount) || amount <= 0 || amount > 999_999 || requestId.trim().length === 0) {
    throw new Error('INVALID_TEACHER_DEDUCTION');
  }
  if (wallet + state.deposit + getStudentInvestmentBalance(state) < amount) throw new Error('INSUFFICIENT_STUDENT_ASSETS');

  const walletDeduction = Math.min(wallet, amount);
  const depositDeduction = Math.min(state.deposit, amount - walletDeduction);
  const investmentDeduction = amount - walletDeduction - depositDeduction;
  let remainingDepositDeduction = depositDeduction;
  const deposits = state.deposits.flatMap((deposit) => {
    if (remainingDepositDeduction === 0) return [deposit];
    const deduction = Math.min(deposit.principal, remainingDepositDeduction);
    remainingDepositDeduction -= deduction;
    const principal = deposit.principal - deduction;
    return principal > 0
      ? [{ ...deposit, principal, interest: calculateBankInterest(principal) }]
      : [];
  });

  const investments = { ...state.investments };
  let remainingInvestmentDeduction = investmentDeduction;
  for (const stock of STUDENT_STOCKS) {
    const position = investments[stock.id];
    if (!position || remainingInvestmentDeduction === 0 || position.currentAmount === 0) continue;
    const deduction = Math.min(position.currentAmount, remainingInvestmentDeduction);
    remainingInvestmentDeduction -= deduction;
    const currentAmount = position.currentAmount - deduction;
    if (currentAmount === 0) delete investments[stock.id];
    else investments[stock.id] = {
      ...position,
      currentAmount,
      investedAmount: Math.max(1, Math.round(position.investedAmount * currentAmount / position.currentAmount)),
      lastChangeAmount: Math.round(position.lastChangeAmount * currentAmount / position.currentAmount),
    };
  }

  return {
    state: {
      ...state,
      deposit: deposits.reduce((sum, deposit) => sum + deposit.principal, 0),
      deposits,
      investments,
      processedRequestIds: [...state.processedRequestIds, requestId].slice(-MAX_PROCESSED_REQUESTS),
    },
    wallet: wallet - walletDeduction,
    walletDeduction,
    depositDeduction,
    investmentDeduction,
    applied: true,
  };
};

export const applyStudentEconomyAction = ({
  state: rawState,
  action,
  wallet,
  availableWallet,
  requestId,
  studentNumber,
  shopCatalog,
  stockMarket,
  characterDrawRoll,
  todayDateKey = getKoreanDateKey(),
}: {
  state: unknown;
  action: StudentEconomyAction;
  wallet: number;
  availableWallet: number;
  requestId: string;
  studentNumber?: number;
  shopCatalog?: unknown;
  stockMarket?: unknown;
  characterDrawRoll?: number;
  todayDateKey?: string;
}): StudentEconomyResult => {
  const state = normalizeStudentEconomyState(rawState);
  if (state.processedRequestIds.includes(requestId)) {
    return { state, wallet, reason: 'bank_transfer', message: '이미 처리되었습니다.', applied: false, ownAccountAmount: 0 };
  }

  let nextState = state;
  let nextWallet = wallet;
  let reason: CurrencyHistoryReason = 'bank_transfer';
  let message = '';
  let ownAccountAmount = 0;
  const spend = (amount: number) => {
    if (availableWallet - getPendingTeacherDeductionAmount(state.pendingDeductions) < amount) throw new Error('INSUFFICIENT_AVAILABLE_CURRENCY');
    nextWallet -= amount;
  };

  if (action.type === 'settle_overdue_loan') {
    if (state.loan === 0 || !state.loanDueDate || state.loanDueDate >= todayDateKey) {
      return { state, wallet, reason, message: '', applied: false, ownAccountAmount: 0 };
    }
    const pending = {
      id: requestId,
      settlementRequestId: `pending-${crypto.randomUUID()}`,
      amount: state.loan,
      teacherReason: `대출 기한 지남 · 상환 ${state.loan}고마`,
      createdAt: new Date().toISOString(),
      settleAt: 'weekly' as const,
    };
    return {
      state: { ...state, loan: 0, loanPrincipal: 0, loanDueDate: null,
        pendingDeductions: [...state.pendingDeductions, pending],
        processedRequestIds: [...state.processedRequestIds, requestId].slice(-MAX_PROCESSED_REQUESTS) },
      wallet, reason, message: '연체 금액을 차감 대기로 옮겼습니다.', applied: true, ownAccountAmount: 0,
      overdueLoan: { repayment: state.loan, penaltyTier: 1 as const },
    };
  }

  if (action.type === 'open_deposit') {
    if (!Number.isInteger(action.amount) || action.amount < STUDENT_DEPOSIT_MINIMUM) {
      throw new Error('INVALID_BANK_AMOUNT');
    }
    const maturityDate = getDepositMaturityDate(action.dateKey);
    spend(action.amount);
    const interest = calculateBankInterest(action.amount);
    const deposit = {
      id: requestId,
      principal: action.amount,
      openedOn: action.dateKey,
      maturityDate,
      interest,
    };
    ownAccountAmount = -action.amount;
    nextState = { ...state, deposit: state.deposit + action.amount, deposits: [...state.deposits, deposit] };
    message = `${action.amount}\u00a0고마를 맡겼습니다. ${getRelativeKoreanWeekdayLabel(action.dateKey, maturityDate)}에 ${action.amount + interest}\u00a0고마를 받을 수\u00a0있습니다.`;
  } else if (action.type === 'close_deposit') {
    const deposit = state.deposits.find((candidate) => candidate.id === action.depositId);
    if (!deposit) throw new Error('DEPOSIT_NOT_FOUND');
    nextWallet += deposit.principal;
    ownAccountAmount = deposit.principal;
    nextState = {
      ...state,
      deposit: state.deposit - deposit.principal,
      deposits: state.deposits.filter((candidate) => candidate.id !== deposit.id),
    };
    message = `${deposit.principal} 고마를 찾았습니다. 중도 해지라 이자는 받지 못합니다.`;
  } else if (action.type === 'claim_deposit') {
    const deposit = state.deposits.find((candidate) => candidate.id === action.depositId);
    if (!deposit) throw new Error('DEPOSIT_NOT_FOUND');
    if (!deposit.maturityDate || action.dateKey < deposit.maturityDate) throw new Error('DEPOSIT_NOT_MATURED');
    nextWallet += deposit.principal + deposit.interest;
    ownAccountAmount = deposit.principal;
    nextState = {
      ...state,
      deposit: state.deposit - deposit.principal,
      deposits: state.deposits.filter((candidate) => candidate.id !== deposit.id),
    };
    message = `${deposit.principal + deposit.interest} 고마를 받았습니다.`;
  } else if (action.type === 'transfer') {
    if (!Number.isInteger(action.amount) || action.amount < 1) throw new Error('INVALID_ECONOMY_AMOUNT');
    if (action.amount > STUDENT_TRANSFER_MAXIMUM) throw new Error('TRANSFER_AMOUNT_LIMIT_EXCEEDED');
    if (!Number.isInteger(action.recipientNumber) || action.recipientNumber < 1 || action.recipientNumber > 23) throw new Error('INVALID_TRANSFER_RECIPIENT');
    if (state.lastTransferDateKey === action.dateKey) throw new Error('TRANSFER_DAILY_LIMIT_REACHED');
    spend(action.amount);
    nextState = {
      ...state,
      lastTransferDateKey: action.dateKey,
      lastTransferRecipientNumber: action.recipientNumber,
    };
    message = `${action.recipientNumber}번에게 ${action.amount} 고마를 보냈습니다.`;
  } else if (action.type === 'deposit' || action.type === 'save') {
    if (action.type === 'deposit' && action.amount < STUDENT_DEPOSIT_MINIMUM) throw new Error('INVALID_BANK_AMOUNT');
    assertTransactionAmount(action.amount);
    spend(action.amount);
    ownAccountAmount = -action.amount;
    nextState = { ...state, [action.type === 'deposit' ? 'deposit' : 'savings']: state[action.type === 'deposit' ? 'deposit' : 'savings'] + action.amount };
    message = `${action.amount} 고마를 맡겼습니다.`;
  } else if (action.type === 'withdraw') {
    assertTransactionAmount(action.amount);
    if (state.deposit < action.amount) throw new Error('INSUFFICIENT_BANK_BALANCE');
    nextWallet += action.amount;
    ownAccountAmount = action.amount;
    let remainingWithdrawal = action.amount;
    const deposits = state.deposits.flatMap((deposit) => {
      if (remainingWithdrawal === 0) return [deposit];
      const withdrawn = Math.min(deposit.principal, remainingWithdrawal);
      remainingWithdrawal -= withdrawn;
      const principal = deposit.principal - withdrawn;
      return principal > 0 ? [{ ...deposit, principal, interest: principal === deposit.principal ? deposit.interest : 0 }] : [];
    });
    nextState = { ...state, deposit: state.deposit - action.amount, deposits };
    message = `${action.amount} 고마를 찾았습니다.`;
  } else if (action.type === 'borrow') {
    if (!Number.isInteger(action.amount) || action.amount < 1 || action.amount > STUDENT_LOAN_MAXIMUM || state.loan > 0) {
      throw new Error('LOAN_LIMIT_EXCEEDED');
    }
    const borrowedOn = action.dateKey ?? getKoreanDateKey();
    if (!isDateKey(borrowedOn)) throw new Error('INVALID_BANK_DATE');
    nextWallet += action.amount;
    ownAccountAmount = action.amount;
    const repaymentAmount = action.amount + calculateBankInterest(action.amount);
    const loanDueDate = addDaysToDateKey(borrowedOn, 7);
    nextState = { ...state, loan: repaymentAmount, loanPrincipal: action.amount, loanDueDate };
    message = `${action.amount} 고마를 빌렸습니다. ${getRelativeKoreanWeekdayLabel(borrowedOn, loanDueDate)}까지 ${repaymentAmount} 고마를 갚아야 합니다.`;
  } else if (action.type === 'repay') {
    if (!Number.isInteger(action.amount) || action.amount < 1) throw new Error('INVALID_ECONOMY_AMOUNT');
    if (state.loan < action.amount) throw new Error('EXCESSIVE_LOAN_REPAYMENT');
    spend(action.amount);
    const remainingLoan = state.loan - action.amount;
    const interest = Math.max(0, state.loan - state.loanPrincipal);
    const repaidPrincipal = Math.max(0, action.amount - interest);
    const loanPrincipal = Math.max(0, state.loanPrincipal - repaidPrincipal);
    ownAccountAmount = 0 - Math.min(repaidPrincipal, state.loanPrincipal);
    nextState = { ...state, loan: remainingLoan, loanPrincipal: remainingLoan > 0 ? loanPrincipal : 0, loanDueDate: remainingLoan > 0 ? state.loanDueDate : null };
    message = `${action.amount} 고마를 갚았습니다.`;
  } else if (action.type === 'buy_item') {
    const item = STUDENT_SHOP_ITEMS.find((candidate) => candidate.id === action.itemId)
      ?? normalizeStudentShopCatalog(shopCatalog).find((candidate) => candidate.id === action.itemId && candidate.isActive);
    if (!item) throw new Error('UNKNOWN_SHOP_ITEM');
    if (item.id === 'house_repair' && (state.inventory.house_repair ?? 0) > 0) {
      throw new Error('HOUSE_ALREADY_REPAIRED');
    }
    spend(item.price);
    reason = 'shop_purchase';
    nextState = { ...state, inventory: { ...state.inventory, [item.id]: (state.inventory[item.id] ?? 0) + 1 } };
    message = `${item.name}을(를) 샀습니다.`;
  } else if (action.type === 'draw_character') {
    if (state.pendingCharacterChoice) throw new Error('CHARACTER_CHOICE_PENDING');
    const remaining = getStudentCharacterPrizes(todayDateKey).filter((character) => !state.ownedCharacterIds.includes(character.id));
    if (remaining.length < 1) throw new Error('ALL_CHARACTERS_OWNED');
    spend(state.characterFreeDrawAvailable ? 0 : STUDENT_CHARACTER_DRAW_PRICE);
    const oneTimeCharacterIndex = studentNumber === 12
      ? remaining.findIndex((character) => character.id === 'character-58')
      : -1;
    const firstIndex = oneTimeCharacterIndex >= 0 ? oneTimeCharacterIndex : hashText(requestId) % remaining.length;
    const character = remaining[firstIndex];
    const roll = characterDrawRoll ?? hashText(requestId + '-double') % 10;
    const isDouble = remaining.length > 1 && roll < STUDENT_CHARACTER_DOUBLE_DRAW_CHANCE * 10;
    const choicePool = remaining.filter((prize) => hasStudentCharacterInitials(prize.name));
    const isChoice = choicePool.length > 0 && roll >= STUDENT_CHARACTER_DOUBLE_DRAW_CHANCE * 10
      && roll < (STUDENT_CHARACTER_DOUBLE_DRAW_CHANCE + STUDENT_CHARACTER_INITIAL_CHOICE_CHANCE) * 10;
    const bonusIndex = isDouble
      ? (firstIndex + 1 + hashText(requestId + '-bonus-skin') % (remaining.length - 1)) % remaining.length
      : null;
    const prizes = bonusIndex === null ? [character] : [character, remaining[bonusIndex]];
    const shuffledChoicePool = shuffleWithSeed(choicePool, requestId + '-choice');
    const choicePrizes = choicePool.some((prize) => prize.id === character.id)
      ? [character, ...shuffledChoicePool.filter((prize) => prize.id !== character.id)]
      : shuffledChoicePool;
    reason = 'shop_purchase';
    nextState = isChoice ? {
      ...state,
      characterFreeDrawAvailable: false,
      pendingCharacterChoice: {
        drawRequestId: requestId,
        characterIds: choicePrizes.slice(0, 3).map((prize) => prize.id),
      },
    } : {
      ...state,
      ownedCharacterIds: [...state.ownedCharacterIds, ...prizes.map((prize) => prize.id)],
      activeCharacterId: character.id,
      characterFreeDrawAvailable: false,
    };
    message = isChoice ? '초성을 보고 스킨을 선택해 주세요.' : isDouble
      ? `더블 캡슐! ${prizes.map((prize) => prize.name).join(', ')} 스킨을 뽑았습니다.`
      : `${character.name} 스킨을 뽑았습니다.`;
  } else if (action.type === 'choose_draw_character') {
    const choice = state.pendingCharacterChoice;
    if (!choice || choice.drawRequestId !== action.drawRequestId || !choice.characterIds.includes(action.characterId)) {
      throw new Error('INVALID_CHARACTER_CHOICE');
    }
    const character = STUDENT_CHARACTER_PRIZES.find((prize) => prize.id === action.characterId);
    if (!character) throw new Error('INVALID_CHARACTER_CHOICE');
    nextState = {
      ...state,
      pendingCharacterChoice: null,
      ownedCharacterIds: [...state.ownedCharacterIds, character.id],
      activeCharacterId: character.id,
    };
    message = `${character.name} 스킨을 뽑았습니다.`;
  } else if (action.type === 'claim_christmas_character') {
    if (!isChristmasGiftOpen(todayDateKey)) throw new Error('CHRISTMAS_EVENT_CLOSED');
    if (state.christmas2026Claimed) throw new Error('CHRISTMAS_EVENT_CLAIMED');
    const skin = CHRISTMAS_GOMA_SKINS.find(candidate => candidate.id === action.characterId);
    if (!skin || state.pendingCharacterChoice?.characterIds.includes(skin.id)) throw new Error('INVALID_CHARACTER_CHOICE');
    nextState = {
      ...state,
      christmas2026Claimed: true,
      ownedCharacterIds: [...state.ownedCharacterIds, skin.id],
      activeCharacterId: skin.id,
    };
    message = skin.name + '를 받았어요!';
  } else if (action.type === 'claim_halloween_character') {
    // 이벤트가 끝난 뒤 예전 화면에서 들어온 요청은 아무것도 바꾸지 않고 거절한다.
    throw new Error('HALLOWEEN_EVENT_ENDED');
  } else if (action.type === 'select_character') {
    if (action.characterId !== null && !state.ownedCharacterIds.includes(action.characterId)) throw new Error('CHARACTER_NOT_OWNED');
    nextState = { ...state, activeCharacterId: action.characterId };
    message = action.characterId === null ? '기본 고마로 바꿨습니다.' : '고마 스킨을 바꿨습니다.';
  } else if (action.type === 'buy_house') {
    if ((state.inventory.house_repair ?? 0) < 1) throw new Error('HOUSE_SHOP_LOCKED');
    const house = STUDENT_HOUSE_DESIGNS.find((candidate) => candidate.id === action.houseId);
    if (!house) throw new Error('UNKNOWN_HOUSE');
    if (state.ownedHouseIds.includes(house.id)) throw new Error('HOUSE_ALREADY_OWNED');
    spend(house.price);
    reason = 'shop_purchase';
    nextState = { ...state, ownedHouseIds: [...state.ownedHouseIds, house.id], activeHouseId: house.id };
    message = `${house.name}을(를) 샀습니다.`;
  } else if (action.type === 'select_house') {
    if (action.houseId === null) {
      if ((state.inventory.house_repair ?? 0) < 1) throw new Error('HOUSE_SHOP_LOCKED');
    } else if (action.houseId === 'custom') {
      if (!state.customHouseDesign) throw new Error('CUSTOM_HOUSE_NOT_REGISTERED');
    } else if (!state.ownedHouseIds.includes(action.houseId)) {
      throw new Error('HOUSE_NOT_OWNED');
    }
    nextState = { ...state, activeHouseId: action.houseId };
    message = action.houseId === null ? '고친 우리 집으로 바꿨습니다.' : '집을 바꿨습니다.';
  } else if (action.type === 'buy_custom_house_coupon') {
    if ((state.inventory.house_repair ?? 0) < 1) throw new Error('HOUSE_SHOP_LOCKED');
    if (state.hasCustomHouseCoupon) throw new Error('CUSTOM_HOUSE_COUPON_OWNED');
    spend(STUDENT_CUSTOM_HOUSE_COUPON_PRICE);
    reason = 'shop_purchase';
    nextState = { ...state, hasCustomHouseCoupon: true };
    message = '집 만들기 쿠폰을 샀습니다.';
  } else if (action.type === 'register_custom_house') {
    if (!state.hasCustomHouseCoupon) throw new Error('CUSTOM_HOUSE_COUPON_REQUIRED');
    const name = action.name.trim().slice(0, 20);
    if (!name) throw new Error('CUSTOM_HOUSE_NAME_REQUIRED');
    nextState = { ...state, customHouseDesign: { name, theme: action.theme }, activeHouseId: 'custom' };
    message = `${name} 디자인을 적용했습니다.`;
  } else if (action.type === 'settle_investments') {
    const settledState = settleStudentInvestments(state, action.dateKey, stockMarket);
    const hasChangedPosition = STUDENT_STOCKS.some((stock) => settledState.investments[stock.id] !== state.investments[stock.id]);
    if (!hasChangedPosition) return { state, wallet, reason: 'stock_trade', message: '', applied: false, ownAccountAmount: 0 };
    nextState = settledState;
    reason = 'stock_trade';
    message = '';
  } else if (action.type === 'invest') {
    if (!STOCK_IDS.has(action.stockId)) throw new Error('UNKNOWN_STOCK');
    if (isStudentStockMarketClosed(action.dateKey, action.stockId, stockMarket)) throw new Error('STOCK_MARKET_CLOSED');
    const settings = normalizeStudentStockMarket(stockMarket).settings ?? DEFAULT_STUDENT_INVESTMENT_SETTINGS;
    if (!Number.isInteger(action.amount) || action.amount < settings.minimumAmount || action.amount > settings.maximumAmount) throw new Error('INVALID_INVESTMENT_AMOUNT');
    const settledState = settleStudentInvestments(state, action.dateKey, stockMarket);
    const current = settledState.investments[action.stockId];
    if ((current?.currentAmount ?? 0) + action.amount > settings.maximumAmount) throw new Error('INVESTMENT_LIMIT_EXCEEDED');
    spend(action.amount);
    reason = 'stock_trade';
    ownAccountAmount = -action.amount;
    nextState = {
      ...settledState,
      investments: { ...settledState.investments, [action.stockId]: {
        investedAmount: (current?.investedAmount ?? 0) + action.amount,
        currentAmount: (current?.currentAmount ?? 0) + action.amount,
        lastSettledDateKey: action.dateKey,
        lastChangeAmount: current?.lastChangeAmount ?? 0,
        lastStage: current?.lastStage ?? 'flat',
      } },
    };
    message = `${action.amount} 고마를 투자했습니다.`;
  } else {
    if (isStudentStockMarketClosed(action.dateKey, action.stockId, stockMarket)) throw new Error('STOCK_MARKET_CLOSED');
    const settledState = settleStudentInvestments(state, action.dateKey, stockMarket);
    const position = settledState.investments[action.stockId];
    if (!position) throw new Error('INVESTMENT_NOT_FOUND');
    const investments = { ...settledState.investments };
    delete investments[action.stockId];
    reason = 'stock_trade';
    nextWallet += position.currentAmount;
    ownAccountAmount = position.investedAmount;
    nextState = { ...settledState, investments };
    message = `${position.currentAmount} 고마를 찾았습니다.`;
  }

  return {
    state: {
      ...nextState,
      processedRequestIds: [...state.processedRequestIds, requestId].slice(-MAX_PROCESSED_REQUESTS),
    },
    wallet: nextWallet,
    reason,
    message,
    applied: true,
    ownAccountAmount,
  };
};
