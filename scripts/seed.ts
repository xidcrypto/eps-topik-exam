import { randomUUID } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { sql } from "drizzle-orm";
import { parseEnvironment } from "../src/lib/validation/env";
import { createDatabasePool } from "../src/server/db/connection";
import { DEFAULT_PACKAGE_CONFIG } from "../src/lib/package-config";
import {
  categories,
  options,
  packageQuestions,
  packages,
  questions,
  settings,
} from "../src/server/db/schema";

type SampleQuestion = {
  section: "reading" | "listening";
  category: string;
  prompt: string;
  passage?: string;
  explanation: string;
  choices: [string, string, string, string];
  correct: 1 | 2 | 3 | 4;
  /** Listening sample audio is intentionally absent and labeled in explanation. */
  audioPlaceholder?: boolean;
};

const sampleQuestions: SampleQuestion[] = [
  // Reading (20)
  { section: "reading", category: "기초 어휘", prompt: "다음 중 ‘학교’의 뜻으로 알맞은 것은?", explanation: "학교는 배움의 공간입니다.", choices: ["학교", "병원", "시장", "공항"], correct: 1 },
  { section: "reading", category: "기초 어휘", prompt: "‘물’과 관계가 가장 가까운 것은?", explanation: "물은 마실 수 있는 액체입니다.", choices: ["책", "컵", "신발", "모자"], correct: 2 },
  { section: "reading", category: "기초 어휘", prompt: "다음 중 사람이 사는 곳은?", explanation: "집은 사람이 생활하는 공간입니다.", choices: ["연필", "집", "버스", "우산"], correct: 2 },
  { section: "reading", category: "기초 어휘", prompt: "‘아침’의 반대말로 알맞은 것은?", explanation: "아침의 반대 시간대는 저녁입니다.", choices: ["점심", "저녁", "주말", "어제"], correct: 2 },
  { section: "reading", category: "기초 문법", prompt: "빈칸에 알맞은 조사는? 나___ 학생입니다.", explanation: "주어 뒤에는 조사 ‘는/은’이 옵니다.", choices: ["를", "는", "와", "로"], correct: 2 },
  { section: "reading", category: "기초 문법", prompt: "빈칸에 알맞은 말은? 사과___ 먹습니다.", explanation: "목적어 뒤에는 ‘을/를’이 옵니다.", choices: ["이", "가", "를", "에"], correct: 3 },
  { section: "reading", category: "기초 문법", prompt: "다음 중 높임 표현은?", explanation: "‘드리다’는 높임 표현입니다.", choices: ["주다", "드리다", "먹다", "가다"], correct: 2 },
  { section: "reading", category: "생활 회화", prompt: "가게에서 계산할 때 하는 말은?", explanation: "계산을 요청할 때 ‘계산해 주세요’를 씁니다.", choices: ["안녕하세요", "계산해 주세요", "안녕히 가세요", "반갑습니다"], correct: 2 },
  { section: "reading", category: "생활 회화", prompt: "길을 물을 때 알맞은 말은?", explanation: "길을 찾을 때 ‘어디에 있어요?’를 사용합니다.", choices: ["맛있어요", "어디에 있어요?", "잘 자요", "축하합니다"], correct: 2 },
  { section: "reading", category: "생활 회화", prompt: "전화할 때 먼저 하는 인사는?", explanation: "전화 인사로 ‘여보세요’를 씁니다.", choices: ["여보세요", "감사합니다", "죄송합니다", "괜찮아요"], correct: 1 },
  {
    section: "reading",
    category: "짧은 글 이해",
    prompt: "글의 내용과 같은 것은?",
    passage: "민수는 오늘 도서관에 갑니다. 책을 빌리고 조용히 공부합니다.",
    explanation: "민수는 도서관에서 책을 빌리고 공부합니다.",
    choices: ["민수는 집에 있습니다.", "민수는 도서관에 갑니다.", "민수는 운동을 합니다.", "민수는 여행을 갑니다."],
    correct: 2,
  },
  {
    section: "reading",
    category: "짧은 글 이해",
    prompt: "이 안내문의 목적은?",
    passage: "내일 오전 9시에 회의가 있습니다. 회의실 3번으로 와 주세요.",
    explanation: "안내문은 회의 시간과 장소를 알립니다.",
    choices: ["휴가 안내", "회의 안내", "식사 안내", "여행 안내"],
    correct: 2,
  },
  {
    section: "reading",
    category: "짧은 글 이해",
    prompt: "다음 글에서 수진이가 산 것은?",
    passage: "수진이는 시장에서 사과를 샀습니다. 아주 달았습니다.",
    explanation: "수진이는 사과를 샀습니다.",
    choices: ["배", "사과", "포도", "수박"],
    correct: 2,
  },
  { section: "reading", category: "숫자와 시간", prompt: "‘삼 시’는 몇 시입니까?", explanation: "삼 시는 3시입니다.", choices: ["1시", "2시", "3시", "4시"], correct: 3 },
  { section: "reading", category: "숫자와 시간", prompt: "일주일은 며칠입니까?", explanation: "일주일은 7일입니다.", choices: ["5일", "6일", "7일", "8일"], correct: 3 },
  { section: "reading", category: "직장 생활", prompt: "회사 출근 시간에 늦은 경우 하는 말은?", explanation: "늦었을 때 ‘죄송합니다’가 자연스럽습니다.", choices: ["축하합니다", "죄송합니다", "맛있어요", "반가워요"], correct: 2 },
  { section: "reading", category: "직장 생활", prompt: "서류 제출을 요청하는 말은?", explanation: "‘제출해 주세요’는 서류를 내라는 요청입니다.", choices: ["앉아 주세요", "제출해 주세요", "기다려 주세요", "읽어 주세요"], correct: 2 },
  { section: "reading", category: "표지판", prompt: "‘출입 금지’ 표지의 뜻은?", explanation: "출입 금지는 들어가면 안 된다는 뜻입니다.", choices: ["들어와 주세요", "들어가면 안 됩니다", "사진을 찍으세요", "문을 여세요"], correct: 2 },
  { section: "reading", category: "표지판", prompt: "‘비상구’는 무엇을 가리킵니까?", explanation: "비상구는 위급할 때 나가는 문입니다.", choices: ["화장실", "비상 출구", "매표소", "주차장"], correct: 2 },
  { section: "reading", category: "기초 어휘", prompt: "다음 중 계절이 아닌 것은?", explanation: "책상은 계절이 아닙니다.", choices: ["봄", "여름", "책상", "겨울"], correct: 3 },

  // Listening (20) — audio placeholder until real media is uploaded
  { section: "listening", category: "기초 듣기", prompt: "남자는 어디에 갑니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 남자는 병원에 갑니다. 실제 오디오는 관리자가 업로드하세요.", choices: ["학교", "병원", "공원", "은행"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "기초 듣기", prompt: "여자가 사고 싶은 것은? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 여자는 빵을 사고 싶어 합니다.", choices: ["빵", "우유", "커피", "주스"], correct: 1, audioPlaceholder: true },
  { section: "listening", category: "기초 듣기", prompt: "지금 몇 시입니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 지금은 두 시입니다.", choices: ["1시", "2시", "3시", "4시"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "기초 듣기", prompt: "두 사람의 관계는? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 두 사람은 동료입니다.", choices: ["가족", "동료", "손님", "의사"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "생활 듣기", prompt: "남자는 무엇을 주문합니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 남자는 비빔밥을 주문합니다.", choices: ["김밥", "비빔밥", "라면", "국수"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "생활 듣기", prompt: "여자는 어디로 갑니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 여자는 시장에 갑니다.", choices: ["학교", "시장", "공항", "역"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "생활 듣기", prompt: "날씨는 어떻습니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 비가 옵니다.", choices: ["맑다", "비가 온다", "눈이 온다", "바람이 없다"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "생활 듣기", prompt: "버스는 몇 번입니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 버스 번호는 7번입니다.", choices: ["5번", "6번", "7번", "8번"], correct: 3, audioPlaceholder: true },
  { section: "listening", category: "대화 이해", prompt: "여자가 부탁하는 것은? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 여자는 문을 닫아 달라고 합니다.", choices: ["창문을 열다", "문을 닫다", "불을 켜다", "자리를 옮기다"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "대화 이해", prompt: "남자의 기분은? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 남자는 기쁩니다.", choices: ["슬프다", "기쁘다", "화나다", "피곤하다"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "대화 이해", prompt: "약속 장소는 어디입니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 약속 장소는 카페입니다.", choices: ["카페", "도서관", "병원", "교실"], correct: 1, audioPlaceholder: true },
  { section: "listening", category: "대화 이해", prompt: "회의는 언제입니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 회의는 오후 3시입니다.", choices: ["오전 10시", "오후 1시", "오후 3시", "저녁 7시"], correct: 3, audioPlaceholder: true },
  { section: "listening", category: "안내 방송", prompt: "안내 방송의 내용은? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 엘리베이터 점검을 알립니다.", choices: ["엘리베이터 점검", "식당 메뉴", "날씨 예보", "영화 시간"], correct: 1, audioPlaceholder: true },
  { section: "listening", category: "안내 방송", prompt: "기차는 몇 번 홈에서 출발합니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 3번 홈에서 출발합니다.", choices: ["1번", "2번", "3번", "4번"], correct: 3, audioPlaceholder: true },
  { section: "listening", category: "안내 방송", prompt: "이 방송은 무엇을 요청합니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 안전벨트를 매 달라고 합니다.", choices: ["창문을 열다", "안전벨트를 매다", "사진을 찍다", "뛰어가다"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "직장 듣기", prompt: "상사가 요청한 일은? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 보고서를 제출하라고 합니다.", choices: ["청소하기", "보고서 제출", "회의 취소", "휴가 신청"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "직장 듣기", prompt: "퇴근 시간은? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 퇴근 시간은 6시입니다.", choices: ["5시", "6시", "7시", "8시"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "직장 듣기", prompt: "필요한 서류는? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 신분증이 필요합니다.", choices: ["사진", "신분증", "편지", "지도"], correct: 2, audioPlaceholder: true },
  { section: "listening", category: "기초 듣기", prompt: "여자는 몇 명입니까? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 여자는 세 명입니다.", choices: ["한 명", "두 명", "세 명", "네 명"], correct: 3, audioPlaceholder: true },
  { section: "listening", category: "기초 듣기", prompt: "남자의 취미는? (오디오 자리 표시)", explanation: "[오디오 자리 표시] 남자의 취미는 축구입니다.", choices: ["축구", "요리", "그림", "노래"], correct: 1, audioPlaceholder: true },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function ensureReadingSimulationPackage(db: any) {
  const readingTitle = "Paket Sampel Membaca (simulasi)";
  const existingReading = await db.select({ id: packages.id }).from(packages)
    .where(eq(packages.title, readingTitle))
    .limit(1);
  if (existingReading.length) return;

  const publishedReading = await db
    .select({ id: questions.id })
    .from(questions)
    .innerJoin(categories, eq(categories.id, questions.categoryId))
    .where(and(eq(categories.section, "reading"), eq(questions.status, "published")))
    .orderBy(asc(questions.createdAt))
    .limit(20);
  if (!publishedReading.length) return;

  const now = new Date();
  const readingPackageId = randomUUID();
  await db.insert(packages).values({
    id: readingPackageId,
    title: readingTitle,
    description:
      "20 soal membaca sampel untuk mode simulasi. Bukan soal resmi HRD Korea. Listening tidak disertakan sampai audio tersedia.",
    config: {
      ...DEFAULT_PACKAGE_CONFIG,
      sectionOrder: ["reading"],
    },
    status: "published",
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(packageQuestions).values(
    publishedReading.map((row: { id: string }, index: number) => ({
      packageId: readingPackageId,
      questionId: row.id,
      position: index + 1,
    })),
  );
  console.log(`Published reading simulation package seeded (${publishedReading.length} questions).`);
}

async function main() {
  const env = parseEnvironment(process.env);
  const pool = createDatabasePool(env.DATABASE_URL);
  try {
    const db = drizzle(pool);

    const { SETTINGS_DEFAULTS, settingsGroups } = await import("../src/lib/settings/schema");
    await db.insert(settings).values([
      { key: "site_name", value: SETTINGS_DEFAULTS.general.siteName },
      { key: "registration_open", value: SETTINGS_DEFAULTS.accounts.registrationOpen },
      ...settingsGroups.map((group) => ({ key: group, value: SETTINGS_DEFAULTS[group] })),
    ]).onDuplicateKeyUpdate({ set: { key: sql`${settings.key}` } });

    const existingSample = await db.select({ id: packages.id }).from(packages)
      .where(eq(packages.title, "Paket Sampel EPS-TOPIK (bukan soal resmi)"))
      .limit(1);

    if (!existingSample.length) {
      if (sampleQuestions.length !== 40) {
        throw new Error(`Expected 40 sample questions, got ${sampleQuestions.length}.`);
      }

      const now = new Date();
      const categoryIds = new Map<string, string>();
      const questionIds: string[] = [];

      await db.transaction(async (tx) => {
        for (const item of sampleQuestions) {
          const cacheKey = `${item.section}:${item.category}`;
          let categoryId = categoryIds.get(cacheKey);
          if (!categoryId) {
            categoryId = randomUUID();
            await tx.insert(categories).values({
              id: categoryId,
              name: item.category,
              section: item.section,
              createdAt: now,
            });
            categoryIds.set(cacheKey, categoryId);
          }

          const questionId = randomUUID();
          questionIds.push(questionId);
          await tx.insert(questions).values({
            id: questionId,
            categoryId,
            prompt: item.prompt,
            passage: item.passage ?? null,
            explanation: item.explanation,
            // Listening audio is a labeled placeholder until real files are uploaded.
            status: item.section === "listening" ? "draft" : "published",
            createdAt: now,
            updatedAt: now,
          });
          await tx.insert(options).values(item.choices.map((text, index) => ({
            id: randomUUID(),
            questionId,
            position: index + 1,
            text,
            isCorrect: item.correct === index + 1,
          })));
        }

        const packageId = randomUUID();
        await tx.insert(packages).values({
          id: packageId,
          title: "Paket Sampel EPS-TOPIK (bukan soal resmi)",
          description:
            "Paket contoh asli untuk uji coba platform. Bukan soal ujian resmi HRD Korea. Soal listening masih draf karena audio bertanda placeholder.",
          config: DEFAULT_PACKAGE_CONFIG,
          status: "draft",
          createdAt: now,
          updatedAt: now,
        });
        await tx.insert(packageQuestions).values(questionIds.map((questionId, index) => ({
          packageId,
          questionId,
          position: index + 1,
        })));
      });

      console.log("Full sample package seeded: 20 reading (published) + 20 listening (draft, audio placeholder).");
    } else {
      console.log("Full sample package already present; left unchanged.");
    }

    await ensureReadingSimulationPackage(db);
    console.log("Settings ensured.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Database seed failed.");
  process.exitCode = 1;
});
