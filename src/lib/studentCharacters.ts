export interface StudentCharacter {
  id: string;
  name: string;
  creatorName?: string;
  imageSrc: string;
  speechImageSrc?: string;
  speechImageAlt?: string;
  alt: string;
  themeColor?: string;
  speech?: string;
  speechTop?: string;
  speechBubbles?: { text: string; left: string; top: string }[];
  walkTransform?: {
    right: string;
    left: string;
  };
  /** 모서리 빼꼼 때의 몸짓. 얼굴이 없는 사물(자동차 등)은 두리번 대신 통통 흔들기 */
  peekGesture?: 'look' | 'wiggle';
  /** 토네이도는 빠르게 휘몰아치며 지나가고, 같은 방향으로 가던 캐릭터를 날려 보낸다 */
  walkStyle?: 'tornado';
  /** 화면을 가로지르는 시간(초). 없으면 STUDENT_CHARACTER_WALK_SECONDS */
  walkSeconds?: number;
}

// 크리스마스 그림은 원화와 달리 모두 바로 서 있다. 옆모습은 원본 파일 기준 방향이다.
const christmasFacingLeft = new Set([
  'student-2-astronaut', 'student-2-runner', 'student-4-additional',
  'student-6-additional', 'student-7-orange-car', 'student-7-additional', 'student-10-additional',
  'student-11-additional-2', 'student-12-dough-eater', 'student-12-clover', 'student-13-earth-robot',
  'student-13-additional-2', 'student-22-additional',
]);

// 글자, 태극 문양과 좌우 말풍선이 있는 캐릭터는 뒤돌아볼 때도 반전하지 않는다.
const christmasFixedFacing = new Set([
  'student-1-tiger', 'student-3-vending-machine', 'student-8-taegeuk', 'student-12-additional',
]);

function getChristmasWalkTransform(id: string) {
  if (christmasFixedFacing.has(id)) return { left: 'none', right: 'none' };
  return christmasFacingLeft.has(id)
    ? { left: 'none', right: 'scaleX(-1)' }
    : { left: 'scaleX(-1)', right: 'none' };
}

// 말풍선이 원화에 그려진 두 캐릭터도 크리스마스 의상을 유지한다.
export const getChristmasCharacter = (character: StudentCharacter): StudentCharacter => ({
  ...character,
  imageSrc: `/student-characters/christmas/${character.id}.webp`,
  walkTransform: getChristmasWalkTransform(character.id),
  speechTop: undefined,
  speechImageSrc: undefined,
  speechImageAlt: undefined,
  speech: character.id === 'student-2-astronaut' ? '쉿!' : character.speech,
});

export const STUDENT_CHARACTER_WALK_SECONDS = 34;

