/**
 * Deterministic generator for Chíp English 6 V2 Practice Tests 3, 4, 5, 6, 7, 8:
 * - Practice Test 3, 4, 7, 8: Khá (+10% độ khó · 35% medium/advanced = 14/40 items)
 * - Practice Test 5 & 6: Nâng cao (+20% độ khó · 45% medium/advanced = 18/40 items)
 * - Synthesizes clear English MP3 files (mono, 22.05 kHz, 56 kbps) via macOS `say` + `ffmpeg`
 *   (preserves existing t3..t6 MP3 binaries unless `--force-audio` is passed)
 * - Updates data/questions/mock03..08.json, data/groups.json, data/questions/supplemental-v2.json,
 *   data/exams.json, and data/manifest.json idempotently while keeping V1 baseline 100% intact.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, 'assets/audio');
const FFMPEG_BIN = fs.existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg';

function makeMcq({
  id,
  sourceId,
  sourceNumber,
  skill,
  unitIds,
  topicIds,
  grammarIds = [],
  subtopicIds = undefined,
  phoneticsSubskill = undefined,
  difficulty = 'basic',
  prompt,
  options,
  correctIndex,
  explanationVi,
  groupId = undefined,
  audioRef = undefined,
  testNumber,
}) {
  if (!Array.isArray(options) || options.length !== 4) {
    throw new Error(`${id}: expected 4 options`);
  }
  if (correctIndex < 0 || correctIndex > 3) {
    throw new Error(`${id}: invalid correctIndex ${correctIndex}`);
  }
  const builtOptions = options.map((text, idx) => ({
    id: `${id}:opt${idx}`,
    text,
  }));
  return {
    id,
    revision: 1,
    curriculumId: 'english6-term1',
    sourceId,
    sourceNumber,
    skill,
    ...(phoneticsSubskill ? { phoneticsSubskill } : {}),
    kind: 'mcq',
    unitIds,
    topicIds,
    grammarIds,
    ...(subtopicIds ? { subtopicIds } : {}),
    difficulty,
    prompt,
    options: builtOptions,
    answerSpec: {
      type: 'choice',
      acceptedOptionIds: [`${id}:opt${correctIndex}`],
    },
    explanationVi,
    ...(groupId ? { groupId } : {}),
    ...(audioRef ? { audioRef } : {}),
    maxPoints: 0.25,
    status: 'reviewed',
    examEligible: true,
    provenance: {
      origin: `v2-mock-test-${testNumber}`,
      locator: `Practice Test ${testNumber} · Q${sourceNumber}`,
      note: 'Đề luyện tập V2 biên soạn theo khung Tiếng Anh 6 HK1.',
    },
  };
}

// ============================================================================
// 12 NEW AUDIO PASSAGES (2 per test × 6 tests) + 12 DICTATIONS
// ============================================================================
const NEW_AUDIO_SPECS = [
  {
    id: 't3-1.mp3',
    groupId: 'grp-t3-l1',
    title: 'Test 3 · Listening 1 (Phuong – Best Friend & Art Club)',
    voice: 'Samantha',
    rate: 145,
    origin: 'v2-mock-test-3-synthetic-tts',
    unitIds: ['u1', 'u3'],
    topicIds: ['friends', 'school'],
    questionIds: ['t3-1', 't3-2', 't3-3', 't3-4'],
    transcript:
      'Hi, I’m Phuong. My new classmate Chau sits next to me. She has shoulder-length curly hair and she is very creative. We both love drawing, so we are in the school art club. Our club usually meets on Thursday, but this week we are meeting on Friday at a quarter past three. Everyone needs to bring a box of watercolours.',
    dictation: {
      id: 'v2-ld-5',
      sourceNumber: 30,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Phương – Bạn thân & CLB Mỹ thuật) và chép lại câu bắt đầu bằng <b>She has</b>:',
      accepted: [
        'she has shoulder-length curly hair and she is very creative',
        'she has shoulder length curly hair and she is very creative',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 3 Audio 1: “She has shoulder-length curly hair and she is very creative.”',
      origin: 'v2-mock-test-3-dictation',
      locator: 'Practice Test 3 · Audio 1',
    },
  },
  {
    id: 't3-2.mp3',
    groupId: 'grp-t3-l2',
    title: 'Test 3 · Listening 2 (Quang – Family Trip to Mui Ne)',
    voice: 'Daniel',
    rate: 145,
    origin: 'v2-mock-test-3-synthetic-tts',
    unitIds: ['u5'],
    topicIds: ['travel'],
    questionIds: ['t3-5', 't3-6', 't3-7', 't3-8'],
    transcript:
      'Hello, I’m Quang. Next Saturday, my family is travelling to Mui Ne by coach. The journey takes about four hours from our city. I really want to see the red sand dunes there. My mother says we must put on sun cream and wear hats because it is very sunny. Also, we mustn’t swim far from the beach.',
    dictation: {
      id: 'v2-ld-6',
      sourceNumber: 31,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Quang – Chuyến đi Mũi Né) và chép lại câu bắt đầu bằng <b>I really want</b>:',
      accepted: ['i really want to see the red sand dunes there'],
      explanationVi: 'Nguyên văn trong transcript Test 3 Audio 2: “I really want to see the red sand dunes there.”',
      origin: 'v2-mock-test-3-dictation',
      locator: 'Practice Test 3 · Audio 2',
    },
  },
  {
    id: 't4-1.mp3',
    groupId: 'grp-t4-l1',
    title: 'Test 4 · Listening 1 (Kien – Grandparents’ Country House)',
    voice: 'Daniel',
    rate: 145,
    origin: 'v2-mock-test-4-synthetic-tts',
    unitIds: ['u2'],
    topicIds: ['house'],
    questionIds: ['t4-1', 't4-2', 't4-3', 't4-4'],
    transcript:
      'Hi, I’m Kien. Every summer, I stay at my grandparents’ country house in Ninh Binh. It is a quiet two-floor house with a big fruit garden behind it. On the first floor, the living room is between the kitchen and my grandparents’ bedroom. In my guest room upstairs, there is a wooden chest of drawers next to the window.',
    dictation: {
      id: 'v2-ld-7',
      sourceNumber: 32,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Kiên – Nhà ông bà ở Ninh Bình) và chép lại câu bắt đầu bằng <b>It is a quiet</b>:',
      accepted: [
        'it is a quiet two-floor house with a big fruit garden behind it',
        'it is a quiet two floor house with a big fruit garden behind it',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 4 Audio 1: “It is a quiet two-floor house with a big fruit garden behind it.”',
      origin: 'v2-mock-test-4-dictation',
      locator: 'Practice Test 4 · Audio 1',
    },
  },
  {
    id: 't4-2.mp3',
    groupId: 'grp-t4-l2',
    title: 'Test 4 · Listening 2 (Vy – Preparing for Tet)',
    voice: 'Samantha',
    rate: 145,
    origin: 'v2-mock-test-4-synthetic-tts',
    unitIds: ['u6'],
    topicIds: ['tet'],
    questionIds: ['t4-5', 't4-6', 't4-7', 't4-8'],
    transcript:
      'Hello, my name is Vy. Tet is coming next week, so everyone in my house is very busy. Today I am helping my dad clean the wooden furniture in the living room. Usually we buy peach blossoms, but this year my mum is choosing a big kumquat tree. On the second day of Tet, we visit our teachers, and my mum reminds me that I shouldn’t eat too many sweets.',
    dictation: {
      id: 'v2-ld-8',
      sourceNumber: 33,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Vy – Chuẩn bị đón Tết) và chép lại câu bắt đầu bằng <b>Today I am helping</b>:',
      accepted: [
        'today i am helping my dad clean the wooden furniture in the living room',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 4 Audio 2: “Today I am helping my dad clean the wooden furniture in the living room.”',
      origin: 'v2-mock-test-4-dictation',
      locator: 'Practice Test 4 · Audio 2',
    },
  },
  {
    id: 't5-1.mp3',
    groupId: 'grp-t5-l1',
    title: 'Test 5 · Listening 1 (An – Sunrise Boarding School)',
    voice: 'Samantha',
    rate: 152,
    origin: 'v2-mock-test-5-synthetic-tts',
    unitIds: ['u1', 'u3'],
    topicIds: ['school', 'friends'],
    questionIds: ['t5-1', 't5-2', 't5-3', 't5-4'],
    transcript:
      'Good morning! I’m An, a sixth-grade student at Sunrise Boarding School. Our school has thirty-five classrooms and a modern computer lab. Last term the computer lab was on the second floor, but now it is on the third floor next to the music room. After classes, I practise judo on Mondays and Thursdays with my best friend Hoang. Hoang is talkative, yet he is always hard-working in Science lessons.',
    dictation: {
      id: 'v2-ld-9',
      sourceNumber: 34,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (An – Trường nội trú Sunrise) và chép lại câu bắt đầu bằng <b>Our school has</b>:',
      accepted: [
        'our school has thirty-five classrooms and a modern computer lab',
        'our school has thirty five classrooms and a modern computer lab',
        'our school has 35 classrooms and a modern computer lab',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 5 Audio 1: “Our school has thirty-five classrooms and a modern computer lab.”',
      origin: 'v2-mock-test-5-dictation',
      locator: 'Practice Test 5 · Audio 1',
    },
  },
  {
    id: 't5-2.mp3',
    groupId: 'grp-t5-l2',
    title: 'Test 5 · Listening 2 (Walking Tour in a Coastal Town)',
    voice: 'Daniel',
    rate: 152,
    origin: 'v2-mock-test-5-synthetic-tts',
    unitIds: ['u4'],
    topicIds: ['places'],
    questionIds: ['t5-5', 't5-6', 't5-7', 't5-8'],
    transcript:
      'Welcome to our quiet coastal town! To get to the new art gallery from here, walk straight ahead and take the second turning on the left. You will see it right opposite the post office. If you want fresh seafood, visit the harbour market, though it is much noisier on Sundays than on Saturdays. Most visitors rent bicycles because cycling is faster and easier than driving in our narrow streets.',
    dictation: {
      id: 'v2-ld-10',
      sourceNumber: 35,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Hướng dẫn tham quan thị trấn biển) và chép lại câu bắt đầu bằng <b>You will see it</b>:',
      accepted: ['you will see it right opposite the post office'],
      explanationVi: 'Nguyên văn trong transcript Test 5 Audio 2: “You will see it right opposite the post office.”',
      origin: 'v2-mock-test-5-dictation',
      locator: 'Practice Test 5 · Audio 2',
    },
  },
  {
    id: 't6-1.mp3',
    groupId: 'grp-t6-l1',
    title: 'Test 6 · Listening 1 (Teacher Briefing – Ba Be Lake Trip)',
    voice: 'Daniel',
    rate: 152,
    origin: 'v2-mock-test-6-synthetic-tts',
    unitIds: ['u5'],
    topicIds: ['travel', 'signs'],
    questionIds: ['t6-1', 't6-2', 't6-3', 't6-4'],
    transcript:
      'Listen carefully, class six A! Tomorrow our coach to Ba Be Lake leaves at seven o’clock sharp, so everyone must be at the school gate fifteen minutes earlier, at six forty-five. Please pack a waterproof coat, a small torch and some plasters in your backpack. In the afternoon, we are taking a boat trip to explore a cave and a waterfall. Remember, you must stay with your group leader at all times.',
    dictation: {
      id: 'v2-ld-11',
      sourceNumber: 36,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Dặn dò chuyến đi Hồ Ba Bể) và chép lại câu bắt đầu bằng <b>Please pack</b>:',
      accepted: [
        'please pack a waterproof coat, a small torch and some plasters in your backpack',
        'please pack a waterproof coat a small torch and some plasters in your backpack',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 6 Audio 1: “Please pack a waterproof coat, a small torch and some plasters in your backpack.”',
      origin: 'v2-mock-test-6-dictation',
      locator: 'Practice Test 6 · Audio 1',
    },
  },
  {
    id: 't6-2.mp3',
    groupId: 'grp-t6-l2',
    title: 'Test 6 · Listening 2 (Linh – Tet Reunion in Hue)',
    voice: 'Samantha',
    rate: 152,
    origin: 'v2-mock-test-6-synthetic-tts',
    unitIds: ['u2', 'u4', 'u6'],
    topicIds: ['tet', 'house'],
    questionIds: ['t6-5', 't6-6', 't6-7', 't6-8'],
    transcript:
      'Hi, I’m Linh. Every Tet, my parents and I travel to Hue by train on Friday evening to celebrate with my grandparents. Their house near the Perfume River is older than our city apartment, but the garden is much cleaner and quieter. On New Year’s Eve, I love sitting in the kitchen to help my grandmother boil sticky rice cakes. The next morning, we wish our grandparents good health before receiving lucky money.',
    dictation: {
      id: 'v2-ld-12',
      sourceNumber: 37,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Linh – Đón Tết ở Huế) và chép lại câu bắt đầu bằng <b>The next morning</b>:',
      accepted: [
        'the next morning, we wish our grandparents good health before receiving lucky money',
        'the next morning we wish our grandparents good health before receiving lucky money',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 6 Audio 2: “The next morning, we wish our grandparents good health before receiving lucky money.”',
      origin: 'v2-mock-test-6-dictation',
      locator: 'Practice Test 6 · Audio 2',
    },
  },
  {
    id: 't7-1.mp3',
    groupId: 'grp-t7-l1',
    title: 'Test 7 · Listening 1 (Trang – New School & Music Club)',
    voice: 'Samantha',
    rate: 145,
    origin: 'v2-mock-test-7-synthetic-tts',
    unitIds: ['u1', 'u3'],
    topicIds: ['school', 'friends'],
    questionIds: ['t7-1', 't7-2', 't7-3', 't7-4'],
    transcript:
      'Hello, I’m Trang. I’m in Grade 6 at Hoa Sen Secondary School. My classmate Nam plays the guitar very well, and he is very friendly and patient. We both join the school music club. The club usually meets on Tuesday afternoons, but this week we are meeting on Wednesday at half past four. Remember to bring a music notebook to the practice room.',
    dictation: {
      id: 'v2-ld-13',
      sourceNumber: 38,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Trang – Trường mới & CLB Âm nhạc) và chép lại câu bắt đầu bằng <b>My classmate Nam</b>:',
      accepted: [
        'my classmate nam plays the guitar very well and he is very friendly and patient',
        'my classmate nam plays the guitar very well, and he is very friendly and patient',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 7 Audio 1: “My classmate Nam plays the guitar very well, and he is very friendly and patient.”',
      origin: 'v2-mock-test-7-dictation',
      locator: 'Practice Test 7 · Audio 1',
    },
  },
  {
    id: 't7-2.mp3',
    groupId: 'grp-t7-l2',
    title: 'Test 7 · Listening 2 (Huy – Weekend Trip to Hoi An)',
    voice: 'Daniel',
    rate: 145,
    origin: 'v2-mock-test-7-synthetic-tts',
    unitIds: ['u5', 'u4'],
    topicIds: ['travel', 'places'],
    questionIds: ['t7-5', 't7-6', 't7-7', 't7-8'],
    transcript:
      'Hi, I’m Huy. This weekend, my family is going to Hoi An Old Town by bus. The trip takes about forty-five minutes from our house in Da Nang. In the evening, we want to see the colourful lanterns beside the Thu Bon River and eat some local noodles. The streets in the old town are quieter and narrower than the main roads in Da Nang. Remember, visitors must walk on the old streets at night and mustn’t ride motorbikes there.',
    dictation: {
      id: 'v2-ld-14',
      sourceNumber: 39,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Huy – Chuyến đi Hội An cuối tuần) và chép lại câu bắt đầu bằng <b>The streets in</b>:',
      accepted: [
        'the streets in the old town are quieter and narrower than the main roads in da nang',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 7 Audio 2: “The streets in the old town are quieter and narrower than the main roads in Da Nang.”',
      origin: 'v2-mock-test-7-dictation',
      locator: 'Practice Test 7 · Audio 2',
    },
  },
  {
    id: 't8-1.mp3',
    groupId: 'grp-t8-l1',
    title: 'Test 8 · Listening 1 (Khoa – Best Friend & Football Club)',
    voice: 'Daniel',
    rate: 145,
    origin: 'v2-mock-test-8-synthetic-tts',
    unitIds: ['u3', 'u1'],
    topicIds: ['friends', 'daily-routines'],
    questionIds: ['t8-1', 't8-2', 't8-3', 't8-4'],
    transcript:
      'Hi, I’m Khoa. My best friend is Bao. He is tall with short black hair, and he is very sporty and helpful. We live in the same neighbourhood, so we often cycle to school together. Our football club usually practises at four o’clock on Saturday afternoons. However, this weekend we are meeting at a quarter past eight in the morning for a friendly match. Our coach says everyone should bring trainers and a water bottle.',
    dictation: {
      id: 'v2-ld-15',
      sourceNumber: 40,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Khoa – Bạn thân Bảo & CLB Bóng đá) và chép lại câu bắt đầu bằng <b>We live in</b>:',
      accepted: [
        'we live in the same neighbourhood so we often cycle to school together',
        'we live in the same neighbourhood, so we often cycle to school together',
        'we live in the same neighborhood so we often cycle to school together',
        'we live in the same neighborhood, so we often cycle to school together',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 8 Audio 1: “We live in the same neighbourhood, so we often cycle to school together.”',
      origin: 'v2-mock-test-8-dictation',
      locator: 'Practice Test 8 · Audio 1',
    },
  },
  {
    id: 't8-2.mp3',
    groupId: 'grp-t8-l2',
    title: 'Test 8 · Listening 2 (Ngoc – Getting Ready for Tet)',
    voice: 'Samantha',
    rate: 145,
    origin: 'v2-mock-test-8-synthetic-tts',
    unitIds: ['u6'],
    topicIds: ['tet'],
    questionIds: ['t8-5', 't8-6', 't8-7', 't8-8'],
    transcript:
      'Hello, I’m Ngoc. Tet is my favourite holiday of the year. On the twenty-eighth day of the lunar month, I go to the flower market with my parents. We buy a small kumquat tree and some red envelopes there. At home, I help my mother clean the kitchen and make banh chung. My grandmother always reminds us that we should give kind wishes to our relatives, and we shouldn’t break bowls or plates at Tet.',
    dictation: {
      id: 'v2-ld-16',
      sourceNumber: 41,
      difficulty: 'standard',
      prompt: 'Nghe đoạn ghi âm (Ngọc – Chuẩn bị đón Tết) và chép lại câu bắt đầu bằng <b>We buy a</b>:',
      accepted: [
        'we buy a small kumquat tree and some red envelopes there',
      ],
      explanationVi: 'Nguyên văn trong transcript Test 8 Audio 2: “We buy a small kumquat tree and some red envelopes there.”',
      origin: 'v2-mock-test-8-dictation',
      locator: 'Practice Test 8 · Audio 2',
    },
  },
];

// ============================================================================
// 12 NEW READING GROUPS (2 per test × 6 tests)
// ============================================================================
const NEW_READING_GROUPS = [
  {
    id: 'grp-t3-r1',
    kind: 'notice',
    title: 'Test 3 · Science Club Notice',
    text: 'SCIENCE CLUB NOTICE<br/>Do you enjoy doing fun experiments? Join our Science Club!<br/>- Time: (27) _____ Wednesday afternoon, from 3:30 to 5:00 p.m.<br/>- Place: Lab 2, on the second floor.<br/>- Note: Please bring a notebook. You don’t need to bring (28) _____ tools because the lab has everything.',
    questionIds: ['t3-27', 't3-28'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t3-r2',
    kind: 'passage',
    title: 'Test 3 · Tuan’s Neighbourhood in Da Nang',
    text: 'My name is Tuan, and I live in a coastal neighbourhood in Da Nang. My house is only ten minutes by bike from My Khe Beach. There is a clean market, a secondary school and a sports centre near my home. The streets here are wider and cleaner than those in my old town. Every Sunday morning, my brother and I cycle along the beach and breathe the fresh air. In summer, the beach becomes quite <u>crowded</u> with tourists, but people are very friendly and helpful. I never want to move anywhere else.',
    questionIds: ['t3-29', 't3-30', 't3-31', 't3-32'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t4-r1',
    kind: 'notice',
    title: 'Test 4 · Green Summer Camp Rules',
    text: 'GREEN SUMMER CAMP<br/>Welcome all Grade 6 campers to Cuc Phuong Forest!<br/>- Breakfast starts (27) _____ 6:30 a.m. in the dining hall.<br/>- Always walk on the trails and wear strong shoes.<br/>- Campers (28) _____ light fires in the forest because it is very dangerous.',
    questionIds: ['t4-27', 't4-28'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t4-r2',
    kind: 'passage',
    title: 'Test 4 · Discovering Cat Ba Island',
    text: 'Cat Ba is the largest island in Ha Long Bay in northern Viet Nam. It is <u>famous</u> for its green national park, limestone mountains and clear blue beaches. Visitors can take a ferry from Hai Phong City to reach the island. Many tourists enjoy kayaking in Lan Ha Bay or cycling through Viet Hai Village. If you plan to hike in Cat Ba National Park, you should bring enough drinking water, insect cream and a good compass. Remember not to drop litter or feed wild monkeys in the forest.',
    questionIds: ['t4-29', 't4-30', 't4-31', 't4-32'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t5-r1',
    kind: 'notice',
    title: 'Test 5 · School Library Rules',
    text: 'SCHOOL LIBRARY RULES<br/>Open: Monday – Friday (7:30 a.m. – 4:30 p.m.)<br/>1. Students (27) _____ show their library cards before borrowing books.<br/>2. Do not bring food or (28) _____ sweet drinks into the reading area.<br/>3. Return all books on time so other students can read them.',
    questionIds: ['t5-27', 't5-28'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t5-r2',
    kind: 'passage',
    title: 'Test 5 · Exploring Fansipan and Sa Pa',
    text: 'Fansipan is the highest mountain in Viet Nam, often called the “Roof of Indochina”. Located near Sa Pa Town in Lao Cai Province, <u>it</u> attracts thousands of visitors every year. Today, tourists can take a modern cable car to reach the top in about twenty minutes instead of climbing for two days. Because the weather at the peak is much colder and windier than in Sa Pa Town, visitors should wear warm coats, scarves and gloves. On clear mornings, you can stand above the white clouds and take amazing photos, but you must stay behind the safety rails.',
    questionIds: ['t5-29', 't5-30', 't5-31', 't5-32'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t6-r1',
    kind: 'notice',
    title: 'Test 6 · Spring Charity Fair Announcement',
    text: 'SPRING CHARITY FAIR<br/>Celebrate Tet and help children in mountainous areas!<br/>- Date: Sunday morning, (27) _____ 24th January, in the schoolyard.<br/>- Each class prepares a stall selling handmade cards or traditional food.<br/>- Would you like to donate (28) _____ warm clothes or storybooks? Bring them to Room 102 before Friday!',
    questionIds: ['t6-27', 't6-28'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t6-r2',
    kind: 'passage',
    title: 'Test 6 · Two Cousins, Two Homes',
    text: 'Minh and his cousin Ha live in very different places. Minh lives with his parents in an apartment on the twelfth floor in Ha Noi. From his balcony, he can see busy streets, shopping malls and tall buildings. Ha lives in a wooden stilt house in a peaceful valley in Mai Chau. Around her house, there are green rice fields and small streams. Although Ha’s village does not have a cinema or a supermarket, the air is much fresher and the neighbours are very close. Every Tet holiday, Minh’s family drives to Mai Chau so <u>they</u> can enjoy sticky rice, watch traditional dances and relax together.',
    questionIds: ['t6-29', 't6-30', 't6-31', 't6-32'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t7-r1',
    kind: 'notice',
    title: 'Test 7 · Book Club Notice',
    text: 'SCHOOL BOOK CLUB<br/>Love reading stories? Come and join us!<br/>- Time: (27) _____ Friday afternoon, from 3:00 to 4:15 p.m.<br/>- Place: Room 105, next to the school library.<br/>- We have (28) _____ new comic books and short stories for all members to share.',
    questionIds: ['t7-27', 't7-28'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t7-r2',
    kind: 'passage',
    title: 'Test 7 · Linh’s Cosy Flat in Hue',
    text: 'My name is Linh, and my family lives in a cosy flat on the third floor in Hue. It is near the Perfume River, so we can walk along the riverbank every evening. Our flat has a bright living room, two bedrooms, a small kitchen and a sunny balcony. In my bedroom, there is a desk under the window and a wardrobe opposite my bed. The area around our building is much quieter and more <u>peaceful</u> than the busy city centre. At weekends, my parents often take me to visit old pagodas or try famous local dishes near our home.',
    questionIds: ['t7-29', 't7-30', 't7-31', 't7-32'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t8-r1',
    kind: 'notice',
    title: 'Test 8 · History Museum Visit',
    text: 'HISTORY MUSEUM TRIP<br/>Notice for all Grade 6 students:<br/>- The school bus leaves (27) _____ 8:00 a.m. sharp this Sunday.<br/>- Please wear your school uniform and bring a small bottle of water.<br/>- Inside the museum, students (28) _____ touch the old objects or take flash photos.',
    questionIds: ['t8-27', 't8-28'],
    atomic: true,
    ordered: true,
  },
  {
    id: 'grp-t8-r2',
    kind: 'passage',
    title: 'Test 8 · Discovering Phong Nha Cave',
    text: 'Phong Nha Cave is a famous natural wonder in Quang Binh Province, central Viet Nam. To enter the cave, visitors take a short boat trip along the Son River. Inside the cave, the air is much cooler than outside, even on hot summer days. Tourists can admire <u>amazing</u> rock shapes and clear underground water under the soft lights. If you visit Phong Nha Cave, you should wear comfortable shoes and bring a light jacket. Remember not to drop rubbish into the river so we can keep the wonder clean.',
    questionIds: ['t8-29', 't8-30', 't8-31', 't8-32'],
    atomic: true,
    ordered: true,
  },
];

// ============================================================================
// PRACTICE TEST 3 (Khá · +10% độ khó: 26 basic + 14 medium = 35% applied)
// ============================================================================
function buildMock03() {
  const S = 'test3';
  const T = 3;
  const items = [
    // Listening 1 (t3-1..4) — 2 basic, 2 medium
    makeMcq({
      id: 't3-1', sourceId: S, sourceNumber: 1, testNumber: T, skill: 'listening',
      unitIds: ['u3'], topicIds: ['friends'], difficulty: 'basic',
      groupId: 'grp-t3-l1', audioRef: 't3-1.mp3',
      prompt: 'What does Chau look like?',
      options: ['She has short straight hair.', 'She has long blond hair.', 'She has shoulder-length curly hair.', 'She wears glasses and has black hair.'],
      correctIndex: 2,
      explanationVi: 'Trong bài nghe: “She has shoulder-length curly hair and she is very creative.”',
    }),
    makeMcq({
      id: 't3-2', sourceId: S, sourceNumber: 2, testNumber: T, skill: 'listening',
      unitIds: ['u3'], topicIds: ['friends'], difficulty: 'basic',
      groupId: 'grp-t3-l1', audioRef: 't3-1.mp3',
      prompt: 'Which club are Phuong and Chau in?',
      options: ['The music club', 'The art club', 'The English club', 'The judo club'],
      correctIndex: 1,
      explanationVi: 'Hai bạn thích vẽ nên tham gia CLB Mỹ thuật (“we are in the school art club”).',
    }),
    makeMcq({
      id: 't3-3', sourceId: S, sourceNumber: 3, testNumber: T, skill: 'listening',
      unitIds: ['u1'], topicIds: ['school', 'daily-routines'], difficulty: 'medium',
      groupId: 'grp-t3-l1', audioRef: 't3-1.mp3',
      prompt: 'When is the art club meeting THIS week?',
      options: ['Thursday at 3:15 p.m.', 'Thursday at 3:45 p.m.', 'Friday at 3:15 p.m.', 'Friday at 2:45 p.m.'],
      correctIndex: 2,
      explanationVi: 'Bẫy tự đính chính + đổi giờ chữ sang số: thường họp thứ Năm nhưng tuần này họp thứ Sáu lúc “a quarter past three” (3:15).',
    }),
    makeMcq({
      id: 't3-4', sourceId: S, sourceNumber: 4, testNumber: T, skill: 'listening',
      unitIds: ['u1'], topicIds: ['school'], difficulty: 'basic',
      groupId: 'grp-t3-l1', audioRef: 't3-1.mp3',
      prompt: 'What does everyone need to bring to the club?',
      options: ['Coloured pencils', 'A box of watercolours', 'A pair of scissors', 'White paper'],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “Everyone needs to bring a box of watercolours.”',
    }),

    // Listening 2 (t3-5..8) — 3 basic, 1 medium
    makeMcq({
      id: 't3-5', sourceId: S, sourceNumber: 5, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t3-l2', audioRef: 't3-2.mp3',
      prompt: 'How is Quang’s family travelling to Mui Ne?',
      options: ['By train', 'By plane', 'By coach', 'By boat'],
      correctIndex: 2,
      explanationVi: 'Gia đình Quang đi Mũi Né bằng xe khách đường dài (“by coach”).',
    }),
    makeMcq({
      id: 't3-6', sourceId: S, sourceNumber: 6, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t3-l2', audioRef: 't3-2.mp3',
      prompt: 'How long does the journey take?',
      options: ['About two hours', 'About three hours', 'About four hours', 'About five hours'],
      correctIndex: 2,
      explanationVi: 'Chuyến đi mất khoảng 4 tiếng (“takes about four hours”).',
    }),
    makeMcq({
      id: 't3-7', sourceId: S, sourceNumber: 7, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t3-l2', audioRef: 't3-2.mp3',
      prompt: 'What natural place in Mui Ne does Quang want to see?',
      options: ['A large cave', 'A high waterfall', 'The red sand dunes', 'A green island'],
      correctIndex: 2,
      explanationVi: 'Quang muốn ngắm đồi cát đỏ (“the red sand dunes”).',
    }),
    makeMcq({
      id: 't3-8', sourceId: S, sourceNumber: 8, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g8'], difficulty: 'medium',
      groupId: 'grp-t3-l2', audioRef: 't3-2.mp3',
      prompt: 'According to Quang’s mother, what mustn’t they do?',
      options: ['Forget their cameras', 'Walk on the sand dunes', 'Swim far from the beach', 'Go out in the afternoon'],
      correctIndex: 2,
      explanationVi: 'Mẹ dặn không được bơi xa bờ (“we mustn’t swim far from the beach”).',
    }),

    // Phonetics (t3-9..14) — 4 basic, 2 medium
    makeMcq({
      id: 't3-9', sourceId: S, sourceNumber: 9, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u1'], topicIds: ['school'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['l<u>u</u>nch', 's<u>u</u>bject', 'r<u>u</u>bber', 'm<u>u</u>sic'],
      correctIndex: 3,
      explanationVi: 'music phát âm là /juː/; lunch, subject, rubber đều phát âm là /ʌ/.',
    }),
    makeMcq({
      id: 't3-10', sourceId: S, sourceNumber: 10, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['lamp<u>s</u>', 'desk<u>s</u>', 'book<u>s</u>', 'room<u>s</u>'],
      correctIndex: 3,
      explanationVi: 'rooms kết thúc bằng âm hữu thanh /m/ nên -s đọc là /z/; lamps, desks, books đọc là /s/.',
    }),
    makeMcq({
      id: 't3-11', sourceId: S, sourceNumber: 11, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'medium',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['ch<u>ea</u>p', 'p<u>ea</u>ceful', 'cl<u>ea</u>n', 'h<u>ea</u>vy'],
      correctIndex: 3,
      explanationVi: 'heavy có “ea” đọc là /e/; cheap, peaceful, clean đều đọc là /iː/.',
    }),
    makeMcq({
      id: 't3-12', sourceId: S, sourceNumber: 12, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['<u>s</u>pecial', '<u>s</u>pring', '<u>s</u>ugar', '<u>s</u>ummer'],
      correctIndex: 2,
      explanationVi: 'sugar bắt đầu bằng âm /ʃ/; special, spring, summer bắt đầu bằng âm /s/.',
    }),
    makeMcq({
      id: 't3-13', sourceId: S, sourceNumber: 13, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u2', 'u4'], topicIds: ['house', 'places'], difficulty: 'basic',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['garden', 'hotel', 'pencil', 'table'],
      correctIndex: 1,
      explanationVi: 'hoˈtel nhấn âm 2; ˈgarden, ˈpencil, ˈtable nhấn âm 1.',
    }),
    makeMcq({
      id: 't3-14', sourceId: S, sourceNumber: 14, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u3', 'u4'], topicIds: ['friends', 'places'], difficulty: 'medium',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['noisy', 'modern', 'polite', 'quiet'],
      correctIndex: 2,
      explanationVi: 'poˈlite nhấn âm 2; ˈnoisy, ˈmodern, ˈquiet nhấn âm 1.',
    }),

    // Vocabulary & Grammar (t3-15..26, 12 items) — 7 basic, 5 medium
    makeMcq({
      id: 't3-15', sourceId: S, sourceNumber: 15, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['school', 'daily-routines'], grammarIds: ['g1'], subtopicIds: ['collocations'], difficulty: 'basic',
      prompt: 'My sister and I _____ judo in the school gym every Tuesday afternoon.',
      options: ['do', 'play', 'have', 'study'],
      correctIndex: 0,
      explanationVi: 'Cụm động từ cố định: do judo (tập võ judo); chủ ngữ số nhiều dùng “do”.',
    }),
    makeMcq({
      id: 't3-16', sourceId: S, sourceNumber: 16, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g2'], difficulty: 'medium',
      prompt: 'Minh _____ late for school because he gets up early every morning.',
      options: ['never is', 'is never', 'doesn’t never', 'isn’t never'],
      correctIndex: 1,
      explanationVi: 'Trạng từ tần suất (never) đứng SAU động từ to be: “is never” (không dùng phủ định kép isn’t never).',
    }),
    makeMcq({
      id: 't3-17', sourceId: S, sourceNumber: 17, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house', 'friends'], grammarIds: ['g3'], difficulty: 'medium',
      prompt: 'Look at those colourful school bags! They are the _____ new bags.',
      options: ['childrens’', 'children’s', 'childrens', 'children'],
      correctIndex: 1,
      explanationVi: 'Danh từ số nhiều bất quy tắc “children” thêm ’s khi tạo sở hữu cách: children’s.',
    }),
    makeMcq({
      id: 't3-18', sourceId: S, sourceNumber: 18, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
      prompt: 'In our living room, the television is _____ the bookshelf and the window.',
      options: ['next', 'front', 'between', 'under'],
      correctIndex: 2,
      explanationVi: 'Cấu trúc “between A and B”: ở giữa giá sách và cửa sổ.',
    }),
    makeMcq({
      id: 't3-19', sourceId: S, sourceNumber: 19, testNumber: T, skill: 'grammar',
      unitIds: ['u1', 'u3'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g5'], difficulty: 'medium',
      prompt: 'Listen! Someone _____ the piano in the music room right now.',
      options: ['plays', 'play', 'is playing', 'are playing'],
      correctIndex: 2,
      explanationVi: '“Listen!” + “right now” → Hiện tại tiếp diễn; đại từ bất định “Someone” chia ngôi số ít: is playing.',
    }),
    makeMcq({
      id: 't3-20', sourceId: S, sourceNumber: 20, testNumber: T, skill: 'grammar',
      unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['vocab-dialogue'], difficulty: 'basic',
      prompt: 'Elena always shares her snacks and helps her classmates. She is very _____.',
      options: ['shy', 'kind', 'boring', 'lazy'],
      correctIndex: 1,
      explanationVi: 'Hay chia sẻ và giúp đỡ bạn bè → kind (tốt bụng).',
    }),
    makeMcq({
      id: 't3-21', sourceId: S, sourceNumber: 21, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'The streets in the old quarter are _____ than the avenues in the new city centre.',
      options: ['narrower', 'more narrow', 'narrowest', 'narrow'],
      correctIndex: 0,
      explanationVi: 'Tính từ “narrow” tạo so sánh hơn bằng cách thêm -er: narrower (+ than).',
    }),
    makeMcq({
      id: 't3-22', sourceId: S, sourceNumber: 22, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g7'], difficulty: 'medium',
      prompt: 'How _____ homework does your English teacher give you at weekends?',
      options: ['many', 'much', 'few', 'any'],
      correctIndex: 1,
      explanationVi: '“homework” là danh từ không đếm được → dùng “How much homework”.',
    }),
    makeMcq({
      id: 't3-23', sourceId: S, sourceNumber: 23, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel', 'signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'Visitors _____ pick wild flowers in the national park. It’s against the rules.',
      options: ['must', 'mustn’t', 'should', 'can'],
      correctIndex: 1,
      explanationVi: 'Vi phạm nội quy vườn quốc gia → cấm đoán: mustn’t.',
    }),
    makeMcq({
      id: 't3-24', sourceId: S, sourceNumber: 24, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'Children _____ say “Happy New Year” when they visit their grandparents at Tet.',
      options: ['should', 'shouldn’t', 'mustn’t', 'aren’t'],
      correctIndex: 0,
      explanationVi: 'Lời khuyên về việc nên làm dịp Tết: should.',
    }),
    makeMcq({
      id: 't3-25', sourceId: S, sourceNumber: 25, testNumber: T, skill: 'grammar',
      unitIds: ['u5', 'u6'], topicIds: ['house'], grammarIds: ['g10'], subtopicIds: ['there-is-are'], difficulty: 'basic',
      prompt: 'Are there _____ new pictures on your bedroom wall?',
      options: ['some', 'a', 'any', 'much'],
      correctIndex: 2,
      explanationVi: 'Câu hỏi Yes/No với danh từ đếm được số nhiều (pictures) → dùng “any”.',
    }),
    makeMcq({
      id: 't3-26', sourceId: S, sourceNumber: 26, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['vocab-dialogue'], subtopicIds: ['short-responses'], difficulty: 'basic',
      prompt: '— “Excuse me, could you tell me the way to the post office?”<br/>— “_____”',
      options: [
        'Go straight and take the first turning on the right.',
        'Yes, I like sending letters very much.',
        'The post office is bigger than the bank.',
        'No, thank you. I’m fine.',
      ],
      correctIndex: 0,
      explanationVi: 'Câu hỏi xin chỉ đường → đáp lại bằng lời chỉ dẫn đường đi phù hợp.',
    }),

    // Reading (t3-27..34, 8 items) — 6 basic, 2 medium
    makeMcq({
      id: 't3-27', sourceId: S, sourceNumber: 27, testNumber: T, skill: 'reading',
      unitIds: ['u1'], topicIds: ['school', 'signs'], grammarIds: [], subtopicIds: ['prepositions-of-time'], difficulty: 'basic',
      groupId: 'grp-t3-r1',
      prompt: 'Choose the best word for blank (27).',
      options: ['in', 'on', 'at', 'from'],
      correctIndex: 1,
      explanationVi: 'Trước buổi của một thứ cụ thể trong tuần (“Wednesday afternoon”) dùng giới từ “on”.',
    }),
    makeMcq({
      id: 't3-28', sourceId: S, sourceNumber: 28, testNumber: T, skill: 'reading',
      unitIds: ['u5', 'u6'], topicIds: ['school'], grammarIds: ['g10'], difficulty: 'basic',
      groupId: 'grp-t3-r1',
      prompt: 'Choose the best word for blank (28).',
      options: ['some', 'any', 'a', 'much'],
      correctIndex: 1,
      explanationVi: 'Câu phủ định (“don’t need to bring”) + danh từ số nhiều “tools” → dùng “any”.',
    }),
    makeMcq({
      id: 't3-29', sourceId: S, sourceNumber: 29, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'basic',
      groupId: 'grp-t3-r2',
      prompt: 'What is the passage mainly about?',
      options: ['Tuan’s new secondary school', 'A summer holiday in Hoi An', 'Tuan’s coastal neighbourhood in Da Nang', 'How to ride a bike safely'],
      correctIndex: 2,
      explanationVi: 'Đoạn văn giới thiệu khu phố ven biển ở Đà Nẵng nơi Tuấn đang sống.',
    }),
    makeMcq({
      id: 't3-30', sourceId: S, sourceNumber: 30, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places', 'daily-routines'], difficulty: 'basic',
      groupId: 'grp-t3-r2',
      prompt: 'How far is Tuan’s house from My Khe Beach?',
      options: ['Five minutes on foot', 'Ten minutes by bike', 'Twenty minutes by bus', 'Half an hour by car'],
      correctIndex: 1,
      explanationVi: 'Trong bài đọc: “My house is only ten minutes by bike from My Khe Beach.”',
    }),
    makeMcq({
      id: 't3-31', sourceId: S, sourceNumber: 31, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'medium',
      groupId: 'grp-t3-r2',
      prompt: 'The word “<u>crowded</u>” in the passage is OPPOSITE in meaning to _____.',
      options: ['busy', 'quiet and empty', 'modern', 'noisy'],
      correctIndex: 1,
      explanationVi: 'crowded (đông đúc) >< quiet and empty (vắng vẻ, yên tĩnh).',
    }),
    makeMcq({
      id: 't3-32', sourceId: S, sourceNumber: 32, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'medium',
      groupId: 'grp-t3-r2',
      prompt: 'Which statement is NOT true according to the passage?',
      options: [
        'There is a sports centre near Tuan’s home.',
        'Tuan cycles along the beach with his brother on Sunday mornings.',
        'The streets in Tuan’s old town were wider than the streets here.',
        'People in Tuan’s neighbourhood are friendly and helpful.',
      ],
      correctIndex: 2,
      explanationVi: 'Bài viết nói đường ở khu phố hiện tại rộng hơn ở thị trấn cũ (“wider and cleaner than those in my old town”), nên câu C sai.',
    }),
    makeMcq({
      id: 't3-33', sourceId: S, sourceNumber: 33, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'What does this zoo sign mean? <b>ZOO NOTICE: PLEASE DO NOT FEED THE ANIMALS.</b>',
      options: [
        'You must give food to the animals.',
        'You mustn’t give food to the animals.',
        'You should bring your pets to the zoo.',
        'Animals in the zoo do not eat anything.',
      ],
      correctIndex: 1,
      explanationVi: '“Do not feed the animals” = không được cho thú ăn (mustn’t give food to the animals).',
    }),
    makeMcq({
      id: 't3-34', sourceId: S, sourceNumber: 34, testNumber: T, skill: 'reading',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      prompt: 'Put the sentences in the correct order to describe Tet preparation.<br/>a. Next, we buy peach blossoms and decorate the living room.<br/>b. First, my family cleans every room in our house.<br/>c. Finally, we put on new clothes to welcome New Year’s Day.',
      options: ['a–b–c', 'b–a–c', 'b–c–a', 'c–a–b'],
      correctIndex: 1,
      explanationVi: 'Trình tự thời gian hợp lý: First (b) → Next (a) → Finally (c).',
    }),

    // Writing (t3-35..40, 6 items) — 4 basic, 2 medium
    makeMcq({
      id: 't3-35', sourceId: S, sourceNumber: 35, testNumber: T, skill: 'writing',
      unitIds: ['u1', 'u2'], topicIds: ['school'], grammarIds: ['g1'], subtopicIds: ['there-is-are', 'have-has'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>There are thirty-six students in my class.</b>',
      options: [
        'My class has thirty-six students.',
        'My class have thirty-six students.',
        'My class is thirty-six students.',
        'Thirty-six students has my class.',
      ],
      correctIndex: 0,
      explanationVi: 'There are + N số nhiều + in S ↔ S (ngôi 3 số ít: My class) + has + N số nhiều.',
    }),
    makeMcq({
      id: 't3-36', sourceId: S, sourceNumber: 36, testNumber: T, skill: 'writing',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'Choose the sentence that is closest in meaning to: <b>Life in the countryside is quieter than life in the city.</b>',
      options: [
        'Life in the city is quieter than life in the countryside.',
        'Life in the city is noisier than life in the countryside.',
        'Life in the countryside is noisier than life in the city.',
        'Life in the city is as quiet as life in the countryside.',
      ],
      correctIndex: 1,
      explanationVi: 'Đảo chiều so sánh hơn với cặp tính từ trái nghĩa: quieter ↔ noisier.',
    }),
    makeMcq({
      id: 't3-37', sourceId: S, sourceNumber: 37, testNumber: T, skill: 'writing',
      unitIds: ['u6'], topicIds: ['daily-routines'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>It is not a good idea for children to stay up too late.</b>',
      options: [
        'Children should stay up too late.',
        'Children shouldn’t stay up too late.',
        'Children must staying up too late.',
        'Children shouldn’t to stay up too late.',
      ],
      correctIndex: 1,
      explanationVi: 'It is not a good idea to V ↔ S + shouldn’t + V nguyên mẫu.',
    }),
    makeMcq({
      id: 't3-38', sourceId: S, sourceNumber: 38, testNumber: T, skill: 'writing',
      unitIds: ['u3'], topicIds: ['friends', 'travel'], grammarIds: ['g5'], difficulty: 'medium',
      prompt: 'Choose the best sentence built from the cues: <b>Mai / visit / Ha Long Bay / her cousins / this Saturday.</b>',
      options: [
        'Mai visit Ha Long Bay with her cousins this Saturday.',
        'Mai is visiting Ha Long Bay with her cousins this Saturday.',
        'Mai are visiting Ha Long Bay with her cousins this Saturday.',
        'Mai visiting Ha Long Bay her cousins this Saturday.',
      ],
      correctIndex: 1,
      explanationVi: 'Kế hoạch có thời gian cụ thể “this Saturday” dùng Hiện tại tiếp diễn (is visiting) và bổ sung giới từ “with”.',
    }),
    makeMcq({
      id: 't3-39', sourceId: S, sourceNumber: 39, testNumber: T, skill: 'writing',
      unitIds: ['u5', 'u6'], topicIds: ['daily-routines'], grammarIds: ['g7', 'g10'], subtopicIds: ['there-is-are'], difficulty: 'medium',
      prompt: 'Choose the best sentence built from the cues: <b>There / not / any / milk / left / fridge.</b>',
      options: [
        'There aren’t any milk left in the fridge.',
        'There isn’t some milk left in the fridge.',
        'There isn’t any milk left in the fridge.',
        'There not any milk left on the fridge.',
      ],
      correctIndex: 2,
      explanationVi: 'milk không đếm được → There isn’t any milk + cụm giới từ “in the fridge”.',
    }),
    makeMcq({
      id: 't3-40', sourceId: S, sourceNumber: 40, testNumber: T, skill: 'writing',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g2'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>My father / usually / read / newspaper / before / breakfast.</b>',
      options: [
        'My father usually reads a newspaper before breakfast.',
        'My father reads usually a newspaper before breakfast.',
        'My father usually read newspaper before breakfast.',
        'My father is usually reading newspaper before breakfast.',
      ],
      correctIndex: 0,
      explanationVi: 'Thói quen ở Hiện tại đơn: trạng từ “usually” đứng trước động từ thường chia ngôi 3 số ít “reads”.',
    }),
  ];

  return items;
}

// ============================================================================
// PRACTICE TEST 4 (Khá · +10% độ khó: 26 basic + 14 medium = 35% applied)
// ============================================================================
function buildMock04() {
  const S = 'test4';
  const T = 4;
  return [
    // Listening 1 (t4-1..4) — 2 basic, 2 medium
    makeMcq({
      id: 't4-1', sourceId: S, sourceNumber: 1, testNumber: T, skill: 'listening',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'basic',
      groupId: 'grp-t4-l1', audioRef: 't4-1.mp3',
      prompt: 'Where is Kien’s grandparents’ country house?',
      options: ['In Nam Dinh', 'In Ninh Binh', 'In Hai Phong', 'In Thanh Hoa'],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “my grandparents’ country house in Ninh Binh”.',
    }),
    makeMcq({
      id: 't4-2', sourceId: S, sourceNumber: 2, testNumber: T, skill: 'listening',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
      groupId: 'grp-t4-l1', audioRef: 't4-1.mp3',
      prompt: 'What is behind the house?',
      options: ['A small lake', 'A swimming pool', 'A big fruit garden', 'A vegetable market'],
      correctIndex: 2,
      explanationVi: 'Phía sau nhà có một vườn cây ăn quả lớn (“with a big fruit garden behind it”).',
    }),
    makeMcq({
      id: 't4-3', sourceId: S, sourceNumber: 3, testNumber: T, skill: 'listening',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'medium',
      groupId: 'grp-t4-l1', audioRef: 't4-1.mp3',
      prompt: 'Where is the living room located?',
      options: [
        'Upstairs next to the guest room',
        'Between the kitchen and the grandparents’ bedroom',
        'Behind the kitchen',
        'In front of the fruit garden',
      ],
      correctIndex: 1,
      explanationVi: '“On the first floor, the living room is between the kitchen and my grandparents’ bedroom.”',
    }),
    makeMcq({
      id: 't4-4', sourceId: S, sourceNumber: 4, testNumber: T, skill: 'listening',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'medium',
      groupId: 'grp-t4-l1', audioRef: 't4-1.mp3',
      prompt: 'Which piece of furniture is next to the window in Kien’s guest room?',
      options: ['A wardrobe', 'A bookshelf', 'A wooden chest of drawers', 'An armchair'],
      correctIndex: 2,
      explanationVi: 'Trong phòng khách trên lầu có tủ ngăn kéo gỗ cạnh cửa sổ (“a wooden chest of drawers next to the window”).',
    }),

    // Listening 2 (t4-5..8) — 3 basic, 1 medium
    makeMcq({
      id: 't4-5', sourceId: S, sourceNumber: 5, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g5'], difficulty: 'basic',
      groupId: 'grp-t4-l2', audioRef: 't4-2.mp3',
      prompt: 'What is Vy helping her father do today?',
      options: ['Paint the gate', 'Clean the wooden furniture', 'Cook banh chung', 'Wash the dishes'],
      correctIndex: 1,
      explanationVi: '“Today I am helping my dad clean the wooden furniture in the living room.”',
    }),
    makeMcq({
      id: 't4-6', sourceId: S, sourceNumber: 6, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'medium',
      groupId: 'grp-t4-l2', audioRef: 't4-2.mp3',
      prompt: 'What tree is Vy’s mother buying THIS year?',
      options: ['A peach blossom tree', 'A big kumquat tree', 'An apricot blossom tree', 'An orange tree'],
      correctIndex: 1,
      explanationVi: 'Bẫy đối lập thói quen vs năm nay: mọi năm mua hoa đào nhưng năm nay mẹ chọn cây quất lớn (“a big kumquat tree”).',
    }),
    makeMcq({
      id: 't4-7', sourceId: S, sourceNumber: 7, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      groupId: 'grp-t4-l2', audioRef: 't4-2.mp3',
      prompt: 'Who does Vy’s family visit on the second day of Tet?',
      options: ['Their neighbours', 'Their cousins', 'Their teachers', 'Their grandparents'],
      correctIndex: 2,
      explanationVi: 'Mùng 2 Tết gia đình đi thăm thầy cô (“On the second day of Tet, we visit our teachers”).',
    }),
    makeMcq({
      id: 't4-8', sourceId: S, sourceNumber: 8, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
      groupId: 'grp-t4-l2', audioRef: 't4-2.mp3',
      prompt: 'What does Vy’s mother advise her NOT to do?',
      options: ['Stay up late', 'Eat too many sweets', 'Ask for lucky money', 'Play computer games'],
      correctIndex: 1,
      explanationVi: 'Mẹ nhắc Vy không nên ăn quá nhiều đồ ngọt (“I shouldn’t eat too many sweets”).',
    }),

    // Phonetics (t4-9..14) — 3 basic, 3 medium
    makeMcq({
      id: 't4-9', sourceId: S, sourceNumber: 9, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u1'], topicIds: ['daily-routines'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['m<u>o</u>ther', 'br<u>o</u>ther', 'M<u>o</u>nday', 'p<u>o</u>stcard'],
      correctIndex: 3,
      explanationVi: 'postcard có “o” đọc là /əʊ/; mother, brother, Monday đều đọc là /ʌ/.',
    }),
    makeMcq({
      id: 't4-10', sourceId: S, sourceNumber: 10, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'medium',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['watch<u>es</u>', 'dish<u>es</u>', 'class<u>es</u>', 'tabl<u>es</u>'],
      correctIndex: 3,
      explanationVi: 'tables đọc đuôi -es là /z/; watches, dishes, classes đều đọc là /ɪz/.',
    }),
    makeMcq({
      id: 't4-11', sourceId: S, sourceNumber: 11, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['c<u>i</u>nema', 'v<u>i</u>llage', 'r<u>i</u>ver', 'qu<u>i</u>et'],
      correctIndex: 3,
      explanationVi: 'quiet có “i” đọc là /aɪ/; cinema, village, river đều đọc là /ɪ/.',
    }),
    makeMcq({
      id: 't4-12', sourceId: S, sourceNumber: 12, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u1', 'u2'], topicIds: ['school', 'house'], difficulty: 'medium',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['s<u>ch</u>ool', '<u>ch</u>air', 'kit<u>ch</u>en', 'tea<u>ch</u>er'],
      correctIndex: 0,
      explanationVi: 'school có “ch” phát âm là /k/; chair, kitchen, teacher phát âm là /tʃ/.',
    }),
    makeMcq({
      id: 't4-13', sourceId: S, sourceNumber: 13, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u1', 'u4', 'u6'], topicIds: ['places'], difficulty: 'basic',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['library', 'hospital', 'pagoda', 'cinema'],
      correctIndex: 2,
      explanationVi: 'paˈgoda nhấn âm 2; ˈlibrary, ˈhospital, ˈcinema nhấn âm 1.',
    }),
    makeMcq({
      id: 't4-14', sourceId: S, sourceNumber: 14, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u3'], topicIds: ['friends'], difficulty: 'medium',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['helpful', 'active', 'careful', 'cartoon'],
      correctIndex: 3,
      explanationVi: 'carˈtoon nhấn âm 2; ˈhelpful, ˈactive, ˈcareful nhấn âm 1.',
    }),

    // Vocabulary & Grammar (t4-15..26, 12 items) — 8 basic, 4 medium
    makeMcq({
      id: 't4-15', sourceId: S, sourceNumber: 15, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['school'], grammarIds: ['g1'], subtopicIds: ['collocations'], difficulty: 'basic',
      prompt: 'Students at my school _____ uniforms on Mondays, Wednesdays and Fridays.',
      options: ['wear', 'wears', 'is wearing', 'wearing'],
      correctIndex: 0,
      explanationVi: 'Lịch mặc đồng phục lặp lại hằng tuần → Hiện tại đơn, chủ ngữ số nhiều “Students” dùng “wear”.',
    }),
    makeMcq({
      id: 't4-16', sourceId: S, sourceNumber: 16, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['school'], grammarIds: ['vocab-dialogue'], difficulty: 'basic',
      prompt: 'You can use a _____ to draw circles in Maths lessons.',
      options: ['calculator', 'compass', 'rubber', 'pencil sharpener'],
      correctIndex: 1,
      explanationVi: 'Trong dụng cụ học tập Unit 1, “compass” (compa) dùng để vẽ hình tròn (lưu ý Unit 5 compass còn nghĩa là la bàn).',
    }),
    makeMcq({
      id: 't4-17', sourceId: S, sourceNumber: 17, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g3'], difficulty: 'basic',
      prompt: 'Where is _____ bedroom? — It’s on the second floor, next to the bathroom.',
      options: ['Nam’s', 'Nams', 'Nam', 'of Nam'],
      correctIndex: 0,
      explanationVi: 'Sở hữu cách với tên riêng số ít: Nam’s bedroom.',
    }),
    makeMcq({
      id: 't4-18', sourceId: S, sourceNumber: 18, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
      prompt: 'There is a big round clock _____ the wall in our classroom.',
      options: ['in', 'on', 'under', 'between'],
      correctIndex: 1,
      explanationVi: 'Treo trên bề mặt tường dùng giới từ “on the wall”.',
    }),
    makeMcq({
      id: 't4-19', sourceId: S, sourceNumber: 19, testNumber: T, skill: 'grammar',
      unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['g1', 'g5'], subtopicIds: ['have-has'], difficulty: 'medium',
      prompt: 'My cousin Phong _____ short black hair, and today he _____ a blue T-shirt.',
      options: ['has / wears', 'is having / is wearing', 'has / is wearing', 'have / wears'],
      correctIndex: 2,
      explanationVi: 'Mô tả đặc điểm ngoại hình cố định dùng Hiện tại đơn (has), trang phục đang mặc hôm nay dùng Hiện tại tiếp diễn (is wearing).',
    }),
    makeMcq({
      id: 't4-20', sourceId: S, sourceNumber: 20, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'Is the weather in Da Lat _____ for a summer holiday than the weather in Vinh?',
      options: ['good', 'gooder', 'better', 'best'],
      correctIndex: 2,
      explanationVi: 'Có “than” → so sánh hơn bất quy tắc của “good” là “better”.',
    }),
    makeMcq({
      id: 't4-21', sourceId: S, sourceNumber: 21, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'basic',
      prompt: 'Ho Chi Minh City is much _____ than my hometown.',
      options: ['big', 'biger', 'bigger', 'biggest'],
      correctIndex: 2,
      explanationVi: 'Tính từ ngắn 1 âm tiết kết thúc bằng 1 nguyên âm + 1 phụ âm (big) → gấp đôi phụ âm trước khi thêm -er: bigger.',
    }),
    makeMcq({
      id: 't4-22', sourceId: S, sourceNumber: 22, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g7'], difficulty: 'medium',
      prompt: 'My grandfather gave me _____ useful advice before my first camping trip.',
      options: ['a', 'an', 'some', 'many'],
      correctIndex: 2,
      explanationVi: '“advice” (lời khuyên) là danh từ không đếm được → không dùng a/an/many, dùng “some”.',
    }),
    makeMcq({
      id: 't4-23', sourceId: S, sourceNumber: 23, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'We _____ arrive at the railway station on time, or we will miss the train.',
      options: ['must', 'mustn’t', 'shouldn’t', 'can’t'],
      correctIndex: 0,
      explanationVi: 'Yêu cầu bắt buộc để không lỡ tàu: must.',
    }),
    makeMcq({
      id: 't4-24', sourceId: S, sourceNumber: 24, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'People think you _____ sweep the floor on the first day of Tet because it may sweep away good luck.',
      options: ['should', 'shouldn’t', 'must', 'need'],
      correctIndex: 1,
      explanationVi: 'Theo phong tục Tết trong Unit 6, không nên quét nhà ngày mùng 1: shouldn’t.',
    }),
    makeMcq({
      id: 't4-25', sourceId: S, sourceNumber: 25, testNumber: T, skill: 'grammar',
      unitIds: ['u5', 'u6'], topicIds: ['tet'], grammarIds: ['g10'], difficulty: 'medium',
      prompt: 'We have _____ sticky rice at home, so we don’t need to buy _____ more at the market.',
      options: ['some / any', 'any / some', 'some / some', 'many / any'],
      correctIndex: 0,
      explanationVi: 'Vế đầu khẳng định dùng “some”; vế sau phủ định (“don’t need”) dùng “any”.',
    }),
    makeMcq({
      id: 't4-26', sourceId: S, sourceNumber: 26, testNumber: T, skill: 'grammar',
      unitIds: ['u3', 'u4'], topicIds: ['friends', 'places'], grammarIds: ['vocab-dialogue'], subtopicIds: ['short-responses'], difficulty: 'basic',
      prompt: '— “Shall we go to the new bookshop this Sunday morning?”<br/>— “_____”',
      options: [
        'Great idea! Let’s meet at 8:30.',
        'Yes, it is next to the bakery.',
        'No, I wasn’t there.',
        'You’re welcome.',
      ],
      correctIndex: 0,
      explanationVi: '“Shall we + V...?” là lời rủ/gợi ý → đáp lại đồng ý tự nhiên: “Great idea! Let’s meet at 8:30.”',
    }),

    // Reading (t4-27..34, 8 items) — 6 basic, 2 medium
    makeMcq({
      id: 't4-27', sourceId: S, sourceNumber: 27, testNumber: T, skill: 'reading',
      unitIds: ['u1'], topicIds: ['daily-routines'], subtopicIds: ['prepositions-of-time'], difficulty: 'basic',
      groupId: 'grp-t4-r1',
      prompt: 'Choose the best word for blank (27).',
      options: ['in', 'on', 'at', 'to'],
      correctIndex: 2,
      explanationVi: 'Trước giờ cụ thể (“6:30 a.m.”) dùng giới từ “at”.',
    }),
    makeMcq({
      id: 't4-28', sourceId: S, sourceNumber: 28, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel', 'signs'], grammarIds: ['g8'], difficulty: 'basic',
      groupId: 'grp-t4-r1',
      prompt: 'Choose the best word for blank (28).',
      options: ['must', 'mustn’t', 'should', 'can'],
      correctIndex: 1,
      explanationVi: 'Đốt lửa trong rừng rất nguy hiểm → quy định cấm: mustn’t.',
    }),
    makeMcq({
      id: 't4-29', sourceId: S, sourceNumber: 29, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t4-r2',
      prompt: 'How can visitors travel from Hai Phong City to Cat Ba Island?',
      options: ['By train', 'By ferry', 'By underground', 'On foot'],
      correctIndex: 1,
      explanationVi: 'Trong bài đọc: “Visitors can take a ferry from Hai Phong City to reach the island.”',
    }),
    makeMcq({
      id: 't4-30', sourceId: S, sourceNumber: 30, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t4-r2',
      prompt: 'What activity can tourists enjoy in Viet Hai Village?',
      options: ['Skiing', 'Cycling', 'Shopping in big malls', 'Watching fireworks'],
      correctIndex: 1,
      explanationVi: 'Trong bài đọc: “kayaking in Lan Ha Bay or cycling through Viet Hai Village.”',
    }),
    makeMcq({
      id: 't4-31', sourceId: S, sourceNumber: 31, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'medium',
      groupId: 'grp-t4-r2',
      prompt: 'The word “<u>famous</u>” in the passage is CLOSEST in meaning to _____.',
      options: ['well-known', 'unknown', 'boring', 'dangerous'],
      correctIndex: 0,
      explanationVi: 'famous = well-known (nổi tiếng).',
    }),
    makeMcq({
      id: 't4-32', sourceId: S, sourceNumber: 32, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'medium',
      groupId: 'grp-t4-r2',
      prompt: 'Which statement is NOT true according to the passage?',
      options: [
        'Cat Ba is the largest island in Ha Long Bay.',
        'Hikers should bring water, insect cream and a compass.',
        'Visitors are encouraged to feed wild monkeys in the forest.',
        'Lan Ha Bay is a great place for kayaking.',
      ],
      correctIndex: 2,
      explanationVi: 'Câu cuối bài dặn “Remember not to drop litter or feed wild monkeys”, nên nói du khách được khuyến khích cho khỉ ăn là SAI.',
    }),
    makeMcq({
      id: 't4-33', sourceId: S, sourceNumber: 33, testNumber: T, skill: 'reading',
      unitIds: ['u1', 'u3'], topicIds: ['school', 'signs'], difficulty: 'basic',
      prompt: 'Read the message: <b>“Hi Lan, Ms Hoa moved our English test from Wednesday to Friday. Let’s revise together after school tomorrow! – Mai”</b><br/>What does Mai want to do?',
      options: [
        'Take the English test on Wednesday',
        'Study together with Lan for the English test',
        'Ask Ms Hoa to cancel the test',
        'Borrow Lan’s English textbook',
      ],
      correctIndex: 1,
      explanationVi: '“Let’s revise together after school tomorrow!” = Mai rủ Lan cùng ôn bài kiểm tra tiếng Anh.',
    }),
    makeMcq({
      id: 't4-34', sourceId: S, sourceNumber: 34, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      prompt: 'Put the sentences in the correct order for a school trip morning.<br/>a. After that, the coach left the school gate at 7:15 a.m.<br/>b. First, all students gathered in the schoolyard at 6:45 a.m.<br/>c. Next, our teacher checked the class list and reminded us of the safety rules.',
      options: ['b–c–a', 'a–b–c', 'c–b–a', 'b–a–c'],
      correctIndex: 0,
      explanationVi: 'Trình tự hợp lý: First tập trung lúc 6:45 (b) → Next cô điểm danh & dặn nội quy (c) → After that xe khởi hành lúc 7:15 (a).',
    }),

    // Writing (t4-35..40, 6 items) — 4 basic, 2 medium
    makeMcq({
      id: 't4-35', sourceId: S, sourceNumber: 35, testNumber: T, skill: 'writing',
      unitIds: ['u2', 'u4'], topicIds: ['places'], grammarIds: ['g4'], difficulty: 'medium',
      prompt: 'Choose the sentence that is closest in meaning to: <b>The bookshop is behind the bakery.</b>',
      options: [
        'The bakery is behind the bookshop.',
        'The bakery is in front of the bookshop.',
        'The bookshop is in front of the bakery.',
        'The bakery is between the bookshop.',
      ],
      correctIndex: 1,
      explanationVi: 'Hiệu sách ở phía sau tiệm bánh ↔ Tiệm bánh ở phía trước hiệu sách (in front of).',
    }),
    makeMcq({
      id: 't4-36', sourceId: S, sourceNumber: 36, testNumber: T, skill: 'writing',
      unitIds: ['u5'], topicIds: ['signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>Walking on the grass is against the park rules.</b>',
      options: [
        'You must walk on the grass in the park.',
        'You mustn’t walk on the grass in the park.',
        'You should walking on the grass in the park.',
        'You don’t have walk on the grass in the park.',
      ],
      correctIndex: 1,
      explanationVi: 'Trái với nội quy công viên (against the rules) → cấm đoán: You mustn’t walk on the grass.',
    }),
    makeMcq({
      id: 't4-37', sourceId: S, sourceNumber: 37, testNumber: T, skill: 'writing',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>This lane is narrower than Main Street.</b>',
      options: [
        'Main Street is wider than this lane.',
        'Main Street is narrower than this lane.',
        'This lane is wider than Main Street.',
        'Main Street is wide than this lane.',
      ],
      correctIndex: 0,
      explanationVi: 'Con ngõ này hẹp hơn đường chính ↔ Đường chính rộng hơn con ngõ này (wider than).',
    }),
    makeMcq({
      id: 't4-38', sourceId: S, sourceNumber: 38, testNumber: T, skill: 'writing',
      unitIds: ['u1'], topicIds: ['school', 'daily-routines'], grammarIds: ['g1', 'g2'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>How often / Hoa / go / school library / ?</b>',
      options: [
        'How often Hoa goes to the school library?',
        'How often does Hoa go to the school library?',
        'How often do Hoa go to the school library?',
        'How often does Hoa goes to the school library?',
      ],
      correctIndex: 1,
      explanationVi: 'Câu hỏi Hiện tại đơn với chủ ngữ ngôi 3 số ít “Hoa”: How often + does + S + V nguyên mẫu (go to the...).',
    }),
    makeMcq({
      id: 't4-39', sourceId: S, sourceNumber: 39, testNumber: T, skill: 'writing',
      unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['g5'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>My classmates / make / paper flowers / classroom / at the moment.</b>',
      options: [
        'My classmates make paper flowers in the classroom at the moment.',
        'My classmates is making paper flowers in the classroom at the moment.',
        'My classmates are making paper flowers in the classroom at the moment.',
        'My classmates making paper flowers at the classroom at the moment.',
      ],
      correctIndex: 2,
      explanationVi: '“at the moment” → Hiện tại tiếp diễn, chủ ngữ số nhiều “My classmates” dùng “are making” + giới từ “in the classroom”.',
    }),
    makeMcq({
      id: 't4-40', sourceId: S, sourceNumber: 40, testNumber: T, skill: 'writing',
      unitIds: ['u2', 'u5'], topicIds: ['house'], grammarIds: ['g7', 'g10'], subtopicIds: ['there-is-are'], difficulty: 'medium',
      prompt: 'Choose the best sentence built from the cues: <b>There / not / many / chair / dining room / so / bring / two / more.</b>',
      options: [
        'There isn’t many chairs in the dining room, so please bring two more.',
        'There aren’t much chairs in the dining room, so please bring two more.',
        'There aren’t many chairs in the dining room, so please bring two more.',
        'There aren’t many chair on the dining room, so please bring two more.',
      ],
      correctIndex: 2,
      explanationVi: '“chair” là danh từ đếm được → số nhiều “chairs” đi với “There aren’t many chairs in the dining room...”.',
    }),
  ];
}

// ============================================================================
// PRACTICE TEST 5 (Nâng cao · +20% độ khó: 22 basic + 18 medium/advanced = 45%)
// ============================================================================
function buildMock05() {
  const S = 'test5';
  const T = 5;
  return [
    // Listening 1 (t5-1..4) — 2 basic, 2 medium/advanced
    makeMcq({
      id: 't5-1', sourceId: S, sourceNumber: 1, testNumber: T, skill: 'listening',
      unitIds: ['u1'], topicIds: ['school'], difficulty: 'basic',
      groupId: 'grp-t5-l1', audioRef: 't5-1.mp3',
      prompt: 'How many classrooms does Sunrise Boarding School have?',
      options: ['25', '30', '35', '45'],
      correctIndex: 2,
      explanationVi: 'Trong bài nghe: “Our school has thirty-five classrooms”.',
    }),
    makeMcq({
      id: 't5-2', sourceId: S, sourceNumber: 2, testNumber: T, skill: 'listening',
      unitIds: ['u1', 'u2'], topicIds: ['school'], grammarIds: ['g4'], difficulty: 'advanced',
      groupId: 'grp-t5-l1', audioRef: 't5-1.mp3',
      prompt: 'Where is the computer lab NOW?',
      options: [
        'On the first floor next to the library',
        'On the second floor opposite the music room',
        'On the third floor next to the music room',
        'On the second floor next to the gym',
      ],
      correctIndex: 2,
      explanationVi: 'Bẫy thời gian: kỳ trước ở tầng 2, nhưng hiện nay đã chuyển lên tầng 3 cạnh phòng âm nhạc (“now it is on the third floor next to the music room”).',
    }),
    makeMcq({
      id: 't5-3', sourceId: S, sourceNumber: 3, testNumber: T, skill: 'listening',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g2'], difficulty: 'medium',
      groupId: 'grp-t5-l1', audioRef: 't5-1.mp3',
      prompt: 'How often does An practise judo with Hoang?',
      options: ['Once a week', 'Twice a week', 'Three times a week', 'Every afternoon'],
      correctIndex: 1,
      explanationVi: 'Suy luận tần suất: An tập vào thứ Hai và thứ Năm (“on Mondays and Thursdays”) → 2 lần/tuần (twice a week).',
    }),
    makeMcq({
      id: 't5-4', sourceId: S, sourceNumber: 4, testNumber: T, skill: 'listening',
      unitIds: ['u3'], topicIds: ['friends'], difficulty: 'basic',
      groupId: 'grp-t5-l1', audioRef: 't5-1.mp3',
      prompt: 'What is Hoang like in Science lessons?',
      options: ['Shy and quiet', 'Hard-working', 'Lazy', 'Unfriendly'],
      correctIndex: 1,
      explanationVi: '“he is always hard-working in Science lessons.”',
    }),

    // Listening 2 (t5-5..8) — 2 basic, 2 medium
    makeMcq({
      id: 't5-5', sourceId: S, sourceNumber: 5, testNumber: T, skill: 'listening',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'medium',
      groupId: 'grp-t5-l2', audioRef: 't5-2.mp3',
      prompt: 'How do you get to the new art gallery?',
      options: [
        'Take the first turning on the left',
        'Walk straight and take the second turning on the left',
        'Walk straight and take the second turning on the right',
        'Turn right at the post office',
      ],
      correctIndex: 1,
      explanationVi: '“walk straight ahead and take the second turning on the left.”',
    }),
    makeMcq({
      id: 't5-6', sourceId: S, sourceNumber: 6, testNumber: T, skill: 'listening',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g4'], difficulty: 'basic',
      groupId: 'grp-t5-l2', audioRef: 't5-2.mp3',
      prompt: 'What building is right opposite the art gallery?',
      options: ['The post office', 'The cinema', 'The railway station', 'The hospital'],
      correctIndex: 0,
      explanationVi: '“You will see it right opposite the post office.”',
    }),
    makeMcq({
      id: 't5-7', sourceId: S, sourceNumber: 7, testNumber: T, skill: 'listening',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      groupId: 'grp-t5-l2', audioRef: 't5-2.mp3',
      prompt: 'Which statement is TRUE about the harbour market?',
      options: [
        'It is closed on Sundays.',
        'It is quieter on Sundays than on Saturdays.',
        'It is much noisier on Sundays than on Saturdays.',
        'It only sells vegetables and fruit.',
      ],
      correctIndex: 2,
      explanationVi: '“it is much noisier on Sundays than on Saturdays.”',
    }),
    makeMcq({
      id: 't5-8', sourceId: S, sourceNumber: 8, testNumber: T, skill: 'listening',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'basic',
      groupId: 'grp-t5-l2', audioRef: 't5-2.mp3',
      prompt: 'Why do most visitors rent bicycles in the town?',
      options: [
        'Because cars are not allowed in the town',
        'Because cycling is faster and easier in narrow streets',
        'Because there are no buses or taxis',
        'Because bicycles are free for tourists',
      ],
      correctIndex: 1,
      explanationVi: '“because cycling is faster and easier than driving in our narrow streets.”',
    }),

    // Phonetics (t5-9..14) — 2 basic, 4 medium/advanced
    makeMcq({
      id: 't5-9', sourceId: S, sourceNumber: 9, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u3'], topicIds: ['travel'], difficulty: 'advanced',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['clim<u>b</u>', '<u>b</u>each', 'clu<u>b</u>', '<u>b</u>oat'],
      correctIndex: 0,
      explanationVi: 'climb có âm “b” câm (/klaɪm/); beach, club, boat đều phát âm /b/ rõ.',
    }),
    makeMcq({
      id: 't5-10', sourceId: S, sourceNumber: 10, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u2', 'u3'], topicIds: ['house'], difficulty: 'advanced',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['<u>p</u>alace', 'cu<u>p</u>board', '<u>p</u>laster', '<u>p</u>agoda'],
      correctIndex: 1,
      explanationVi: 'cupboard có âm “p” câm (/ˈkʌbəd/); palace, plaster, pagoda đều phát âm /p/.',
    }),
    makeMcq({
      id: 't5-11', sourceId: S, sourceNumber: 11, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['roof<u>s</u>', 'map<u>s</u>', 'chopstick<u>s</u>', 'wardrobe<u>s</u>'],
      correctIndex: 3,
      explanationVi: 'wardrobes kết thúc bằng âm /b/ hữu thanh nên -s đọc là /z/; roofs, maps, chopsticks đọc là /s/.',
    }),
    makeMcq({
      id: 't5-12', sourceId: S, sourceNumber: 12, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['<u>s</u>ure', '<u>s</u>weep', '<u>s</u>ticky', '<u>s</u>mile'],
      correctIndex: 0,
      explanationVi: 'sure bắt đầu bằng âm /ʃ/; sweep, sticky, smile bắt đầu bằng âm /s/.',
    }),
    makeMcq({
      id: 't5-13', sourceId: S, sourceNumber: 13, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u4', 'u6'], topicIds: ['places', 'tet'], difficulty: 'basic',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['museum', 'historic', 'exciting', 'holiday'],
      correctIndex: 3,
      explanationVi: 'ˈholiday nhấn âm 1; muˈseum, hisˈtoric, exˈciting đều nhấn âm 2.',
    }),
    makeMcq({
      id: 't5-14', sourceId: S, sourceNumber: 14, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u2', 'u4'], topicIds: ['house', 'places'], difficulty: 'advanced',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['apartment', 'furniture', 'countryside', 'neighbourhood'],
      correctIndex: 0,
      explanationVi: 'aˈpartment nhấn âm 2; ˈfurniture, ˈcountryside, ˈneighbourhood đều nhấn âm 1.',
    }),

    // Vocabulary & Grammar (t5-15..26, 12 items) — 7 basic, 5 medium/advanced
    makeMcq({
      id: 't5-15', sourceId: S, sourceNumber: 15, testNumber: T, skill: 'grammar',
      unitIds: ['u1', 'u3'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g5'], difficulty: 'advanced',
      prompt: 'Nam usually _____ his bike to school, but today he _____ the bus because his bike is broken.',
      options: ['rides / takes', 'rides / is taking', 'is riding / takes', 'ride / is taking'],
      correctIndex: 1,
      explanationVi: 'Thói quen (“usually”) dùng Hiện tại đơn (rides); hành động tạm thời hôm nay (“today”) dùng Hiện tại tiếp diễn (is taking).',
    }),
    makeMcq({
      id: 't5-16', sourceId: S, sourceNumber: 16, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['school'], grammarIds: ['g2'], difficulty: 'basic',
      prompt: 'Our Science teacher _____ brings interesting models to class, so we all love her lessons.',
      options: ['always', 'never', 'rarely', 'hardly'],
      correctIndex: 0,
      explanationVi: 'Ngữ cảnh tích cực (“so we all love her lessons”) → cô luôn mang mô hình thú vị tới lớp (always).',
    }),
    makeMcq({
      id: 't5-17', sourceId: S, sourceNumber: 17, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g3'], difficulty: 'medium',
      prompt: 'My bedroom is next to my _____ room on the second floor.',
      options: ['parent', 'parents’', 'parents', 'parent’'],
      correctIndex: 1,
      explanationVi: 'Phòng của bố mẹ (danh từ số nhiều có sẵn -s: parents) → sở hữu cách chỉ thêm dấu lược: parents’.',
    }),
    makeMcq({
      id: 't5-18', sourceId: S, sourceNumber: 18, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
      prompt: 'Don’t stand _____ the television, Binh! I can’t see the football match.',
      options: ['behind', 'under', 'in front of', 'between'],
      correctIndex: 2,
      explanationVi: 'Đứng chắn phía trước tivi làm người khác không xem được → in front of.',
    }),
    makeMcq({
      id: 't5-19', sourceId: S, sourceNumber: 19, testNumber: T, skill: 'grammar',
      unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['vocab-dialogue'], difficulty: 'basic',
      prompt: 'Lan can draw comics and invent wonderful stories. Everyone says she is very _____.',
      options: ['creative', 'careful', 'shy', 'serious'],
      correctIndex: 0,
      explanationVi: 'Biết vẽ truyện tranh và nghĩ ra nhiều câu chuyện hay → creative (sáng tạo).',
    }),
    makeMcq({
      id: 't5-20', sourceId: S, sourceNumber: 20, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'advanced',
      prompt: 'The railway station is _____ from our hotel than the bus stop, so let’s take a taxi.',
      options: ['far', 'farer', 'farther', 'farthest'],
      correctIndex: 2,
      explanationVi: 'So sánh hơn bất quy tắc của “far” (có “than”) là “farther” (hoặc further), tuyệt đối không dùng farer.',
    }),
    makeMcq({
      id: 't5-21', sourceId: S, sourceNumber: 21, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g7'], difficulty: 'medium',
      prompt: 'Don’t pack too _____ things! We only need a _____ plasters and a warm jacket.',
      options: ['much / little', 'many / few', 'many / little', 'much / few'],
      correctIndex: 1,
      explanationVi: '“things” và “plasters” đều là danh từ đếm được số nhiều → dùng “too many” và “a few”.',
    }),
    makeMcq({
      id: 't5-22', sourceId: S, sourceNumber: 22, testNumber: T, skill: 'grammar',
      unitIds: ['u5', 'u6'], topicIds: ['signs'], grammarIds: ['g8', 'g9'], difficulty: 'medium',
      prompt: 'Look at the red sign! Visitors _____ enter that deep cave without a tour guide.',
      options: ['shouldn’t', 'mustn’t', 'don’t have', 'needn’t'],
      correctIndex: 1,
      explanationVi: 'Có biển báo cấm màu đỏ (red sign) → quy định cấm bắt buộc: mustn’t.',
    }),
    makeMcq({
      id: 't5-23', sourceId: S, sourceNumber: 23, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'You look very tired after cleaning the house. You _____ take a short rest.',
      options: ['should', 'shouldn’t', 'mustn’t', 'cannot'],
      correctIndex: 0,
      explanationVi: 'Đưa ra lời khuyên quan tâm sức khỏe: should take a short rest.',
    }),
    makeMcq({
      id: 't5-24', sourceId: S, sourceNumber: 24, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g10'], difficulty: 'basic',
      prompt: 'Would you like _____ candied ginger and hot tea?',
      options: ['any', 'a', 'an', 'some'],
      correctIndex: 3,
      explanationVi: 'Câu mời lịch sự “Would you like...?” dùng “some”.',
    }),
    makeMcq({
      id: 't5-25', sourceId: S, sourceNumber: 25, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['vocab-dialogue'], subtopicIds: ['collocations'], difficulty: 'basic',
      prompt: 'At midnight on New Year’s Eve, thousands of people gather by the lake to _____ fireworks.',
      options: ['watch', 'look', 'make', 'decorate'],
      correctIndex: 0,
      explanationVi: 'Cụm từ cố định Unit 6: watch fireworks (xem pháo hoa).',
    }),
    makeMcq({
      id: 't5-26', sourceId: S, sourceNumber: 26, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['vocab-dialogue'], subtopicIds: ['short-responses'], difficulty: 'basic',
      prompt: '— “How about cycling around West Lake this Saturday afternoon?”<br/>— “_____”',
      options: [
        'I’d love to, but I have a music lesson then.',
        'West Lake is bigger than Hoan Kiem Lake.',
        'Yes, I ride a bike every day.',
        'Never mind.',
      ],
      correctIndex: 0,
      explanationVi: 'Đáp lại lời rủ “How about + V-ing...?” lịch sự khi bận: “I’d love to, but I have a music lesson then.”',
    }),

    // Reading (t5-27..34, 8 items) — 4 basic, 4 medium/advanced
    makeMcq({
      id: 't5-27', sourceId: S, sourceNumber: 27, testNumber: T, skill: 'reading',
      unitIds: ['u1', 'u5'], topicIds: ['school', 'signs'], grammarIds: ['g8'], difficulty: 'basic',
      groupId: 'grp-t5-r1',
      prompt: 'Choose the best word for blank (27).',
      options: ['must', 'mustn’t', 'shouldn’t', 'can’t'],
      correctIndex: 0,
      explanationVi: 'Nội quy thư viện bắt buộc xuất trình thẻ trước khi mượn sách: must.',
    }),
    makeMcq({
      id: 't5-28', sourceId: S, sourceNumber: 28, testNumber: T, skill: 'reading',
      unitIds: ['u5', 'u6'], topicIds: ['school', 'signs'], grammarIds: ['g10'], difficulty: 'basic',
      groupId: 'grp-t5-r1',
      prompt: 'Choose the best word for blank (28).',
      options: ['some', 'any', 'a', 'an'],
      correctIndex: 1,
      explanationVi: 'Câu mệnh lệnh phủ định (“Do not bring...”) + danh từ số nhiều “sweet drinks” → dùng “any”.',
    }),
    makeMcq({
      id: 't5-29', sourceId: S, sourceNumber: 29, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t5-r2',
      prompt: 'How long does it take to reach the top of Fansipan by cable car?',
      options: ['About two days', 'About two hours', 'About twenty minutes', 'About twelve minutes'],
      correctIndex: 2,
      explanationVi: 'Trong bài đọc: “take a modern cable car to reach the top in about twenty minutes”.',
    }),
    makeMcq({
      id: 't5-30', sourceId: S, sourceNumber: 30, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'advanced',
      groupId: 'grp-t5-r2',
      prompt: 'What does the word “<u>it</u>” in the second sentence refer to?',
      options: ['Sa Pa Town', 'Fansipan Mountain', 'Lao Cai Province', 'The cable car'],
      correctIndex: 1,
      explanationVi: 'Câu trước nói về Fansipan, câu sau: “Located near Sa Pa Town in Lao Cai Province, it attracts...” → “it” chỉ đỉnh Fansipan.',
    }),
    makeMcq({
      id: 't5-31', sourceId: S, sourceNumber: 31, testNumber: T, skill: 'reading',
      unitIds: ['u4', 'u5'], topicIds: ['travel'], grammarIds: ['g6', 'g9'], difficulty: 'basic',
      groupId: 'grp-t5-r2',
      prompt: 'Why should visitors wear warm coats, scarves and gloves at the peak?',
      options: [
        'Because it always rains heavily in Sa Pa Town',
        'Because the weather at the peak is much colder and windier',
        'Because the cable car does not have windows',
        'Because visitors have to sleep on the mountain',
      ],
      correctIndex: 1,
      explanationVi: '“Because the weather at the peak is much colder and windier than in Sa Pa Town”.',
    }),
    makeMcq({
      id: 't5-32', sourceId: S, sourceNumber: 32, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'advanced',
      groupId: 'grp-t5-r2',
      prompt: 'Which statement is NOT true according to the passage?',
      options: [
        'Fansipan is known as the “Roof of Indochina”.',
        'Climbing Fansipan on foot used to take much longer than going by cable car.',
        'Visitors can climb over the safety rails to take photos of the clouds.',
        'Fansipan is in Lao Cai Province.',
      ],
      correctIndex: 2,
      explanationVi: 'Câu cuối nêu rõ “you must stay behind the safety rails” (phải đứng sau lan can an toàn), nên leo qua lan can là SAI.',
    }),
    makeMcq({
      id: 't5-33', sourceId: S, sourceNumber: 33, testNumber: T, skill: 'reading',
      unitIds: ['u4', 'u5'], topicIds: ['signs'], difficulty: 'basic',
      prompt: 'Read the notice: <b>CITY MUSEUM — Open Tue–Sun, 8:00 a.m. – 5:00 p.m. (Closed Mondays). Free entry for students with school ID cards.</b><br/>Which statement is correct?',
      options: [
        'You can visit the museum on Monday morning.',
        'Students with school ID cards don’t have to pay for tickets.',
        'The museum closes at 4:00 p.m. on Sundays.',
        'Only teachers can enter the museum for free.',
      ],
      correctIndex: 1,
      explanationVi: '“Free entry for students with school ID cards” = học sinh có thẻ học sinh được miễn phí vé vào cửa.',
    }),
    makeMcq({
      id: 't5-34', sourceId: S, sourceNumber: 34, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'medium',
      prompt: 'Put the dialogue in the correct order.<br/>a. Go straight along Tran Phu Street, then take the first turning on the right.<br/>b. Excuse me, is there a pharmacy near here?<br/>c. Thank you very much!<br/>d. Yes, there is one opposite the central market.',
      options: ['b–d–a–c', 'b–a–c–d', 'd–b–a–c', 'a–d–b–c'],
      correctIndex: 0,
      explanationVi: 'Hội thoại hợp lý: Hỏi có hiệu thuốc gần đây không (b) → Trả lời có, đối diện chợ (d) → Chỉ đường cụ thể (a) → Cảm ơn (c).',
    }),

    // Writing (t5-35..40, 6 items) — 3 basic, 3 medium/advanced
    makeMcq({
      id: 't5-35', sourceId: S, sourceNumber: 35, testNumber: T, skill: 'writing',
      unitIds: ['u2', 'u4'], topicIds: ['places'], grammarIds: ['g4'], difficulty: 'advanced',
      prompt: 'Choose the sentence that is closest in meaning to: <b>The post office is to the left of the bank, and the cinema is to the right of the bank.</b>',
      options: [
        'The post office is between the bank and the cinema.',
        'The bank is between the post office and the cinema.',
        'The cinema is in front of the post office and the bank.',
        'The bank is opposite the post office and the cinema.',
      ],
      correctIndex: 1,
      explanationVi: 'Bưu điện bên trái ngân hàng, rạp chiếu phim bên phải ngân hàng → Ngân hàng nằm ở giữa bưu điện và rạp chiếu phim.',
    }),
    makeMcq({
      id: 't5-36', sourceId: S, sourceNumber: 36, testNumber: T, skill: 'writing',
      unitIds: ['u1', 'u2'], topicIds: ['school'], grammarIds: ['g1'], subtopicIds: ['there-is-are', 'have-has'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>Does your new school have a computer room?</b>',
      options: [
        'Are there a computer room in your new school?',
        'Is there a computer room in your new school?',
        'Has there a computer room in your new school?',
        'Does there is a computer room in your new school?',
      ],
      correctIndex: 1,
      explanationVi: 'Does + S + have + a + N số ít? ↔ Is there + a + N số ít + in + S?',
    }),
    makeMcq({
      id: 't5-37', sourceId: S, sourceNumber: 37, testNumber: T, skill: 'writing',
      unitIds: ['u2', 'u3'], topicIds: ['friends'], grammarIds: ['g3', 'g6'], difficulty: 'medium',
      prompt: 'Choose the sentence that is closest in meaning to: <b>My hair is shorter than my sister’s hair.</b>',
      options: [
        'My sister’s hair is shorter than my hair.',
        'My sister’s hair is longer than mine.',
        'My sister has shorter hair than me.',
        'My hair is as long as my sister’s hair.',
      ],
      correctIndex: 1,
      explanationVi: 'Tóc tôi ngắn hơn tóc chị tôi ↔ Tóc chị tôi dài hơn tóc của tôi (longer than mine).',
    }),
    makeMcq({
      id: 't5-38', sourceId: S, sourceNumber: 38, testNumber: T, skill: 'writing',
      unitIds: ['u1', 'u5'], topicIds: ['school'], grammarIds: ['g7'], subtopicIds: ['there-is-are'], difficulty: 'advanced',
      prompt: 'Choose the best sentence built from the cues: <b>How many / compass / be / there / your / pencil case / ?</b>',
      options: [
        'How many compass is there in your pencil case?',
        'How many compasses are there in your pencil case?',
        'How many compasses there are in your pencil case?',
        'How much compasses are there on your pencil case?',
      ],
      correctIndex: 1,
      explanationVi: 'Sau “How many” dùng danh từ đếm được số nhiều (compass → compasses) + đảo ngữ câu hỏi “are there in...”.',
    }),
    makeMcq({
      id: 't5-39', sourceId: S, sourceNumber: 39, testNumber: T, skill: 'writing',
      unitIds: ['u3'], topicIds: ['daily-routines'], grammarIds: ['g5'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>Look / ! / The boys / skip / rope / schoolyard / now.</b>',
      options: [
        'Look! The boys skip rope in the schoolyard now.',
        'Look! The boys is skipping rope in the schoolyard now.',
        'Look! The boys are skipping rope in the schoolyard now.',
        'Look! The boys are skiping rope in the schoolyard now.',
      ],
      correctIndex: 2,
      explanationVi: '“Look!” + “now” → Hiện tại tiếp diễn; “skip” gấp đôi phụ âm p trước khi thêm -ing: are skipping.',
    }),
    makeMcq({
      id: 't5-40', sourceId: S, sourceNumber: 40, testNumber: T, skill: 'writing',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g8', 'g10'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>Tourists / mustn’t / throw / any / rubbish / cave.</b>',
      options: [
        'Tourists mustn’t throwing any rubbish in the cave.',
        'Tourists mustn’t to throw any rubbish in the cave.',
        'Tourists mustn’t throw any rubbish into the cave.',
        'Tourists mustn’t throws any rubbish into cave.',
      ],
      correctIndex: 2,
      explanationVi: 'Sau mustn’t + V nguyên mẫu (throw) + any rubbish + giới từ chỉ hướng/nơi chốn hợp chuẩn “into the cave”.',
    }),
  ];
}

// ============================================================================
// PRACTICE TEST 6 (Nâng cao · +20% độ khó: 22 basic + 18 medium/advanced = 45%)
// ============================================================================
function buildMock06() {
  const S = 'test6';
  const T = 6;
  return [
    // Listening 1 (t6-1..4) — 2 basic, 2 medium/advanced
    makeMcq({
      id: 't6-1', sourceId: S, sourceNumber: 1, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel', 'daily-routines'], difficulty: 'advanced',
      groupId: 'grp-t6-l1', audioRef: 't6-1.mp3',
      prompt: 'What time must Class 6A be at the school gate tomorrow?',
      options: ['At 6:30 a.m.', 'At 6:45 a.m.', 'At 7:00 a.m.', 'At 7:15 a.m.'],
      correctIndex: 1,
      explanationVi: 'Bẫy giờ khởi hành vs giờ tập trung: xe chạy lúc 7:00, nhưng học sinh phải có mặt sớm hơn 15 phút lúc 6:45 (“at six forty-five”).',
    }),
    makeMcq({
      id: 't6-2', sourceId: S, sourceNumber: 2, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'medium',
      groupId: 'grp-t6-l1', audioRef: 't6-1.mp3',
      prompt: 'Which item is NOT mentioned in the teacher’s packing list?',
      options: ['A waterproof coat', 'A small torch', 'Some plasters', 'A sleeping bag'],
      correctIndex: 3,
      explanationVi: 'Thầy dặn mang áo mưa (waterproof coat), đèn pin nhỏ (torch) và băng cá nhân (plasters); KHÔNG nhắc tới túi ngủ (sleeping bag).',
    }),
    makeMcq({
      id: 't6-3', sourceId: S, sourceNumber: 3, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t6-l1', audioRef: 't6-1.mp3',
      prompt: 'How are the students exploring the cave and waterfall in the afternoon?',
      options: ['By boat', 'By bike', 'By coach', 'By cable car'],
      correctIndex: 0,
      explanationVi: '“we are taking a boat trip to explore a cave and a waterfall.”',
    }),
    makeMcq({
      id: 't6-4', sourceId: S, sourceNumber: 4, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel', 'signs'], grammarIds: ['g8'], difficulty: 'basic',
      groupId: 'grp-t6-l1', audioRef: 't6-1.mp3',
      prompt: 'What rule must the students follow at all times?',
      options: [
        'Turn off their phones',
        'Stay with their group leader',
        'Wear school uniforms on the boat',
        'Walk behind the driver',
      ],
      correctIndex: 1,
      explanationVi: '“you must stay with your group leader at all times.”',
    }),

    // Listening 2 (t6-5..8) — 2 basic, 2 medium
    makeMcq({
      id: 't6-5', sourceId: S, sourceNumber: 5, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet', 'travel'], difficulty: 'basic',
      groupId: 'grp-t6-l2', audioRef: 't6-2.mp3',
      prompt: 'How does Linh’s family travel to Hue for Tet?',
      options: ['By plane', 'By coach', 'By train', 'By car'],
      correctIndex: 2,
      explanationVi: 'Gia đình Linh đi Huế bằng tàu hỏa (“travel to Hue by train on Friday evening”).',
    }),
    makeMcq({
      id: 't6-6', sourceId: S, sourceNumber: 6, testNumber: T, skill: 'listening',
      unitIds: ['u2', 'u4'], topicIds: ['house', 'places'], grammarIds: ['g6'], difficulty: 'medium',
      groupId: 'grp-t6-l2', audioRef: 't6-2.mp3',
      prompt: 'How is her grandparents’ house compared with Linh’s city apartment?',
      options: [
        'It is newer and noisier.',
        'It is older, and its garden is cleaner and quieter.',
        'It is taller and closer to a shopping mall.',
        'It has no garden near the river.',
      ],
      correctIndex: 1,
      explanationVi: '“Their house near the Perfume River is older than our city apartment, but the garden is much cleaner and quieter.”',
    }),
    makeMcq({
      id: 't6-7', sourceId: S, sourceNumber: 7, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      groupId: 'grp-t6-l2', audioRef: 't6-2.mp3',
      prompt: 'What does Linh love doing on New Year’s Eve?',
      options: [
        'Watching fireworks at the square',
        'Helping her grandmother boil sticky rice cakes',
        'Cleaning the living room windows',
        'Going to the flower market',
      ],
      correctIndex: 1,
      explanationVi: '“On New Year’s Eve, I love sitting in the kitchen to help my grandmother boil sticky rice cakes.”',
    }),
    makeMcq({
      id: 't6-8', sourceId: S, sourceNumber: 8, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'medium',
      groupId: 'grp-t6-l2', audioRef: 't6-2.mp3',
      prompt: 'What do Linh and her parents do BEFORE receiving lucky money?',
      options: [
        'Visit a famous pagoda',
        'Have a big lunch with relatives',
        'Wish their grandparents good health',
        'Take family photos in the garden',
      ],
      correctIndex: 2,
      explanationVi: '“we wish our grandparents good health before receiving lucky money.”',
    }),

    // Phonetics (t6-9..14) — 2 basic, 4 medium/advanced
    makeMcq({
      id: 't6-9', sourceId: S, sourceNumber: 9, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'advanced',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['fores<u>t</u>', 'lis<u>t</u>en', 'ten<u>t</u>', 'bo<u>t</u>tle'],
      correctIndex: 1,
      explanationVi: 'listen có âm “t” câm (/ˈlɪsn/); forest, tent, bottle đều phát âm /t/.',
    }),
    makeMcq({
      id: 't6-10', sourceId: S, sourceNumber: 10, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u5', 'u6'], topicIds: ['travel'], difficulty: 'advanced',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['i<u>s</u>land', '<u>s</u>leeping', '<u>s</u>unscreen', '<u>s</u>pecial'],
      correctIndex: 0,
      explanationVi: 'island có âm “s” câm (/ˈaɪlənd/); sleeping, sunscreen, special đều phát âm /s/.',
    }),
    makeMcq({
      id: 't6-11', sourceId: S, sourceNumber: 11, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u1', 'u5'], topicIds: ['school', 'travel'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['w<u>o</u>nder', 'm<u>o</u>ney', 'c<u>o</u>mpass', 'f<u>o</u>rest'],
      correctIndex: 3,
      explanationVi: 'forest có “o” đọc là /ɒ/ (hoặc /ɔː/); wonder, money, compass đều đọc là /ʌ/.',
    }),
    makeMcq({
      id: 't6-12', sourceId: S, sourceNumber: 12, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u2', 'u4'], topicIds: ['places'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['bridg<u>es</u>', 'hous<u>es</u>', 'box<u>es</u>', 'citi<u>es</u>'],
      correctIndex: 3,
      explanationVi: 'cities kết thúc bằng nguyên âm nên -es đọc là /z/; bridges, houses, boxes đều đọc là /ɪz/.',
    }),
    makeMcq({
      id: 't6-13', sourceId: S, sourceNumber: 13, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u4', 'u5'], topicIds: ['places', 'travel'], difficulty: 'advanced',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['cathedral', 'memorial', 'waterfall', 'convenient'],
      correctIndex: 2,
      explanationVi: 'ˈwaterfall nhấn âm 1; caˈthedral, meˈmorial, conˈvenient đều nhấn âm 2.',
    }),
    makeMcq({
      id: 't6-14', sourceId: S, sourceNumber: 14, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u3', 'u6'], topicIds: ['friends', 'tet'], difficulty: 'basic',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['friendly', 'special', 'peaceful', 'prepare'],
      correctIndex: 3,
      explanationVi: 'preˈpare (động từ 2 âm tiết) nhấn âm 2; ˈfriendly, ˈspecial, ˈpeaceful nhấn âm 1.',
    }),

    // Vocabulary & Grammar (t6-15..26, 12 items) — 7 basic, 5 medium/advanced
    makeMcq({
      id: 't6-15', sourceId: S, sourceNumber: 15, testNumber: T, skill: 'grammar',
      unitIds: ['u1', 'u3'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g5'], subtopicIds: ['have-has'], difficulty: 'advanced',
      prompt: 'Be quiet! The sixth-grade students _____ an English listening test in Room 201.',
      options: ['have', 'has', 'are having', 'is having'],
      correctIndex: 2,
      explanationVi: '“have a test” là hành động đang diễn ra (có dấu hiệu “Be quiet!”) → chia Hiện tại tiếp diễn: are having.',
    }),
    makeMcq({
      id: 't6-16', sourceId: S, sourceNumber: 16, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['school'], grammarIds: ['g1', 'g2'], difficulty: 'basic',
      prompt: '_____ your brother often help you with your Maths homework in the evening?',
      options: ['Do', 'Does', 'Is', 'Are'],
      correctIndex: 1,
      explanationVi: 'Chủ ngữ số ít “your brother” + động từ thường nguyên mẫu “help” ở Hiện tại đơn → mượn trợ động từ “Does”.',
    }),
    makeMcq({
      id: 't6-17', sourceId: S, sourceNumber: 17, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house', 'friends'], grammarIds: ['g3'], difficulty: 'medium',
      prompt: 'This isn’t my dictionary. _____ cover is blue, while _____ is green.',
      options: ['My / Lan', 'Mine / Lan’s', 'It’s / Lans’', 'Its / Lan’s'],
      correctIndex: 3,
      explanationVi: 'Tính từ sở hữu cho vật “Its cover” (bìa của nó — không có dấu nháy) đối chiếu với sở hữu cách “Lan’s” (quyển của Lan).',
    }),
    makeMcq({
      id: 't6-18', sourceId: S, sourceNumber: 18, testNumber: T, skill: 'grammar',
      unitIds: ['u2', 'u4'], topicIds: ['places'], grammarIds: ['g4'], difficulty: 'basic',
      prompt: 'There is a modern supermarket right _____ to our apartment building.',
      options: ['near', 'next', 'front', 'opposite'],
      correctIndex: 1,
      explanationVi: 'Có giới từ “to” phía sau → dùng “next to” (kế bên). (near và opposite không đi với to; in front đi với of).',
    }),
    makeMcq({
      id: 't6-19', sourceId: S, sourceNumber: 19, testNumber: T, skill: 'grammar',
      unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['vocab-dialogue'], difficulty: 'basic',
      prompt: 'You can always trust Minh to finish the group poster on time. He is very _____.',
      options: ['reliable', 'shy', 'noisy', 'unfriendly'],
      correctIndex: 0,
      explanationVi: 'Luôn hoàn thành đúng hạn và đáng tin cậy → reliable (từ vựng tính cách Unit 3).',
    }),
    makeMcq({
      id: 't6-20', sourceId: S, sourceNumber: 20, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'Summer days in central Viet Nam are usually _____ and sunnier than in the northern mountains.',
      options: ['hot', 'hoter', 'hotter', 'hottest'],
      correctIndex: 2,
      explanationVi: 'Có “and sunnier than” → song song so sánh hơn; “hot” gấp đôi phụ âm t: hotter.',
    }),
    makeMcq({
      id: 't6-21', sourceId: S, sourceNumber: 21, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g7'], difficulty: 'advanced',
      prompt: 'There is too _____ furniture in this small room, so we don’t have enough space to play.',
      options: ['many', 'much', 'few', 'a few'],
      correctIndex: 1,
      explanationVi: '“furniture” (đồ đạc nội thất) là danh từ không đếm được → đi với “too much”.',
    }),
    makeMcq({
      id: 't6-22', sourceId: S, sourceNumber: 22, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'All passengers _____ wear life jackets when they are on the boat in Ha Long Bay.',
      options: ['must', 'mustn’t', 'shouldn’t', 'can’t'],
      correctIndex: 0,
      explanationVi: 'Quy định an toàn bắt buộc trên thuyền: must wear life jackets.',
    }),
    makeMcq({
      id: 't6-23', sourceId: S, sourceNumber: 23, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'Before Tet, we _____ clean and decorate our house to welcome guests.',
      options: ['should', 'shouldn’t', 'mustn’t', 'aren’t'],
      correctIndex: 0,
      explanationVi: 'Việc nên làm trước Tết: should clean and decorate our house.',
    }),
    makeMcq({
      id: 't6-24', sourceId: S, sourceNumber: 24, testNumber: T, skill: 'grammar',
      unitIds: ['u5', 'u6'], topicIds: ['tet'], grammarIds: ['g10'], difficulty: 'medium',
      prompt: 'Is there _____ apricot blossom tree in your courtyard, or do you only have _____ kumquat trees?',
      options: ['any / some', 'an / some', 'some / any', 'a / any'],
      correctIndex: 1,
      explanationVi: 'Danh từ đếm được số ít bắt đầu bằng nguyên âm “apricot blossom tree” bắt buộc dùng mạo từ “an”; vế hai dùng “some” với danh từ số nhiều.',
    }),
    makeMcq({
      id: 't6-25', sourceId: S, sourceNumber: 25, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['vocab-dialogue'], subtopicIds: ['collocations'], difficulty: 'basic',
      prompt: 'Children love getting lucky money in red _____ from their elders at Tet.',
      options: ['envelopes', 'backpacks', 'wardrobes', 'postcards'],
      correctIndex: 0,
      explanationVi: 'Tiền lì xì đựng trong phong bao đỏ: red envelopes.',
    }),
    makeMcq({
      id: 't6-26', sourceId: S, sourceNumber: 26, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['vocab-dialogue'], subtopicIds: ['short-responses'], difficulty: 'basic',
      prompt: '— “Wishing you good health and high marks in the new year!”<br/>— “_____”',
      options: [
        'Thank you! Happy New Year to you, too!',
        'No, I don’t like New Year.',
        'Yes, you must study harder.',
        'It’s opposite the pagoda.',
      ],
      correctIndex: 0,
      explanationVi: 'Đáp lại lời chúc Tết lịch sự và ấm áp: “Thank you! Happy New Year to you, too!”.',
    }),

    // Reading (t6-27..34, 8 items) — 4 basic, 4 medium/advanced
    makeMcq({
      id: 't6-27', sourceId: S, sourceNumber: 27, testNumber: T, skill: 'reading',
      unitIds: ['u6'], topicIds: ['tet', 'signs'], subtopicIds: ['prepositions-of-time'], difficulty: 'basic',
      groupId: 'grp-t6-r1',
      prompt: 'Choose the best word for blank (27).',
      options: ['in', 'on', 'at', 'for'],
      correctIndex: 1,
      explanationVi: 'Trước ngày cụ thể (“24th January”) dùng giới từ “on”.',
    }),
    makeMcq({
      id: 't6-28', sourceId: S, sourceNumber: 28, testNumber: T, skill: 'reading',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g10'], difficulty: 'basic',
      groupId: 'grp-t6-r1',
      prompt: 'Choose the best word for blank (28).',
      options: ['a', 'an', 'some', 'much'],
      correctIndex: 2,
      explanationVi: 'Câu hỏi mang tính mời/đề nghị lịch sự (“Would you like to donate...?”) + danh từ số nhiều/không đếm được → dùng “some”.',
    }),
    makeMcq({
      id: 't6-29', sourceId: S, sourceNumber: 29, testNumber: T, skill: 'reading',
      unitIds: ['u2', 'u4'], topicIds: ['house', 'places'], difficulty: 'basic',
      groupId: 'grp-t6-r2',
      prompt: 'What is the passage mainly about?',
      options: [
        'How to build a wooden stilt house in Mai Chau',
        'A comparison between two cousins’ homes and lifestyles',
        'Shopping malls on the twelfth floor in Ha Noi',
        'Traditional Tet food in northern Viet Nam',
      ],
      correctIndex: 1,
      explanationVi: 'Bài đọc so sánh nơi ở và cuộc sống khác nhau của hai anh em họ Minh (Hà Nội) và Hà (Mai Châu).',
    }),
    makeMcq({
      id: 't6-30', sourceId: S, sourceNumber: 30, testNumber: T, skill: 'reading',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'basic',
      groupId: 'grp-t6-r2',
      prompt: 'What can Minh see from his balcony?',
      options: [
        'Green rice fields and small streams',
        'Busy streets, shopping malls and tall buildings',
        'Limestone caves and waterfalls',
        'Wooden stilt houses in a valley',
      ],
      correctIndex: 1,
      explanationVi: '“From his balcony, he can see busy streets, shopping malls and tall buildings.”',
    }),
    makeMcq({
      id: 't6-31', sourceId: S, sourceNumber: 31, testNumber: T, skill: 'reading',
      unitIds: ['u6'], topicIds: ['tet', 'friends'], difficulty: 'advanced',
      groupId: 'grp-t6-r2',
      prompt: 'What does the word “<u>they</u>” in the last sentence refer to?',
      options: [
        'Busy streets and tall buildings',
        'Green rice fields and streams',
        'Minh’s family and Ha’s family together',
        'Traditional dances in Mai Chau',
      ],
      correctIndex: 2,
      explanationVi: '“Minh’s family drives to Mai Chau so they can enjoy... and relax together” → “they” chỉ gia đình Minh cùng gia đình Hà sum họp.',
    }),
    makeMcq({
      id: 't6-32', sourceId: S, sourceNumber: 32, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'advanced',
      groupId: 'grp-t6-r2',
      prompt: 'Which statement is NOT true according to the passage?',
      options: [
        'Minh’s apartment is on the twelfth floor.',
        'There is a big supermarket right next to Ha’s stilt house.',
        'The air in Ha’s village is fresher than in the city.',
        'Minh’s family travels to Mai Chau by car at Tet.',
      ],
      correctIndex: 1,
      explanationVi: 'Trong bài nêu rõ “Although Ha’s village does not have a cinema or a supermarket”, nên câu B sai.',
    }),
    makeMcq({
      id: 't6-33', sourceId: S, sourceNumber: 33, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'What does this museum sign mean? <b>NO FLASH PHOTOGRAPHY INSIDE THE EXHIBITION HALL.</b>',
      options: [
        'You mustn’t use camera flash when taking photos inside.',
        'You must buy a camera at the exhibition hall.',
        'You cannot enter the hall without a camera.',
        'You should take as many flash photos as possible.',
      ],
      correctIndex: 0,
      explanationVi: 'Không được bật đèn flash khi chụp ảnh bên trong phòng trưng bày.',
    }),
    makeMcq({
      id: 't6-34', sourceId: S, sourceNumber: 34, testNumber: T, skill: 'reading',
      unitIds: ['u3', 'u5'], topicIds: ['travel'], difficulty: 'medium',
      prompt: 'Put the dialogue in the correct order.<br/>a. We’re going to Phong Nha Cave in Quang Binh!<br/>b. Remember to pack a torch and comfortable walking shoes.<br/>c. Where is your family going for the holiday, Nam?<br/>d. Thanks for the tip! I’ll put them in my backpack tonight.',
      options: ['c–a–b–d', 'a–c–b–d', 'c–b–a–d', 'b–d–c–a'],
      correctIndex: 0,
      explanationVi: 'Hội thoại tự nhiên: Hỏi gia đình đi nghỉ ở đâu (c) → Trả lời đi động Phong Nha (a) → Khuyên mang đèn pin & giày đi bộ (b) → Cảm ơn lời khuyên (d).',
    }),

    // Writing (t6-35..40, 6 items) — 3 basic, 3 medium/advanced
    makeMcq({
      id: 't6-35', sourceId: S, sourceNumber: 35, testNumber: T, skill: 'writing',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>It is necessary for all visitors to follow the tour guide in the cave.</b>',
      options: [
        'All visitors mustn’t follow the tour guide in the cave.',
        'All visitors must follow the tour guide in the cave.',
        'All visitors shouldn’t follow the tour guide in the cave.',
        'All visitors must to follow the tour guide in the cave.',
      ],
      correctIndex: 1,
      explanationVi: 'It is necessary for S to V (cần thiết/bắt buộc) ↔ S + must + V nguyên mẫu.',
    }),
    makeMcq({
      id: 't6-36', sourceId: S, sourceNumber: 36, testNumber: T, skill: 'writing',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g1'], subtopicIds: ['there-is-are', 'have-has'], difficulty: 'medium',
      prompt: 'Choose the sentence that is closest in meaning to: <b>There isn’t a cinema in Ha’s village.</b>',
      options: [
        'Ha’s village doesn’t have a cinema.',
        'Ha’s village don’t have a cinema.',
        'Ha’s village doesn’t has a cinema.',
        'Ha’s village isn’t have a cinema.',
      ],
      correctIndex: 0,
      explanationVi: 'There isn’t a + N + in S ↔ S (ngôi 3 số ít: Ha’s village) + doesn’t have + a + N.',
    }),
    makeMcq({
      id: 't6-37', sourceId: S, sourceNumber: 37, testNumber: T, skill: 'writing',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>Hoi An Town is quieter than Da Nang City.</b>',
      options: [
        'Da Nang City is quieter than Hoi An Town.',
        'Da Nang City is noisier than Hoi An Town.',
        'Hoi An Town is noisier than Da Nang City.',
        'Da Nang City is as quiet as Hoi An Town.',
      ],
      correctIndex: 1,
      explanationVi: 'Hội An yên tĩnh hơn Đà Nẵng ↔ Đà Nẵng ồn/nhộn nhịp hơn Hội An (noisier than).',
    }),
    makeMcq({
      id: 't6-38', sourceId: S, sourceNumber: 38, testNumber: T, skill: 'writing',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9', 'g10'], subtopicIds: ['prepositions-of-time'], difficulty: 'advanced',
      prompt: 'Choose the best sentence built from the cues: <b>Children / shouldn’t / break / anything / first day / Tet.</b>',
      options: [
        'Children shouldn’t break anything in the first day of Tet.',
        'Children shouldn’t breaking anything on the first day of Tet.',
        'Children shouldn’t break anything on the first day of Tet.',
        'Children shouldn’t to break anything at the first day of Tet.',
      ],
      correctIndex: 2,
      explanationVi: 'shouldn’t + V nguyên mẫu (break) + anything + giới từ “on” trước ngày cụ thể (“on the first day of Tet”).',
    }),
    makeMcq({
      id: 't6-39', sourceId: S, sourceNumber: 39, testNumber: T, skill: 'writing',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], subtopicIds: ['there-is-are'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>There / be / tall / wardrobe / next / my / study desk.</b>',
      options: [
        'There are a tall wardrobe next to my study desk.',
        'There is a tall wardrobe next my study desk.',
        'There is a tall wardrobe next to my study desk.',
        'There is tall wardrobe next of my study desk.',
      ],
      correctIndex: 2,
      explanationVi: 'Danh từ đếm được số ít “wardrobe” cần mạo từ “a”, động từ “is”, và giới từ “next to”.',
    }),
    makeMcq({
      id: 't6-40', sourceId: S, sourceNumber: 40, testNumber: T, skill: 'writing',
      unitIds: ['u3', 'u4'], topicIds: ['friends'], grammarIds: ['g1', 'g6'], subtopicIds: ['have-has'], difficulty: 'advanced',
      prompt: 'Choose the best sentence built from the cues: <b>My / best friend / tall / than / me / and / she / have / curly / hair.</b>',
      options: [
        'My best friend is taller than me, and she has curly hair.',
        'My best friend taller than me, and she has curly hair.',
        'My best friend is taller than me, and she have curly hair.',
        'My best friend is more tall than me, and she is having curly hair.',
      ],
      correctIndex: 0,
      explanationVi: 'Câu ghép cần to be trước tính từ so sánh hơn (“is taller than me”) và Hiện tại đơn ngôi 3 số ít chỉ ngoại hình (“she has curly hair”).',
    }),
  ];
}

// ============================================================================
// PRACTICE TEST 7 (Khá · +10% độ khó: 26 basic + 14 medium = 35% applied)
// ============================================================================
function buildMock07() {
  const S = 'test7';
  const T = 7;
  return [
    // Listening 1 (t7-1..4) — 3 basic, 1 medium
    makeMcq({
      id: 't7-1', sourceId: S, sourceNumber: 1, testNumber: T, skill: 'listening',
      unitIds: ['u1'], topicIds: ['school'], difficulty: 'basic',
      groupId: 'grp-t7-l1', audioRef: 't7-1.mp3',
      prompt: 'Which musical instrument does Nam play very well?',
      options: ['The piano', 'The violin', 'The guitar', 'The drums'],
      correctIndex: 2,
      explanationVi: 'Trong bài nghe: “My classmate Nam plays the guitar very well.”',
    }),
    makeMcq({
      id: 't7-2', sourceId: S, sourceNumber: 2, testNumber: T, skill: 'listening',
      unitIds: ['u3'], topicIds: ['friends'], difficulty: 'basic',
      groupId: 'grp-t7-l1', audioRef: 't7-1.mp3',
      prompt: 'What is Nam like?',
      options: ['Shy and quiet', 'Friendly and patient', 'Funny and talkative', 'Clever and strict'],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “he is very friendly and patient.”',
    }),
    makeMcq({
      id: 't7-3', sourceId: S, sourceNumber: 3, testNumber: T, skill: 'listening',
      unitIds: ['u1'], topicIds: ['school', 'daily-routines'], difficulty: 'medium',
      groupId: 'grp-t7-l1', audioRef: 't7-1.mp3',
      prompt: 'When is the music club meeting THIS week?',
      options: ['Tuesday at 4:30 p.m.', 'Wednesday at 4:15 p.m.', 'Wednesday at 4:30 p.m.', 'Tuesday at 3:30 p.m.'],
      correctIndex: 2,
      explanationVi: 'Bẫy đổi lịch + đổi giờ chữ sang số: thường họp thứ Ba nhưng tuần này họp thứ Tư lúc “half past four” (4:30 p.m.).',
    }),
    makeMcq({
      id: 't7-4', sourceId: S, sourceNumber: 4, testNumber: T, skill: 'listening',
      unitIds: ['u1'], topicIds: ['school'], difficulty: 'basic',
      groupId: 'grp-t7-l1', audioRef: 't7-1.mp3',
      prompt: 'What should members bring to the practice room?',
      options: ['A box of crayons', 'A music notebook', 'A calculator', 'A school dictionary'],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “Remember to bring a music notebook to the practice room.”',
    }),

    // Listening 2 (t7-5..8) — 2 basic, 2 medium
    makeMcq({
      id: 't7-5', sourceId: S, sourceNumber: 5, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t7-l2', audioRef: 't7-2.mp3',
      prompt: 'How is Huy’s family going to Hoi An Old Town?',
      options: ['By train', 'By car', 'By bus', 'By motorbike'],
      correctIndex: 2,
      explanationVi: 'Gia đình Huy đi phố cổ Hội An bằng xe buýt (“by bus”).',
    }),
    makeMcq({
      id: 't7-6', sourceId: S, sourceNumber: 6, testNumber: T, skill: 'listening',
      unitIds: ['u4'], topicIds: ['places', 'travel'], grammarIds: ['g6'], difficulty: 'medium',
      groupId: 'grp-t7-l2', audioRef: 't7-2.mp3',
      prompt: 'How do the streets in the old town compare with the main roads in Da Nang?',
      options: [
        'They are wider and busier.',
        'They are quieter and narrower.',
        'They are longer and noisier.',
        'They are taller and cleaner.',
      ],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “The streets in the old town are quieter and narrower than the main roads in Da Nang.”',
    }),
    makeMcq({
      id: 't7-7', sourceId: S, sourceNumber: 7, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t7-l2', audioRef: 't7-2.mp3',
      prompt: 'What does Huy’s family want to see by the Thu Bon River?',
      options: ['Big mountains', 'White sand dunes', 'Colourful lanterns', 'Tall waterfalls'],
      correctIndex: 2,
      explanationVi: 'Trong bài nghe: “we want to see the colourful lanterns beside the Thu Bon River.”',
    }),
    makeMcq({
      id: 't7-8', sourceId: S, sourceNumber: 8, testNumber: T, skill: 'listening',
      unitIds: ['u5'], topicIds: ['travel', 'signs'], grammarIds: ['g8'], difficulty: 'medium',
      groupId: 'grp-t7-l2', audioRef: 't7-2.mp3',
      prompt: 'What rule must visitors follow on the old streets at night?',
      options: [
        'They mustn’t walk after dark.',
        'They must ride motorbikes slowly.',
        'They mustn’t ride motorbikes there.',
        'They mustn’t buy local noodles.',
      ],
      correctIndex: 2,
      explanationVi: 'Trong bài nghe: “visitors must walk on the old streets at night and mustn’t ride motorbikes there.”',
    }),

    // Phonetics (t7-9..14) — 4 basic, 2 medium
    makeMcq({
      id: 't7-9', sourceId: S, sourceNumber: 9, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u1'], topicIds: ['school'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['c<u>ar</u>d', 'sm<u>ar</u>t', 'st<u>ar</u>t', 'w<u>ar</u>m'],
      correctIndex: 3,
      explanationVi: 'warm có “ar” phát âm là /ɔː/; card, smart, start đều phát âm là /ɑː/.',
    }),
    makeMcq({
      id: 't7-10', sourceId: S, sourceNumber: 10, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['hat<u>s</u>', 'clock<u>s</u>', 'cup<u>s</u>', 'bed<u>s</u>'],
      correctIndex: 3,
      explanationVi: 'beds kết thúc bằng âm hữu thanh /d/ nên -s đọc là /z/; hats, clocks, cups đọc là /s/.',
    }),
    makeMcq({
      id: 't7-11', sourceId: S, sourceNumber: 11, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'medium',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['s<u>i</u>nk', 'ch<u>i</u>cken', 'k<u>i</u>tchen', 'l<u>i</u>brary'],
      correctIndex: 3,
      explanationVi: 'library có “i” đầu phát âm là /aɪ/; sink, chicken, kitchen phát âm là /ɪ/.',
    }),
    makeMcq({
      id: 't7-12', sourceId: S, sourceNumber: 12, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['<u>sh</u>oe', '<u>sh</u>op', '<u>s</u>ugar', '<u>s</u>ummer'],
      correctIndex: 3,
      explanationVi: 'summer bắt đầu bằng âm /s/; shoe, shop, sugar đều bắt đầu bằng âm /ʃ/.',
    }),
    makeMcq({
      id: 't7-13', sourceId: S, sourceNumber: 13, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u1', 'u2'], topicIds: ['house'], difficulty: 'basic',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['kitchen', 'sofa', 'behind', 'rubber'],
      correctIndex: 2,
      explanationVi: 'beˈhind nhấn âm 2; ˈkitchen, ˈsofa, ˈrubber nhấn âm 1.',
    }),
    makeMcq({
      id: 't7-14', sourceId: S, sourceNumber: 14, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u3', 'u4'], topicIds: ['friends', 'places'], difficulty: 'medium',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['friendly', 'clever', 'quiet', 'between'],
      correctIndex: 3,
      explanationVi: 'beˈtween nhấn âm 2; ˈfriendly, ˈclever, ˈquiet nhấn âm 1.',
    }),

    // Vocabulary & Grammar (t7-15..26, 12 items) — 7 basic, 5 medium
    makeMcq({
      id: 't7-15', sourceId: S, sourceNumber: 15, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['school', 'daily-routines'], grammarIds: ['g1'], subtopicIds: ['collocations'], difficulty: 'basic',
      prompt: 'Lan _____ school lunch with her classmates in the canteen at 11:30 a.m.',
      options: ['has', 'have', 'is having', 'do'],
      correctIndex: 0,
      explanationVi: 'Thói quen hằng ngày ngôi 3 số ít (Lan) + cụm “have school lunch” → has.',
    }),
    makeMcq({
      id: 't7-16', sourceId: S, sourceNumber: 16, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g2'], difficulty: 'medium',
      prompt: 'How often _____ your cousin visit Ha Noi? — Twice a year.',
      options: ['do', 'does', 'is', 'are'],
      correctIndex: 1,
      explanationVi: 'Câu hỏi tần suất với động từ thường “visit” và chủ ngữ số ít “your cousin” → dùng trợ động từ “does”.',
    }),
    makeMcq({
      id: 't7-17', sourceId: S, sourceNumber: 17, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house', 'friends'], grammarIds: ['g3'], difficulty: 'medium',
      prompt: 'That is my _____ bicycle. He rides it to the sports centre every morning.',
      options: ['brothers’', 'brother’s', 'brother', 'brothers'],
      correctIndex: 1,
      explanationVi: 'Câu sau có đại từ “He” (1 người anh/em trai số ít) nên sở hữu cách là “brother’s”.',
    }),
    makeMcq({
      id: 't7-18', sourceId: S, sourceNumber: 18, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
      prompt: 'There is a small lamp _____ to my bed in the bedroom.',
      options: ['between', 'next', 'under', 'behind'],
      correctIndex: 1,
      explanationVi: 'Cụm giới từ “next to” = ngay bên cạnh.',
    }),
    makeMcq({
      id: 't7-19', sourceId: S, sourceNumber: 19, testNumber: T, skill: 'grammar',
      unitIds: ['u3'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g5'], difficulty: 'medium',
      prompt: 'Shh! Be quiet! The baby _____ in the next room.',
      options: ['sleeps', 'sleep', 'is sleeping', 'are sleeping'],
      correctIndex: 2,
      explanationVi: '“Shh! Be quiet!” báo hiệu hành động đang diễn ra → Hiện tại tiếp diễn ngôi 3 số ít: is sleeping.',
    }),
    makeMcq({
      id: 't7-20', sourceId: S, sourceNumber: 20, testNumber: T, skill: 'grammar',
      unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['vocab-dialogue'], difficulty: 'basic',
      prompt: 'Duy always thinks of new ideas for our class posters. He is really _____.',
      options: ['creative', 'lazy', 'shy', 'boring'],
      correctIndex: 0,
      explanationVi: 'Luôn nghĩ ra ý tưởng mới → creative (sáng tạo).',
    }),
    makeMcq({
      id: 't7-21', sourceId: S, sourceNumber: 21, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'A small hotel in my town is _____ than the big hotel near the beach.',
      options: ['more cheap', 'cheaper', 'cheapest', 'cheap'],
      correctIndex: 1,
      explanationVi: 'Tính từ ngắn “cheap” thêm -er khi so sánh hơn (+ than): cheaper.',
    }),
    makeMcq({
      id: 't7-22', sourceId: S, sourceNumber: 22, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g7'], difficulty: 'medium',
      prompt: 'We need a _____ to find the right direction when we hike in the forest.',
      options: ['scissors', 'compass', 'furniture', 'sugar'],
      correctIndex: 1,
      explanationVi: 'Sau mạo từ “a” cần danh từ đếm được số ít chỉ dụng cụ tìm đường → compass (la bàn).',
    }),
    makeMcq({
      id: 't7-23', sourceId: S, sourceNumber: 23, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel', 'signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'You _____ bring warm clothes when you visit Sa Pa in December. It’s very cold.',
      options: ['mustn’t', 'should', 'shouldn’t', 'aren’t'],
      correctIndex: 1,
      explanationVi: 'Lời khuyên nên làm khi đi Sa Pa mùa đông lạnh: should.',
    }),
    makeMcq({
      id: 't7-24', sourceId: S, sourceNumber: 24, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'Kids _____ eat too many sweets during the Tet holiday.',
      options: ['should', 'shouldn’t', 'must', 'are'],
      correctIndex: 1,
      explanationVi: 'Không nên ăn quá nhiều kẹo ngọt dịp Tết → shouldn’t.',
    }),
    makeMcq({
      id: 't7-25', sourceId: S, sourceNumber: 25, testNumber: T, skill: 'grammar',
      unitIds: ['u5', 'u6'], topicIds: ['house'], grammarIds: ['g10'], subtopicIds: ['there-is-are'], difficulty: 'basic',
      prompt: 'Is there _____ orange juice in the fridge? I’m thirsty.',
      options: ['many', 'a', 'any', 'few'],
      correctIndex: 2,
      explanationVi: 'Câu hỏi Yes/No với danh từ không đếm được “orange juice” → dùng “any”.',
    }),
    makeMcq({
      id: 't7-26', sourceId: S, sourceNumber: 26, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['vocab-dialogue'], subtopicIds: ['short-responses'], difficulty: 'basic',
      prompt: '— “Let’s go to the cinema this afternoon!”<br/>— “_____”',
      options: [
        'Great idea! What time does it start?',
        'Yes, the cinema is on my left.',
        'I live near a quiet park.',
        'No, I’m doing my homework yesterday.',
      ],
      correctIndex: 0,
      explanationVi: 'Đáp lại lời rủ/đề nghị (“Let’s...”) bằng sự hưởng ứng tự nhiên: “Great idea! What time does it start?”.',
    }),

    // Reading (t7-27..34, 8 items) — 6 basic, 2 medium
    makeMcq({
      id: 't7-27', sourceId: S, sourceNumber: 27, testNumber: T, skill: 'reading',
      unitIds: ['u1'], topicIds: ['school', 'signs'], subtopicIds: ['prepositions-of-time'], difficulty: 'basic',
      groupId: 'grp-t7-r1',
      prompt: 'Choose the best word for blank (27).',
      options: ['in', 'on', 'at', 'to'],
      correctIndex: 1,
      explanationVi: 'Trước buổi của một thứ cụ thể trong tuần (“Friday afternoon”) dùng “on”.',
    }),
    makeMcq({
      id: 't7-28', sourceId: S, sourceNumber: 28, testNumber: T, skill: 'reading',
      unitIds: ['u5', 'u6'], topicIds: ['school'], grammarIds: ['g10'], difficulty: 'basic',
      groupId: 'grp-t7-r1',
      prompt: 'Choose the best word for blank (28).',
      options: ['some', 'any', 'a', 'much'],
      correctIndex: 0,
      explanationVi: 'Câu khẳng định (“We have ...”) + danh từ đếm được số nhiều “new comic books” → dùng “some”.',
    }),
    makeMcq({
      id: 't7-29', sourceId: S, sourceNumber: 29, testNumber: T, skill: 'reading',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'basic',
      groupId: 'grp-t7-r2',
      prompt: 'Where is Linh’s flat?',
      options: ['On the ground floor in Da Nang', 'On the third floor in Hue', 'Near the mountains in Sa Pa', 'In the busy city centre'],
      correctIndex: 1,
      explanationVi: 'Trong bài đọc: “my family lives in a cosy flat on the third floor in Hue.”',
    }),
    makeMcq({
      id: 't7-30', sourceId: S, sourceNumber: 30, testNumber: T, skill: 'reading',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
      groupId: 'grp-t7-r2',
      prompt: 'Where is the wardrobe in Linh’s bedroom?',
      options: ['Under the window', 'Next to the balcony', 'Opposite her bed', 'In the living room'],
      correctIndex: 2,
      explanationVi: 'Trong bài đọc: “a wardrobe opposite my bed.”',
    }),
    makeMcq({
      id: 't7-31', sourceId: S, sourceNumber: 31, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'medium',
      groupId: 'grp-t7-r2',
      prompt: 'The word “<u>peaceful</u>” in the passage is OPPOSITE in meaning to _____.',
      options: ['quiet', 'noisy', 'sunny', 'friendly'],
      correctIndex: 1,
      explanationVi: 'peaceful (yên bình, yên tĩnh) >< noisy (ồn ào).',
    }),
    makeMcq({
      id: 't7-32', sourceId: S, sourceNumber: 32, testNumber: T, skill: 'reading',
      unitIds: ['u2', 'u4'], topicIds: ['house', 'places'], difficulty: 'medium',
      groupId: 'grp-t7-r2',
      prompt: 'Which statement is NOT true according to the passage?',
      options: [
        'Linh’s flat has two bedrooms and a sunny balcony.',
        'The Perfume River is near Linh’s flat.',
        'The busy city centre is quieter than Linh’s area.',
        'Linh’s family sometimes visits old pagodas at weekends.',
      ],
      correctIndex: 2,
      explanationVi: 'Bài viết nói khu của Linh yên tĩnh hơn trung tâm thành phố (“much quieter and more peaceful than the busy city centre”), nên câu C sai.',
    }),
    makeMcq({
      id: 't7-33', sourceId: S, sourceNumber: 33, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'What does this park sign mean? <b>PARK NOTICE: PLEASE KEEP OFF THE GRASS.</b>',
      options: [
        'You should sit on the grass.',
        'You mustn’t walk on the grass.',
        'You must water the grass every day.',
        'There isn’t any grass in this park.',
      ],
      correctIndex: 1,
      explanationVi: '“Keep off the grass” = không được giẫm/đi lên bãi cỏ (mustn’t walk on the grass).',
    }),
    makeMcq({
      id: 't7-34', sourceId: S, sourceNumber: 34, testNumber: T, skill: 'reading',
      unitIds: ['u1'], topicIds: ['daily-routines'], difficulty: 'basic',
      prompt: 'Put the sentences in the correct order for a morning routine.<br/>a. Next, I have breakfast with my parents.<br/>b. First, I get up early and brush my teeth.<br/>c. Finally, I walk to school with my best friend.',
      options: ['a–b–c', 'b–a–c', 'b–c–a', 'c–b–a'],
      correctIndex: 1,
      explanationVi: 'Trình tự hợp lý: First (b) → Next (a) → Finally (c).',
    }),

    // Writing (t7-35..40, 6 items) — 4 basic, 2 medium
    makeMcq({
      id: 't7-35', sourceId: S, sourceNumber: 35, testNumber: T, skill: 'writing',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g1'], subtopicIds: ['there-is-are', 'have-has'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>My house has a big garden behind it.</b>',
      options: [
        'There is a big garden behind my house.',
        'There are a big garden behind my house.',
        'There is a big garden in front of my house.',
        'Behind my house have a big garden.',
      ],
      correctIndex: 0,
      explanationVi: 'S + has + N số ít ↔ There is + N số ít (+ giới từ nơi chốn).',
    }),
    makeMcq({
      id: 't7-36', sourceId: S, sourceNumber: 36, testNumber: T, skill: 'writing',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'Choose the sentence that is closest in meaning to: <b>A bike is cheaper than a motorbike.</b>',
      options: [
        'A motorbike is cheaper than a bike.',
        'A motorbike is more expensive than a bike.',
        'A bike is more expensive than a motorbike.',
        'A motorbike is as cheap as a bike.',
      ],
      correctIndex: 1,
      explanationVi: 'Đảo chiều so sánh hơn với cặp tính từ trái nghĩa: cheaper ↔ more expensive.',
    }),
    makeMcq({
      id: 't7-37', sourceId: S, sourceNumber: 37, testNumber: T, skill: 'writing',
      unitIds: ['u6'], topicIds: ['daily-routines'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>It’s good for you to go to bed before 10 p.m.</b>',
      options: [
        'You shouldn’t go to bed before 10 p.m.',
        'You should go to bed before 10 p.m.',
        'You mustn’t go to bed before 10 p.m.',
        'You should to go to bed before 10 p.m.',
      ],
      correctIndex: 1,
      explanationVi: '“It’s good for you to V” ↔ “You should + V nguyên mẫu”.',
    }),
    makeMcq({
      id: 't7-38', sourceId: S, sourceNumber: 38, testNumber: T, skill: 'writing',
      unitIds: ['u3'], topicIds: ['friends', 'daily-routines'], grammarIds: ['g5'], difficulty: 'medium',
      prompt: 'Choose the best sentence built from the cues: <b>Phong / play / badminton / his brother / this Sunday.</b>',
      options: [
        'Phong plays badminton his brother this Sunday.',
        'Phong is playing badminton with his brother this Sunday.',
        'Phong are playing badminton with his brother this Sunday.',
        'Phong playing badminton with his brother this Sunday.',
      ],
      correctIndex: 1,
      explanationVi: 'Kế hoạch có mốc thời gian cụ thể “this Sunday” → Hiện tại tiếp diễn (is playing) + giới từ “with”.',
    }),
    makeMcq({
      id: 't7-39', sourceId: S, sourceNumber: 39, testNumber: T, skill: 'writing',
      unitIds: ['u5', 'u6'], topicIds: ['daily-routines'], grammarIds: ['g7', 'g10'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>How / much / water / you / need / trip?</b>',
      options: [
        'How much water do you need for the trip?',
        'How many water do you need for the trip?',
        'How much water does you need for the trip?',
        'How much water you need for the trip?',
      ],
      correctIndex: 0,
      explanationVi: 'water không đếm được → “How much water” + trợ động từ “do you need”.',
    }),
    makeMcq({
      id: 't7-40', sourceId: S, sourceNumber: 40, testNumber: T, skill: 'writing',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g2'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>She / often / help / her mother / cook / dinner.</b>',
      options: [
        'She often helps her mother cook dinner.',
        'She helps often her mother cook dinner.',
        'She often help her mother cook dinner.',
        'She is often helping her mother cook dinner.',
      ],
      correctIndex: 0,
      explanationVi: 'Thói quen ở Hiện tại đơn: trạng từ “often” đứng trước động từ thường chia ngôi 3 số ít “helps”.',
    }),
  ];
}

// ============================================================================
// PRACTICE TEST 8 (Khá · +10% độ khó: 26 basic + 14 medium = 35% applied)
// ============================================================================
function buildMock08() {
  const S = 'test8';
  const T = 8;
  return [
    // Listening 1 (t8-1..4) — 3 basic, 1 medium
    makeMcq({
      id: 't8-1', sourceId: S, sourceNumber: 1, testNumber: T, skill: 'listening',
      unitIds: ['u3'], topicIds: ['friends'], difficulty: 'basic',
      groupId: 'grp-t8-l1', audioRef: 't8-1.mp3',
      prompt: 'What does Bao look like?',
      options: ['Short with curly hair', 'Tall with short black hair', 'Tall with long blond hair', 'Short with brown glasses'],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “He is tall with short black hair.”',
    }),
    makeMcq({
      id: 't8-2', sourceId: S, sourceNumber: 2, testNumber: T, skill: 'listening',
      unitIds: ['u1', 'u3'], topicIds: ['school', 'daily-routines'], difficulty: 'basic',
      groupId: 'grp-t8-l1', audioRef: 't8-1.mp3',
      prompt: 'How do Khoa and Bao often go to school?',
      options: ['By bus', 'On foot', 'By bike', 'By car'],
      correctIndex: 2,
      explanationVi: 'Trong bài nghe: “we often cycle to school together” = đi xe đạp.',
    }),
    makeMcq({
      id: 't8-3', sourceId: S, sourceNumber: 3, testNumber: T, skill: 'listening',
      unitIds: ['u1', 'u3'], topicIds: ['daily-routines'], difficulty: 'medium',
      groupId: 'grp-t8-l1', audioRef: 't8-1.mp3',
      prompt: 'When is the football club meeting THIS weekend?',
      options: ['Saturday at 4:00 p.m.', 'Morning at 8:15', 'Morning at 7:45', 'Afternoon at 8:15'],
      correctIndex: 1,
      explanationVi: 'Bẫy đổi lịch + đổi giờ chữ sang số: thường tập lúc 4:00 p.m. thứ Bảy, nhưng cuối tuần này họp lúc “a quarter past eight in the morning” (8:15 sáng).',
    }),
    makeMcq({
      id: 't8-4', sourceId: S, sourceNumber: 4, testNumber: T, skill: 'listening',
      unitIds: ['u3'], topicIds: ['friends'], grammarIds: ['g9'], difficulty: 'basic',
      groupId: 'grp-t8-l1', audioRef: 't8-1.mp3',
      prompt: 'What does the coach say everyone should bring?',
      options: ['A hat and sun cream', 'Trainers and a water bottle', 'A compass and a snack', 'A towel and goggles'],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “Our coach says everyone should bring trainers and a water bottle.”',
    }),

    // Listening 2 (t8-5..8) — 2 basic, 2 medium
    makeMcq({
      id: 't8-5', sourceId: S, sourceNumber: 5, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      groupId: 'grp-t8-l2', audioRef: 't8-2.mp3',
      prompt: 'When does Ngoc go to the flower market with her parents?',
      options: ['On the 25th of the lunar month', 'On the 28th of the lunar month', 'On the 30th of the lunar month', 'On New Year’s morning'],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “On the twenty-eighth day of the lunar month, I go to the flower market with my parents.”',
    }),
    makeMcq({
      id: 't8-6', sourceId: S, sourceNumber: 6, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'basic',
      groupId: 'grp-t8-l2', audioRef: 't8-2.mp3',
      prompt: 'What do they buy at the flower market?',
      options: [
        'Peach blossoms and new clothes',
        'A small kumquat tree and red envelopes',
        'Sticky rice and sweet biscuits',
        'Lanterns and fireworks',
      ],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “We buy a small kumquat tree and some red envelopes there.”',
    }),
    makeMcq({
      id: 't8-7', sourceId: S, sourceNumber: 7, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], difficulty: 'medium',
      groupId: 'grp-t8-l2', audioRef: 't8-2.mp3',
      prompt: 'Which two jobs does Ngoc help her mother do at home?',
      options: [
        'Sweep the garden and buy flowers',
        'Clean the kitchen and make banh chung',
        'Paint the living room and cook noodles',
        'Wash the motorbike and wrap gifts',
      ],
      correctIndex: 1,
      explanationVi: 'Trong bài nghe: “I help my mother clean the kitchen and make banh chung.”',
    }),
    makeMcq({
      id: 't8-8', sourceId: S, sourceNumber: 8, testNumber: T, skill: 'listening',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'medium',
      groupId: 'grp-t8-l2', audioRef: 't8-2.mp3',
      prompt: 'What does Ngoc’s grandmother say they SHOULDN’T do at Tet?',
      options: [
        'Visit their relatives',
        'Buy red envelopes',
        'Break bowls or plates',
        'Give kind wishes',
      ],
      correctIndex: 2,
      explanationVi: 'Trong bài nghe: “we shouldn’t break bowls or plates at Tet.”',
    }),

    // Phonetics (t8-9..14) — 4 basic, 2 medium
    makeMcq({
      id: 't8-9', sourceId: S, sourceNumber: 9, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u1'], topicIds: ['school'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['M<u>o</u>nday', 'br<u>o</u>ther', 'c<u>o</u>me', 'h<u>o</u>mework'],
      correctIndex: 3,
      explanationVi: 'homework có “o” đọc là /əʊ/; Monday, brother, come đều đọc là /ʌ/.',
    }),
    makeMcq({
      id: 't8-10', sourceId: S, sourceNumber: 10, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u2'], topicIds: ['house'], difficulty: 'medium',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['watch<u>es</u>', 'box<u>es</u>', 'dish<u>es</u>', 'table<u>s</u>'],
      correctIndex: 3,
      explanationVi: 'tables kết thúc bằng âm /l/ nên -s đọc là /z/; watches, boxes, dishes đọc là /ɪz/.',
    }),
    makeMcq({
      id: 't8-11', sourceId: S, sourceNumber: 11, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u3'], topicIds: ['house', 'travel'], difficulty: 'medium',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['<u>b</u>athroom', '<u>b</u>each', '<u>b</u>ackpack', 'clim<u>b</u>'],
      correctIndex: 3,
      explanationVi: 'Trong “climb”, chữ “b” là âm câm; bathroom, beach, backpack đều phát âm /b/.',
    }),
    makeMcq({
      id: 't8-12', sourceId: S, sourceNumber: 12, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'sound',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'basic',
      prompt: 'Choose the word whose underlined part is pronounced differently.',
      options: ['ch<u>ea</u>p', 't<u>ea</u>cher', 'b<u>ea</u>ch', 'br<u>ea</u>d'],
      correctIndex: 3,
      explanationVi: 'bread có “ea” đọc là /e/; cheap, teacher, beach đều đọc là /iː/.',
    }),
    makeMcq({
      id: 't8-13', sourceId: S, sourceNumber: 13, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u5', 'u6'], topicIds: ['travel', 'tet'], difficulty: 'basic',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['island', 'desert', 'forest', 'receive'],
      correctIndex: 3,
      explanationVi: 'reˈceive nhấn âm 2; ˈisland, ˈdesert, ˈforest nhấn âm 1.',
    }),
    makeMcq({
      id: 't8-14', sourceId: S, sourceNumber: 14, testNumber: T, skill: 'phonetics', phoneticsSubskill: 'stress',
      unitIds: ['u1', 'u4'], topicIds: ['school', 'places'], difficulty: 'basic',
      prompt: 'Choose the word with a different stress pattern.',
      options: ['canteen', 'hotel', 'police', 'palace'],
      correctIndex: 3,
      explanationVi: 'ˈpalace nhấn âm 1; canˈteen, hoˈtel, poˈlice nhấn âm 2.',
    }),

    // Vocabulary & Grammar (t8-15..26, 12 items) — 7 basic, 5 medium
    makeMcq({
      id: 't8-15', sourceId: S, sourceNumber: 15, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g1'], difficulty: 'basic',
      prompt: 'My brother doesn’t _____ football on weekdays because he has extra English lessons.',
      options: ['plays', 'play', 'playing', 'played'],
      correctIndex: 1,
      explanationVi: 'Sau trợ động từ phủ định “doesn’t” luôn dùng động từ nguyên mẫu: play.',
    }),
    makeMcq({
      id: 't8-16', sourceId: S, sourceNumber: 16, testNumber: T, skill: 'grammar',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g2'], difficulty: 'medium',
      prompt: 'Linda is a careful student. She _____ forgets her homework.',
      options: ['always', 'usually', 'never', 'often'],
      correctIndex: 2,
      explanationVi: 'Ngữ cảnh “careful student” (học sinh cẩn thận) → không bao giờ quên bài tập: never.',
    }),
    makeMcq({
      id: 't8-17', sourceId: S, sourceNumber: 17, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g3'], difficulty: 'medium',
      prompt: 'This is my _____ bedroom. Both my mum and dad sleep here.',
      options: ['parent’s', 'parents’', 'parents', 'parent'],
      correctIndex: 1,
      explanationVi: '“Both my mum and dad” là 2 người (số nhiều kết thúc bằng -s) → sở hữu cách chỉ thêm dấu nháy đơn: parents’.',
    }),
    makeMcq({
      id: 't8-18', sourceId: S, sourceNumber: 18, testNumber: T, skill: 'grammar',
      unitIds: ['u2'], topicIds: ['house'], grammarIds: ['g4'], difficulty: 'basic',
      prompt: 'There is a colourful rug _____ the middle of the living room.',
      options: ['at', 'on', 'in', 'behind'],
      correctIndex: 2,
      explanationVi: 'Cụm giới từ cố định: “in the middle of” (ở chính giữa).',
    }),
    makeMcq({
      id: 't8-19', sourceId: S, sourceNumber: 19, testNumber: T, skill: 'grammar',
      unitIds: ['u3'], topicIds: ['friends', 'daily-routines'], grammarIds: ['g1', 'g5'], difficulty: 'medium',
      prompt: 'Look! The children _____ their bicycles around the park at the moment.',
      options: ['ride', 'rides', 'are riding', 'is riding'],
      correctIndex: 2,
      explanationVi: '“Look!” + “at the moment” → Hiện tại tiếp diễn; chủ ngữ số nhiều “The children” → are riding.',
    }),
    makeMcq({
      id: 't8-20', sourceId: S, sourceNumber: 20, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['vocab-dialogue'], difficulty: 'basic',
      prompt: 'I want to buy some stamps and send a postcard. I should go to the _____.',
      options: ['pharmacy', 'post office', 'bakery', 'museum'],
      correctIndex: 1,
      explanationVi: 'Mua tem và gửi bưu thiếp → post office (bưu điện).',
    }),
    makeMcq({
      id: 't8-21', sourceId: S, sourceNumber: 21, testNumber: T, skill: 'grammar',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'The city centre is _____ than my quiet village in the countryside.',
      options: ['busyer', 'busier', 'more busy', 'busyest'],
      correctIndex: 1,
      explanationVi: 'Tính từ 2 âm tiết tận cùng bằng “-y” đổi y → i rồi thêm -er: busier.',
    }),
    makeMcq({
      id: 't8-22', sourceId: S, sourceNumber: 22, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel', 'tet'], grammarIds: ['g7', 'g10'], difficulty: 'medium',
      prompt: 'Would you like _____ apple juice with your breakfast?',
      options: ['any', 'some', 'a', 'many'],
      correctIndex: 1,
      explanationVi: 'Lời mời lịch sự (“Would you like...?”) dù là câu hỏi vẫn dùng “some” trước danh từ không đếm được.',
    }),
    makeMcq({
      id: 't8-23', sourceId: S, sourceNumber: 23, testNumber: T, skill: 'grammar',
      unitIds: ['u5'], topicIds: ['travel', 'signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'You _____ talk loudly in the exam room. Everyone needs to concentrate.',
      options: ['should', 'mustn’t', 'can', 'must'],
      correctIndex: 1,
      explanationVi: 'Nghiêm cấm nói chuyện lớn tiếng trong phòng thi → mustn’t.',
    }),
    makeMcq({
      id: 't8-24', sourceId: S, sourceNumber: 24, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g9'], difficulty: 'basic',
      prompt: 'We _____ decorate our house with flowers before Tet to make it bright.',
      options: ['should', 'shouldn’t', 'mustn’t', 'aren’t'],
      correctIndex: 0,
      explanationVi: 'Việc tốt nên làm trước Tết: should.',
    }),
    makeMcq({
      id: 't8-25', sourceId: S, sourceNumber: 25, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['g10'], subtopicIds: ['there-is-are'], difficulty: 'basic',
      prompt: 'There aren’t _____ biscuits left on the plate.',
      options: ['some', 'much', 'any', 'a'],
      correctIndex: 2,
      explanationVi: 'Câu phủ định (“aren’t”) + danh từ đếm được số nhiều “biscuits” → dùng “any”.',
    }),
    makeMcq({
      id: 't8-26', sourceId: S, sourceNumber: 26, testNumber: T, skill: 'grammar',
      unitIds: ['u6'], topicIds: ['tet'], grammarIds: ['vocab-dialogue'], subtopicIds: ['short-responses'], difficulty: 'basic',
      prompt: '— “Happy New Year! I wish you good health and success.”<br/>— “_____”',
      options: [
        'Thank you! The same to you.',
        'I’m watching TV right now.',
        'Go straight ahead and turn left.',
        'Yes, there is a bakery nearby.',
      ],
      correctIndex: 0,
      explanationVi: 'Đáp lại lời chúc mừng năm mới lịch sự: “Thank you! The same to you.” (Cảm ơn! Chúc bạn cũng như vậy!).',
    }),

    // Reading (t8-27..34, 8 items) — 6 basic, 2 medium
    makeMcq({
      id: 't8-27', sourceId: S, sourceNumber: 27, testNumber: T, skill: 'reading',
      unitIds: ['u1'], topicIds: ['school', 'signs'], subtopicIds: ['prepositions-of-time'], difficulty: 'basic',
      groupId: 'grp-t8-r1',
      prompt: 'Choose the best word for blank (27).',
      options: ['in', 'on', 'at', 'for'],
      correctIndex: 2,
      explanationVi: 'Trước giờ cụ thể (“8:00 a.m.”) dùng giới từ “at”.',
    }),
    makeMcq({
      id: 't8-28', sourceId: S, sourceNumber: 28, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['signs'], grammarIds: ['g8'], difficulty: 'basic',
      groupId: 'grp-t8-r1',
      prompt: 'Choose the best word for blank (28).',
      options: ['should', 'mustn’t', 'can', 'are'],
      correctIndex: 1,
      explanationVi: 'Nội quy bảo tàng cấm chạm hiện vật và chụp flash → mustn’t.',
    }),
    makeMcq({
      id: 't8-29', sourceId: S, sourceNumber: 29, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t8-r2',
      prompt: 'Where is Phong Nha Cave located?',
      options: ['In Lao Cai Province', 'In Quang Binh Province', 'In Da Nang City', 'In Ninh Binh Province'],
      correctIndex: 1,
      explanationVi: 'Trong bài đọc: “a famous natural wonder in Quang Binh Province, central Viet Nam.”',
    }),
    makeMcq({
      id: 't8-30', sourceId: S, sourceNumber: 30, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'basic',
      groupId: 'grp-t8-r2',
      prompt: 'How do visitors enter Phong Nha Cave?',
      options: ['By cable car', 'By boat along the Son River', 'By coach across the sand dunes', 'By bicycle'],
      correctIndex: 1,
      explanationVi: 'Trong bài đọc: “visitors take a short boat trip along the Son River.”',
    }),
    makeMcq({
      id: 't8-31', sourceId: S, sourceNumber: 31, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], difficulty: 'medium',
      groupId: 'grp-t8-r2',
      prompt: 'The word “<u>amazing</u>” in the passage is CLOSEST in meaning to _____.',
      options: ['boring', 'wonderful', 'tiny', 'dirty'],
      correctIndex: 1,
      explanationVi: 'amazing (tuyệt vời, đáng kinh ngạc) ≈ wonderful.',
    }),
    makeMcq({
      id: 't8-32', sourceId: S, sourceNumber: 32, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['travel'], grammarIds: ['g6', 'g9'], difficulty: 'medium',
      groupId: 'grp-t8-r2',
      prompt: 'Which statement is NOT true according to the passage?',
      options: [
        'It is cooler inside the cave than outside in summer.',
        'Visitors should bring a light jacket and wear comfortable shoes.',
        'Visitors should drop rubbish into the river to feed the fish.',
        'Tourists can see rock shapes under soft lights.',
      ],
      correctIndex: 2,
      explanationVi: 'Bài đọc dặn “Remember not to drop rubbish into the river so we can keep the wonder clean”, nên câu C sai.',
    }),
    makeMcq({
      id: 't8-33', sourceId: S, sourceNumber: 33, testNumber: T, skill: 'reading',
      unitIds: ['u5'], topicIds: ['signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'What does this library sign mean? <b>SILENCE PLEASE: DO NOT TALK LOUDLY.</b>',
      options: [
        'You mustn’t make noise here.',
        'You should sing with your friends.',
        'You must leave your books outside.',
        'The library is closed today.',
      ],
      correctIndex: 0,
      explanationVi: '“Silence please / Do not talk loudly” = không được gây ồn ào (mustn’t make noise here).',
    }),
    makeMcq({
      id: 't8-34', sourceId: S, sourceNumber: 34, testNumber: T, skill: 'reading',
      unitIds: ['u4'], topicIds: ['places'], difficulty: 'basic',
      prompt: 'Put the directions in the correct order.<br/>a. Then, turn left at the traffic lights.<br/>b. First, go straight along Nguyen Trai Street.<br/>c. Finally, you will see the bakery on your right.',
      options: ['a–b–c', 'b–a–c', 'b–c–a', 'c–a–b'],
      correctIndex: 1,
      explanationVi: 'Trình tự chỉ đường hợp lý: First (b) → Then (a) → Finally (c).',
    }),

    // Writing (t8-35..40, 6 items) — 4 basic, 2 medium
    makeMcq({
      id: 't8-35', sourceId: S, sourceNumber: 35, testNumber: T, skill: 'writing',
      unitIds: ['u2', 'u4'], topicIds: ['places'], grammarIds: ['g4'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>The park is in front of the school.</b>',
      options: [
        'The school is behind the park.',
        'The school is in front of the park.',
        'The school is between the park.',
        'The park is behind the school.',
      ],
      correctIndex: 0,
      explanationVi: 'A is in front of B (A ở phía trước B) ↔ B is behind A (B ở phía sau A).',
    }),
    makeMcq({
      id: 't8-36', sourceId: S, sourceNumber: 36, testNumber: T, skill: 'writing',
      unitIds: ['u4'], topicIds: ['places'], grammarIds: ['g6'], difficulty: 'medium',
      prompt: 'Choose the sentence that is closest in meaning to: <b>The red sofa is more expensive than the blue sofa.</b>',
      options: [
        'The blue sofa is more expensive than the red sofa.',
        'The blue sofa is cheaper than the red sofa.',
        'The red sofa is cheaper than the blue sofa.',
        'The blue sofa is as expensive as the red sofa.',
      ],
      correctIndex: 1,
      explanationVi: 'Đảo chiều so sánh hơn với cặp tính từ trái nghĩa: more expensive ↔ cheaper.',
    }),
    makeMcq({
      id: 't8-37', sourceId: S, sourceNumber: 37, testNumber: T, skill: 'writing',
      unitIds: ['u5'], topicIds: ['signs'], grammarIds: ['g8'], difficulty: 'basic',
      prompt: 'Choose the sentence that is closest in meaning to: <b>Don’t step on the wet floor!</b>',
      options: [
        'You should step on the wet floor.',
        'You mustn’t step on the wet floor.',
        'You must stepping on the wet floor.',
        'You can step on the wet floor.',
      ],
      correctIndex: 1,
      explanationVi: 'Câu mệnh lệnh cấm đoán “Don’t + V” ↔ “You mustn’t + V”.',
    }),
    makeMcq({
      id: 't8-38', sourceId: S, sourceNumber: 38, testNumber: T, skill: 'writing',
      unitIds: ['u3', 'u6'], topicIds: ['tet'], grammarIds: ['g5'], difficulty: 'medium',
      prompt: 'Choose the best sentence built from the cues: <b>My parents / decorate / living room / right now.</b>',
      options: [
        'My parents decorate the living room right now.',
        'My parents are decorating the living room right now.',
        'My parents is decorating the living room right now.',
        'My parents decorating living room right now.',
      ],
      correctIndex: 1,
      explanationVi: '“right now” → Hiện tại tiếp diễn; chủ ngữ số nhiều “My parents” → are decorating + mạo từ “the”.',
    }),
    makeMcq({
      id: 't8-39', sourceId: S, sourceNumber: 39, testNumber: T, skill: 'writing',
      unitIds: ['u5', 'u6'], topicIds: ['house'], grammarIds: ['g10'], subtopicIds: ['there-is-are'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>There / not / any / apples / basket.</b>',
      options: [
        'There aren’t any apples in the basket.',
        'There isn’t any apples in the basket.',
        'There aren’t some apples in the basket.',
        'There not any apples on the basket.',
      ],
      correctIndex: 0,
      explanationVi: 'Danh từ đếm được số nhiều “apples” + câu phủ định → There aren’t any apples in the basket.',
    }),
    makeMcq({
      id: 't8-40', sourceId: S, sourceNumber: 40, testNumber: T, skill: 'writing',
      unitIds: ['u1'], topicIds: ['daily-routines'], grammarIds: ['g1', 'g2'], difficulty: 'basic',
      prompt: 'Choose the best sentence built from the cues: <b>How often / Minh / do / morning exercise?</b>',
      options: [
        'How often does Minh do morning exercise?',
        'How often do Minh does morning exercise?',
        'How often is Minh do morning exercise?',
        'How often does Minh does morning exercise?',
      ],
      correctIndex: 0,
      explanationVi: 'Câu hỏi tần suất Hiện tại đơn ngôi 3 số ít (Minh): How often does Minh do...? (động từ sau does ở nguyên mẫu).',
    }),
  ];
}

// ============================================================================
// SYNTHESIZE MP3 FILES & WRITE JSON BUNDLES
// ============================================================================
const PRESERVED_AUDIO_IDS = new Set([
  't3-1.mp3', 't3-2.mp3',
  't4-1.mp3', 't4-2.mp3',
  't5-1.mp3', 't5-2.mp3',
  't6-1.mp3', 't6-2.mp3',
]);

function synthesizeMp3({ id, title, voice, rate, origin, transcript }) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const outMp3 = path.join(AUDIO_DIR, id);
  const forceAudio = process.argv.includes('--force-audio');

  if (fs.existsSync(outMp3) && !forceAudio && PRESERVED_AUDIO_IDS.has(id)) {
    const existingBuf = fs.readFileSync(outMp3);
    const existingSha = crypto.createHash('sha256').update(existingBuf).digest('hex');
    return {
      id,
      type: 'audio',
      path: `./assets/audio/${id}`,
      title,
      origin,
      synthetic: true,
      mime: 'audio/mpeg',
      bytes: existingBuf.length,
      sha256: existingSha,
      reused: true,
    };
  }

  const tmpAiff = path.join(os.tmpdir(), `chip-${id.replace('.mp3', '')}-${process.pid}.aiff`);
  try {
    execFileSync('/usr/bin/say', ['-v', voice, '-r', String(rate), '-o', tmpAiff, transcript], {
      stdio: 'pipe',
    });
    execFileSync(
      FFMPEG_BIN,
      ['-y', '-loglevel', 'error', '-i', tmpAiff, '-ac', '1', '-ar', '22050', '-b:a', '56k', outMp3],
      { stdio: 'pipe' }
    );
  } finally {
    if (fs.existsSync(tmpAiff)) fs.unlinkSync(tmpAiff);
  }

  const buf = fs.readFileSync(outMp3);
  if (buf.length < 15000) {
    throw new Error(`Generated MP3 ${id} is unexpectedly small (${buf.length} bytes)`);
  }
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return {
    id,
    type: 'audio',
    path: `./assets/audio/${id}`,
    title,
    origin,
    synthetic: true,
    mime: 'audio/mpeg',
    bytes: buf.length,
    sha256,
  };
}

function verifyExamDifficultyAndQuotas(name, items, expectedApplied) {
  if (items.length !== 40) throw new Error(`${name}: expected 40 items, got ${items.length}`);
  const counts = {};
  let applied = 0;
  for (const q of items) {
    counts[q.skill] = (counts[q.skill] || 0) + 1;
    if (q.difficulty === 'medium' || q.difficulty === 'advanced') applied++;
  }
  const exp = { listening: 8, phonetics: 6, grammar: 12, reading: 8, writing: 6 };
  for (const [k, v] of Object.entries(exp)) {
    if (counts[k] !== v) throw new Error(`${name}: skill ${k} count=${counts[k]} != ${v}`);
  }
  if (applied !== expectedApplied) {
    throw new Error(`${name}: expected ${expectedApplied} applied (medium/advanced) items, got ${applied}`);
  }
}

function main() {
  const mock03 = buildMock03();
  const mock04 = buildMock04();
  const mock05 = buildMock05();
  const mock06 = buildMock06();
  const mock07 = buildMock07();
  const mock08 = buildMock08();

  verifyExamDifficultyAndQuotas('mock03', mock03, 14); // 35% (+10% over 25% baseline)
  verifyExamDifficultyAndQuotas('mock04', mock04, 14); // 35%
  verifyExamDifficultyAndQuotas('mock05', mock05, 18); // 45% (+20% over 25% baseline)
  verifyExamDifficultyAndQuotas('mock06', mock06, 18); // 45%
  verifyExamDifficultyAndQuotas('mock07', mock07, 14); // 35% (+10% matching Tests 3–4)
  verifyExamDifficultyAndQuotas('mock08', mock08, 14); // 35% (+10% matching Tests 3–4)

  console.log('Ensuring 12 MP3 files for Practice Tests 3–8...');
  const newAudioAssets = NEW_AUDIO_SPECS.map((spec) => {
    const { reused, ...asset } = synthesizeMp3(spec);
    console.log(`  ${reused ? '↺ kept' : '✓ new '} ${asset.id} (${(asset.bytes / 1024).toFixed(1)} KB, sha256=${asset.sha256.slice(0, 12)}…)`);
    return asset;
  });

  // 1. Write mock03..08.json
  const writeJson = (rel, obj) => {
    fs.writeFileSync(path.join(ROOT, rel), JSON.stringify(obj, null, 2) + '\n', 'utf8');
  };
  writeJson('data/questions/mock03.json', mock03);
  writeJson('data/questions/mock04.json', mock04);
  writeJson('data/questions/mock05.json', mock05);
  writeJson('data/questions/mock06.json', mock06);
  writeJson('data/questions/mock07.json', mock07);
  writeJson('data/questions/mock08.json', mock08);

  // 2. Idempotently update data/groups.json (keep original 22 V1 groups + 16 new groups = 38)
  const newGroupIds = new Set([
    ...NEW_AUDIO_SPECS.map((s) => s.groupId),
    ...NEW_READING_GROUPS.map((g) => g.id),
  ]);
  const existingGroups = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/groups.json'), 'utf8'))
    .filter((g) => !newGroupIds.has(g.id));
  if (existingGroups.length !== 22) {
    throw new Error(`Expected 22 baseline groups before appending, got ${existingGroups.length}`);
  }
  const newListeningGroups = NEW_AUDIO_SPECS.map((s) => ({
    id: s.groupId,
    kind: 'listening',
    title: s.title,
    audioRef: s.id,
    transcript: s.transcript,
    questionIds: s.questionIds,
    atomic: true,
    ordered: true,
    unitIds: s.unitIds,
    topicIds: s.topicIds,
  }));
  const allGroups = [...existingGroups, ...newListeningGroups, ...NEW_READING_GROUPS];
  writeJson('data/groups.json', allGroups);

  // 3. Idempotently update data/questions/supplemental-v2.json (keep 29 original + 8 new dictations = 37)
  const newDictIds = new Set(NEW_AUDIO_SPECS.map((s) => s.dictation.id));
  const baseSupp = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions/supplemental-v2.json'), 'utf8'))
    .filter((q) => !newDictIds.has(q.id));
  if (baseSupp.length !== 29) {
    throw new Error(`Expected 29 base supplemental items, got ${baseSupp.length}`);
  }
  const newDictations = NEW_AUDIO_SPECS.map((s) => ({
    id: s.dictation.id,
    revision: 1,
    curriculumId: 'english6-term1',
    sourceId: 'v2-practice',
    sourceNumber: s.dictation.sourceNumber,
    skill: 'listening',
    kind: 'dictation',
    unitIds: s.unitIds,
    topicIds: s.topicIds,
    difficulty: s.dictation.difficulty,
    audioRef: s.id,
    transcript: s.transcript,
    prompt: s.dictation.prompt,
    answerSpec: {
      type: 'text',
      normalization: 'sentence-basic',
      accepted: s.dictation.accepted,
    },
    explanationVi: `${s.dictation.explanationVi} (Giọng đọc tổng hợp).`,
    maxPoints: 0.25,
    status: 'reviewed',
    examEligible: false,
    provenance: {
      origin: s.dictation.origin,
      locator: s.dictation.locator,
      note: `Dictation dựa trên audio tổng hợp ${s.dictation.locator}.`,
    },
  }));
  const allSupp = [...baseSupp, ...newDictations];
  writeJson('data/questions/supplemental-v2.json', allSupp);

  // 4. Update data/exams.json with all 6 fixed exams & difficulty badges
  const baseExams = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/exams.json'), 'utf8'));
  const t1 = baseExams.find((e) => e.id === 'fixed-test-1');
  const t2 = baseExams.find((e) => e.id === 'fixed-test-2');
  if (!t1 || !t2) throw new Error('Missing fixed-test-1 or fixed-test-2 in data/exams.json');

  const allExams = [
    {
      ...t1,
      difficultyTier: 'standard',
      difficultyLabel: 'Mức chuẩn',
      difficultyBadgeClass: 'green',
    },
    {
      ...t2,
      difficultyTier: 'standard',
      difficultyLabel: 'Mức chuẩn',
      difficultyBadgeClass: 'green',
    },
    {
      id: 'fixed-test-3',
      title: 'Practice Test 3',
      subtitle: 'Đề luyện tập số 3 · 40 câu · 60 phút · tăng nhẹ câu vận dụng & paraphrase',
      blueprintId: 'term1-40q-v1',
      version: 1,
      difficultyTier: 'plus10',
      difficultyLabel: 'Khá · +10% độ khó',
      difficultyBadgeClass: 'amber',
      orderedQuestionIds: mock03.map((q) => q.id),
      audioPolicy: 'unlimited',
      origin: 'v2-mock-test-3',
    },
    {
      id: 'fixed-test-4',
      title: 'Practice Test 4',
      subtitle: 'Đề luyện tập số 4 · 40 câu · 60 phút · bẫy ngữ pháp & từ vựng ngữ cảnh',
      blueprintId: 'term1-40q-v1',
      version: 1,
      difficultyTier: 'plus10',
      difficultyLabel: 'Khá · +10% độ khó',
      difficultyBadgeClass: 'amber',
      orderedQuestionIds: mock04.map((q) => q.id),
      audioPolicy: 'unlimited',
      origin: 'v2-mock-test-4',
    },
    {
      id: 'fixed-test-5',
      title: 'Practice Test 5',
      subtitle: 'Đề luyện tập số 5 · 40 câu · 60 phút · âm câm, câu ghép 2 dấu hiệu & suy luận',
      blueprintId: 'term1-40q-v1',
      version: 1,
      difficultyTier: 'plus20',
      difficultyLabel: 'Nâng cao · +20% độ khó',
      difficultyBadgeClass: 'red',
      orderedQuestionIds: mock05.map((q) => q.id),
      audioPolicy: 'unlimited',
      origin: 'v2-mock-test-5',
    },
    {
      id: 'fixed-test-6',
      title: 'Practice Test 6',
      subtitle: 'Đề luyện tập số 6 · 40 câu · 60 phút · tổng hợp vận dụng toàn diện Unit 1–6',
      blueprintId: 'term1-40q-v1',
      version: 1,
      difficultyTier: 'plus20',
      difficultyLabel: 'Nâng cao · +20% độ khó',
      difficultyBadgeClass: 'red',
      orderedQuestionIds: mock06.map((q) => q.id),
      audioPolicy: 'unlimited',
      origin: 'v2-mock-test-6',
    },
    {
      id: 'fixed-test-7',
      title: 'Practice Test 7',
      subtitle: 'Đề luyện tập số 7 · 40 câu · 60 phút · tương đương đề 3–4 (tăng nhẹ vận dụng & đổi lịch nghe)',
      blueprintId: 'term1-40q-v1',
      version: 1,
      difficultyTier: 'plus10',
      difficultyLabel: 'Khá · +10% độ khó',
      difficultyBadgeClass: 'amber',
      orderedQuestionIds: mock07.map((q) => q.id),
      audioPolicy: 'unlimited',
      origin: 'v2-mock-test-7',
    },
    {
      id: 'fixed-test-8',
      title: 'Practice Test 8',
      subtitle: 'Đề luyện tập số 8 · 40 câu · 60 phút · tương đương đề 3–4 (bẫy sở hữu cách, từ vựng & đọc hiểu)',
      blueprintId: 'term1-40q-v1',
      version: 1,
      difficultyTier: 'plus10',
      difficultyLabel: 'Khá · +10% độ khó',
      difficultyBadgeClass: 'amber',
      orderedQuestionIds: mock08.map((q) => q.id),
      audioPolicy: 'unlimited',
      origin: 'v2-mock-test-8',
    },
  ];
  writeJson('data/exams.json', allExams);

  // 5. Update data/manifest.json idempotently
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manifest.json'), 'utf8'));
  const newAudioIds = new Set(newAudioAssets.map((a) => a.id));
  const baselineAssets = manifest.assets.filter((a) => !newAudioIds.has(a.id));
  if (baselineAssets.length !== 8) {
    throw new Error(`Expected 8 baseline assets before appending, got ${baselineAssets.length}`);
  }

  manifest.contentVersion = '2.2.0';
  manifest.counts = {
    v1BaselineQuestions: 275,
    bySource: {
      school: 123,
      test1: 40,
      test2: 40,
      vocab: 63,
      extra: 9,
    },
    v2MockQuestions: 240,
    v2MocksBySource: {
      test3: 40,
      test4: 40,
      test5: 40,
      test6: 40,
      test7: 40,
      test8: 40,
    },
    supplementalV2Questions: allSupp.length,
    pendingExcludedQuestions: 10,
    groups: allGroups.length,
    words: 63,
    assets: baselineAssets.length + newAudioAssets.length,
  };
  manifest.files.questions = [
    './data/questions/school.json',
    './data/questions/mock01.json',
    './data/questions/mock02.json',
    './data/questions/mock03.json',
    './data/questions/mock04.json',
    './data/questions/mock05.json',
    './data/questions/mock06.json',
    './data/questions/mock07.json',
    './data/questions/mock08.json',
    './data/questions/vocabulary.json',
    './data/questions/extra.json',
    './data/questions/supplemental-v2.json',
  ];
  manifest.assets = [...baselineAssets, ...newAudioAssets];
  writeJson('data/manifest.json', manifest);

  console.log('Successfully generated Practice Tests 3–8 (240 MCQs, 12 MP3s, 24 groups, 12 dictations)!');
}

main();