export const STUDENT_CHARACTERS: StudentCharacter[] = [
  {
    id: 'student-12-dough-eater',
    name: '노란 자캐',
    creatorName: '12번',
    imageSrc: '/student-characters/character-12-additional-2.png',
    alt: '12번 학생이 만든 노란 캐릭터',
    themeColor: '#A6C84A',
    speech: '반죽이를 꼭 먹을거야!',
    walkTransform: { right: 'none', left: 'none' },
  },
  {
    id: 'student-2-astronaut',
    name: '우주 조종사 자캐',
    creatorName: '2번',
    imageSrc: '/student-characters/character-2-additional-2.png',
    speechImageSrc: '/student-characters/character-2-additional-2-speaking.png',
    speechImageAlt: '쉿 말풍선이 있는 2번 우주 조종사 캐릭터',
    alt: '2번 학생이 만든 우주 조종사 캐릭터',
    walkTransform: { right: 'none', left: 'none' },
  },
  {
    id: 'student-1-tiger',
    name: '호랑이 자캐',
    creatorName: '1번',
    imageSrc: '/student-characters/character-1.png',
    alt: '1번 학생이 만든 호랑이 캐릭터',
    themeColor: '#D94A35',
    speech: '호걸이 좋지',
    walkTransform: {
      right: 'none',
      left: 'scaleX(-1)',
    },
  },
  {
    id: 'student-2-runner',
    name: '달리는 자캐',
    creatorName: '2번',
    imageSrc: '/student-characters/character-2.png',
    alt: '2번 학생이 만든 달리는 캐릭터',
    themeColor: '#D63D2E',
    speech: '2026년 동안 잘 지내자.',
    walkTransform: {
      right: 'none',
      left: 'scaleX(-1)',
    },
  },
  {
    id: 'student-3-vending-machine',
    name: '자판기 자캐',
    creatorName: '3번',
    imageSrc: '/student-characters/character-3.png',
    alt: '3번 학생이 만든 자판기 캐릭터',
    themeColor: '#E65A3B',
    speech: '저는 삼겹살을 먹고 싶어요.',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-4-turtle',
    name: '거북이 자캐',
    creatorName: '4번',
    imageSrc: '/student-characters/character-4.png',
    alt: '4번 학생이 만든 거북이 캐릭터',
    themeColor: '#4E9A62',
    speech: '저 포도를 먹고 말테야.',
    speechTop: '20%',
    walkTransform: {
      right: 'rotate(90deg)',
      left: 'rotate(-90deg)',
    },
  },
  {
    id: 'student-5-star',
    name: '별 자캐',
    creatorName: '5번',
    imageSrc: '/student-characters/character-5.png',
    alt: '5번 학생이 만든 별 캐릭터',
    themeColor: '#F26A1B',
    speech: '공부 열심히 해.',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-6-wizard',
    name: '마법사 자캐',
    creatorName: '6번',
    imageSrc: '/student-characters/character-6.png',
    alt: '6번 학생이 만든 마법사 캐릭터',
    themeColor: '#6D45B8',
    speech: '연금술사의 토큰이 있으면 나한테 오도록 해!',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-7-orange-car',
    name: '주황 자동차 자캐',
    creatorName: '7번',
    imageSrc: '/student-characters/character-7.png',
    alt: '7번 학생이 만든 주황 자동차 캐릭터',
    themeColor: '#F36B1D',
    speech: '나는 시속 300km로 달리는\u00a0중..',
    peekGesture: 'wiggle',
    walkTransform: {
      right: 'scaleX(-1)',
      left: 'none',
    },
  },
  {
    id: 'student-8-taegeuk',
    name: '태극 자캐',
    creatorName: '8번',
    imageSrc: '/student-characters/character-8.png',
    alt: '8번 학생이 만든 태극 캐릭터',
    themeColor: '#1E5BD7',
    speech: '뀨',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-9-heart',
    name: '하트 자캐',
    creatorName: '9번',
    imageSrc: '/student-characters/character-9.png',
    speechImageSrc: '/student-characters/character-9-speaking.png',
    speechImageAlt: '말풍선이 있는 9번 하트 캐릭터',
    alt: '9번 학생이 만든 하트 캐릭터',
    themeColor: '#E23A3A',
    speech: '친구와 사이좋게 지내자.',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-10-magic-bear',
    name: '마법 곰 자캐',
    creatorName: '10번',
    imageSrc: '/student-characters/character-10.png',
    alt: '10번 학생이 만든 마법 곰 캐릭터',
    themeColor: '#7ED957',
    speech: '고마워!',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-11-monster',
    name: '몬스터 자캐',
    creatorName: '11번',
    imageSrc: '/student-characters/character-11.png',
    alt: '11번 학생이 만든 몬스터 캐릭터',
    themeColor: '#5B2CCB',
    speech: '바이바이 안녕하세용',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-13-earth-robot',
    name: '지구 로봇 자캐',
    creatorName: '13번',
    imageSrc: '/student-characters/character-13.png',
    alt: '13번 학생이 만든 지구 로봇 캐릭터',
    themeColor: '#1FA8E8',
    speech: '친하게 지내자.',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-22-raongi',
    name: '라옹이 자캐',
    creatorName: '22번',
    imageSrc: '/student-characters/character-22.png',
    alt: '22번 학생이 만든 라옹이 캐릭터',
    themeColor: '#F4C21F',
    speech: '이건 라옹이야.',
    walkTransform: {
      right: 'scaleX(-1)',
      left: 'none',
    },
  },
  {
    id: 'student-15-alien',
    name: '초록 외계인 자캐',
    creatorName: '15번',
    imageSrc: '/student-characters/character-15.png',
    alt: '15번 학생이 만든 초록 외계인 캐릭터',
    themeColor: '#1FCF7A',
    speech: '따랑해~',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-16-melon-turtle',
    name: '메론빵 거북이 자캐',
    creatorName: '16번',
    imageSrc: '/student-characters/character-16.png',
    alt: '16번 학생이 만든 메론빵 거북이 캐릭터',
    themeColor: '#74C947',
    speech: '안녕 나는 메론빵 거북이야.',
    walkTransform: {
      right: 'rotate(90deg)',
      left: 'rotate(-90deg)',
    },
  },
  {
    id: 'student-18-cat-girl',
    name: '고양이 소녀 자캐',
    creatorName: '18번',
    imageSrc: '/student-characters/character-18.png',
    alt: '18번 학생이 만든 고양이 소녀 캐릭터',
    themeColor: '#F08AB5',
    speech: '나랑 잘 지내자.',
    walkTransform: {
      right: 'none',
      left: 'scaleX(-1)',
    },
  },
  {
    id: 'student-21-star-capsule',
    name: '별 캡슐 자캐',
    creatorName: '21번',
    imageSrc: '/student-characters/character-21.png',
    alt: '21번 학생이 만든 별 캡슐 캐릭터',
    themeColor: '#F4D12E',
    speech: '사룽해♥',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-23-flower',
    name: '꽃옷 자캐',
    creatorName: '23번',
    imageSrc: '/student-characters/character-23.png',
    alt: '23번 학생이 만든 꽃옷 캐릭터',
    themeColor: '#F08AB5',
    speech: '안녕하세요. 할무니예유.',
    walkTransform: {
      right: 'none',
      left: 'scaleX(-1)',
    },
  },
  {
    id: 'student-12-clover',
    name: '클로버 자캐',
    creatorName: '12번',
    imageSrc: '/student-characters/character-12.png',
    alt: '12번 학생이 만든 클로버 캐릭터',
    themeColor: '#A6C84A',
    speech: '나를 먹지마!!!',
    walkTransform: {
      right: 'none',
      left: 'none',
    },
  },
  {
    id: 'student-2-additional',
    name: '2번 추가 자캐',
    creatorName: '2번',
    imageSrc: '/student-characters/character-2-additional.png',
    alt: '2번 학생이 만든 추가 캐릭터',
    speech: '프랑스 우승 가자',
    walkTransform: { right: 'scaleX(-1)', left: 'none' },
  },
  {
    id: 'student-5-additional',
    name: '5번 추가 자캐',
    creatorName: '5번',
    imageSrc: '/student-characters/character-5-additional.png',
    alt: '5번 학생이 만든 추가 캐릭터',
    speech: '기쁘다!',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-8-additional',
    name: '8번 추가 자캐',
    creatorName: '8번',
    imageSrc: '/student-characters/character-8-additional.png',
    alt: '8번 학생이 만든 추가 캐릭터',
    speech: '오니니 나래 렌코쿠 코주로',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-9-additional',
    name: '9번 추가 자캐',
    creatorName: '9번',
    imageSrc: '/student-characters/character-9-additional.png',
    alt: '9번 학생이 만든 추가 캐릭터',
    speech: '따뜻하다, 잘해보자!',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-10-additional',
    name: '10번 추가 자캐',
    creatorName: '10번',
    imageSrc: '/student-characters/character-10-additional.png',
    alt: '10번 학생이 만든 추가 캐릭터',
    speech: '야르',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-11-additional',
    name: '11번 추가 자캐',
    creatorName: '11번',
    imageSrc: '/student-characters/character-11-additional.png',
    alt: '11번 학생이 만든 추가 캐릭터',
    speech: '농담',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-11-additional-2',
    name: '11번 두 번째 추가 자캐',
    creatorName: '11번',
    imageSrc: '/student-characters/character-11-additional-2.png',
    alt: '11번 학생이 만든 주황빛 괴수 캐릭터',
    speech: '어디 최 씨예요?',
    walkTransform: { right: 'scaleX(-1)', left: 'none' },
  },
  {
    id: 'student-15-additional',
    name: '15번 추가 자캐',
    creatorName: '15번',
    imageSrc: '/student-characters/character-15-additional.png',
    alt: '15번 학생이 만든 추가 캐릭터',
    speech: '야르',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-17-additional',
    name: '17번 추가 자캐',
    creatorName: '17번',
    imageSrc: '/student-characters/character-17-additional.png',
    alt: '17번 학생이 만든 추가 캐릭터',
    speech: '안뇽하슈아!',
    walkTransform: { right: 'scaleX(-1)', left: 'none' },
  },
  {
    id: 'student-21-additional',
    name: '21번 추가 자캐',
    creatorName: '21번',
    imageSrc: '/student-characters/character-21-additional.png',
    alt: '21번 학생이 만든 추가 캐릭터',
    speech: '내 껌 어디갔노',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-23-additional',
    name: '23번 추가 자캐',
    creatorName: '23번',
    imageSrc: '/student-characters/character-23-additional.png',
    alt: '23번 학생이 만든 추가 캐릭터',
    speech: '도마도!',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-1-additional',
    name: '1번 추가 자캐',
    creatorName: '1번',
    imageSrc: '/student-characters/character-1-additional.png',
    alt: '1번 학생이 만든 추가 캐릭터',
    speech: '배고파',
    peekGesture: 'wiggle',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-4-additional',
    name: '4번 추가 자캐',
    creatorName: '4번',
    imageSrc: '/student-characters/character-4-additional.png',
    alt: '4번 학생이 만든 추가 캐릭터',
    speech: '꾸',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-6-additional',
    name: '6번 추가 자캐',
    creatorName: '6번',
    imageSrc: '/student-characters/character-6-additional.png',
    alt: '6번 학생이 만든 추가 캐릭터',
    speech: '냥?',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-7-additional',
    name: '7번 추가 자캐',
    creatorName: '7번',
    imageSrc: '/student-characters/character-7-additional.png',
    alt: '7번 학생이 만든 추가 캐릭터',
    speech: '연습중',
    peekGesture: 'wiggle',
    walkTransform: { right: 'scaleX(-1)', left: 'none' },
  },
  {
    id: 'student-12-additional',
    name: '12번 추가 자캐',
    creatorName: '12번',
    imageSrc: '/student-characters/character-12-additional.png',
    alt: '12번 학생이 만든 추가 캐릭터',
    speech: '흥! / 에베베베',
    speechBubbles: [{ text: '흥!', left: '22%', top: '48%' }, { text: '에베베베', left: '78%', top: '32%' }],
    walkTransform: { right: 'none', left: 'none' },
  },
  {
    id: 'student-18-additional',
    name: '18번 추가 자캐',
    creatorName: '18번',
    imageSrc: '/student-characters/character-18-additional.png',
    alt: '18번 학생이 만든 추가 캐릭터',
    speech: '핫바 사줘!',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-19-additional',
    name: '19번 추가 자캐',
    creatorName: '19번',
    imageSrc: '/student-characters/character-19-additional.png',
    alt: '19번 학생이 만든 추가 캐릭터',
    speech: '와',
    peekGesture: 'wiggle',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-20-rocket',
    name: '로켓 자캐',
    creatorName: '20번',
    imageSrc: '/student-characters/character-20.png',
    alt: '20번 학생이 만든 외눈 로켓 캐릭터',
    themeColor: '#D93636',
    speech: '야르~',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-22-additional',
    name: '22번 추가 자캐',
    creatorName: '22번',
    imageSrc: '/student-characters/character-22-additional.png',
    alt: '22번 학생이 만든 추가 캐릭터',
    speech: '이겼다',
    walkTransform: { right: 'scaleX(-1)', left: 'none' },
  },
  {
    id: 'student-3-additional',
    name: '3번 추가 자캐',
    creatorName: '3번',
    imageSrc: '/student-characters/character-3-additional.png',
    alt: '3번 학생이 만든 추가 캐릭터',
    speech: '야보~ 야오~ 야오~ 마오~',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-13-additional',
    name: '13번 추가 자캐',
    creatorName: '13번',
    imageSrc: '/student-characters/character-13-additional.png',
    alt: '13번 학생이 만든 고양이 캐릭터',
    speech: '오예!',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-14-additional',
    name: '14번 추가 자캐',
    creatorName: '14번',
    imageSrc: '/student-characters/character-14-additional.png',
    alt: '14번 학생이 만든 추가 캐릭터',
    speech: 'ㅎㅎㅎ흥응미마',
    walkTransform: { right: 'none', left: 'scaleX(-1)' },
  },
  {
    id: 'student-13-additional-2',
    name: '13번 두 번째 추가 자캐',
    creatorName: '13번',
    imageSrc: '/student-characters/character-13-additional-2.png',
    alt: '13번 학생이 만든 산타 모자 소녀 캐릭터',
    speech: '안뇽!',
    walkTransform: { right: 'scaleX(-1)', left: 'none' },
  },
  {
    id: 'student-21-additional-2',
    name: '21번 두 번째 추가 자캐',
    creatorName: '21번',
    imageSrc: '/student-characters/character-21-additional-2.png',
    alt: '21번 학생이 만든 토마토 캐릭터',
    speech: 'ㅎㅇ',
    walkTransform: { right: 'none', left: 'none' },
  },
  {
    id: 'student-7-additional-2',
    name: '7번 두 번째 추가 자캐',
    creatorName: '7번',
    imageSrc: '/student-characters/character-7-additional-2.png',
    alt: '7번 학생이 만든 토네이도 캐릭터',
    speech: '지나간다~',
    peekGesture: 'wiggle',
    walkStyle: 'tornado',
    walkSeconds: 16,
    walkTransform: { right: 'none', left: 'none' },
  },
];

export interface StudentCharacterRosterSlot {
  studentNumber: number;
  characters: StudentCharacter[];
}

export const getStudentCharacterRoster = (): StudentCharacterRosterSlot[] => {
  const characterByStudentNumber = new Map<number, StudentCharacter[]>();

  STUDENT_CHARACTERS.forEach((character) => {
    const match = /^(\d+)번$/.exec(character.creatorName ?? '');
    const studentNumber = match ? Number(match[1]) : 0;
    if (studentNumber >= 1 && studentNumber <= 23) {
      const characters = characterByStudentNumber.get(studentNumber) ?? [];
      characters.push(character);
      characterByStudentNumber.set(studentNumber, characters);
    }
  });

  return Array.from({ length: 23 }, (_, index) => {
    const studentNumber = index + 1;
    const characters = characterByStudentNumber.get(studentNumber) ?? [];
    return { studentNumber, characters };
  });
};
