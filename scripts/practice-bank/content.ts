export type AudioTurn = { voice: "female" | "male"; text: string };

export type ImageSpec =
  | { kind: "icon"; icon: string }
  | { kind: "sign"; title: string; lines: string[]; tone: "danger" | "info" | "ok" }
  | { kind: "table"; title: string; headers: string[]; rows: string[][] };

export type BankQuestion = {
  section: "reading" | "listening";
  category: string;
  prompt: string;
  passage?: string;
  explanation: string;
  choices: [string, string, string, string];
  correct: 1 | 2 | 3 | 4;
  image?: ImageSpec;
  audio?: AudioTurn[];
};

export type BankPackage = {
  title: string;
  description: string;
  questions: BankQuestion[];
};

type Choice = { choices: [string, string, string, string]; correct: 1 | 2 | 3 | 4 };

function place(correct: string, wrong: [string, string, string], slot: number): Choice {
  const items = [...wrong];
  items.splice(slot, 0, correct);
  return { choices: items as Choice["choices"], correct: (slot + 1) as Choice["correct"] };
}

const objects = [
  { icon: "helmet", word: "안전모", clue: "머리에 쓰는 보호 장비", gloss: "helm keselamatan" },
  { icon: "gloves", word: "장갑", clue: "손에 끼는 보호 장비", gloss: "sarung tangan" },
  { icon: "boots", word: "안전화", clue: "발에 신는 보호 장비", gloss: "sepatu keselamatan" },
  { icon: "mask", word: "마스크", clue: "입과 코를 가리는 것", gloss: "masker" },
  { icon: "vest", word: "안전조끼", clue: "옷 위에 입는 밝은 조끼", gloss: "rompi keselamatan" },
  { icon: "ear", word: "귀마개", clue: "귀를 보호하는 것", gloss: "penutup telinga" },
  { icon: "glasses", word: "보안경", clue: "눈을 보호하는 안경", gloss: "kacamata pelindung" },
  { icon: "extinguisher", word: "소화기", clue: "불을 끌 때 쓰는 빨간 통", gloss: "alat pemadam" },
  { icon: "aid", word: "구급상자", clue: "다쳤을 때 여는 상자", gloss: "kotak P3K" },
  { icon: "ladder", word: "사다리", clue: "높은 곳에 오를 때 쓰는 것", gloss: "tangga" },
  { icon: "hammer", word: "망치", clue: "못을 박을 때 쓰는 도구", gloss: "palu" },
  { icon: "box", word: "상자", clue: "물건을 담아 옮기는 것", gloss: "kardus" },
  { icon: "bus", word: "버스", clue: "여러 사람이 타는 큰 차", gloss: "bus" },
  { icon: "train", word: "기차", clue: "선로 위를 달리는 것", gloss: "kereta" },
  { icon: "rice", word: "밥", clue: "그릇에 담긴 식사", gloss: "nasi" },
  { icon: "fish", word: "생선", clue: "바다에서 잡은 음식", gloss: "ikan" },
  { icon: "apple", word: "사과", clue: "빨갛고 둥근 과일", gloss: "apel" },
  { icon: "water", word: "물", clue: "목이 마를 때 마시는 것", gloss: "air" },
  { icon: "clock", word: "시계", clue: "시간을 보는 것", gloss: "jam" },
  { icon: "phone", word: "전화기", clue: "사람에게 연락할 때 쓰는 것", gloss: "telepon" },
  { icon: "fire", word: "불", clue: "뜨겁고 빨간 위험", gloss: "api" },
  { icon: "exit", word: "비상구", clue: "위험할 때 나가는 문", gloss: "pintu darurat" },
  { icon: "nosmoke", word: "금연", clue: "담배를 피우면 안 되는 표시", gloss: "dilarang merokok" },
  { icon: "wet", word: "미끄럼 주의", clue: "바닥이 젖어 위험한 표시", gloss: "awas licin" },
] as const;

const grammars: Array<{ passage: string; prompt: string; correct: string; wrong: [string, string, string]; gloss: string }> = [
  { passage: "저는 공장에서 일을 ____.", prompt: "빈칸에 알맞은 것은?", correct: "합니다", wrong: ["합니까", "합시다", "하세요"], gloss: "Kalimat berita: 합니다." },
  { passage: "어제 친구를 ____.", prompt: "빈칸에 알맞은 것은?", correct: "만났습니다", wrong: ["만납니다", "만날 겁니다", "만나십시오"], gloss: "어제 membutuhkan bentuk lampau." },
  { passage: "일을 시작하기 ____ 안전모를 씁니다.", prompt: "빈칸에 알맞은 것은?", correct: "전에", wrong: ["에서", "을", "으로"], gloss: "시작하기 전에 = sebelum mulai." },
  { passage: "이것은 ____ 가방입니다.", prompt: "빈칸에 알맞은 것은?", correct: "제", wrong: ["저를", "제가", "저한테"], gloss: "제 가방 = tas saya." },
  { passage: "버스가 ____ 도착합니까?", prompt: "빈칸에 알맞은 것은?", correct: "언제", wrong: ["어디", "누구", "무엇"], gloss: "도착 시간 ditanya dengan 언제." },
  { passage: "식당이 은행 ____ 있습니다.", prompt: "빈칸에 알맞은 것은?", correct: "옆에", wrong: ["을", "으로", "이"], gloss: "옆에 있습니다 = ada di sebelah." },
  { passage: "모자를 ____ 나가세요.", prompt: "빈칸에 알맞은 것은?", correct: "쓰고", wrong: ["쓴", "씁니다", "쓰니까"], gloss: "쓰고 나가세요 = pakai lalu keluar." },
  { passage: "이 일은 ____ 쉽습니다.", prompt: "빈칸에 알맞은 것은?", correct: "매우", wrong: ["을", "에서", "에게"], gloss: "매우 쉽습니다 = sangat mudah." },
  { passage: "저는 고기를 ____ 않아요.", prompt: "빈칸에 알맞은 것은?", correct: "먹지", wrong: ["먹습니다", "먹어서", "먹는"], gloss: "먹지 않아요 = tidak makan." },
  { passage: "비가 오니까 우산을 ____.", prompt: "빈칸에 알맞은 것은?", correct: "쓰세요", wrong: ["썼습니다", "씁니까", "쓴"], gloss: "Perintah sopan: 쓰세요." },
  { passage: "회의는 3시 ____ 시작합니다.", prompt: "빈칸에 알맞은 것은?", correct: "에", wrong: ["을", "으로", "이"], gloss: "Waktu memakai 에." },
  { passage: "공장 ____ 버스로 갑니다.", prompt: "빈칸에 알맞은 것은?", correct: "에", wrong: ["을", "이", "도"], gloss: "Tempat tujuan 에 갑니다." },
  { passage: "이 기계는 ____ 만지지 마세요.", prompt: "빈칸에 알맞은 것은?", correct: "함부로", wrong: ["벌써", "아직", "아마"], gloss: "함부로 만지지 마세요 = jangan sentuh sembarangan." },
  { passage: "손이 더러우면 먼저 ____.", prompt: "빈칸에 알맞은 것은?", correct: "씻으세요", wrong: ["씻었습니다", "씻습니까", "씻은"], gloss: "Nasihat: 씻으세요." },
  { passage: "저는 한국어를 ____ 있습니다.", prompt: "빈칸에 알맞은 것은?", correct: "배우고", wrong: ["배운", "배웁니다", "배우자"], gloss: "배우고 있습니다 = sedang belajar." },
  { passage: "그 사람은 저 ____ 키가 큽니다.", prompt: "빈칸에 알맞은 것은?", correct: "보다", wrong: ["에서", "으로", "을"], gloss: "보다 = lebih daripada." },
  { passage: "약을 ____ 후에 쉬세요.", prompt: "빈칸에 알맞은 것은?", correct: "먹은", wrong: ["먹기", "먹으면", "먹어서"], gloss: "먹은 후에 = setelah minum obat." },
  { passage: "여기는 위험하니까 ____ 마세요.", prompt: "빈칸에 알맞은 것은?", correct: "들어가지", wrong: ["들어갑니다", "들어갈", "들어가서"], gloss: "들어가지 마세요 = jangan masuk." },
  { passage: "내일 ____ 쉽니다.", prompt: "빈칸에 알맞은 것은?", correct: "회사가", wrong: ["회사를", "회사에서", "회사로"], gloss: "Subjek 회사가 쉽니다." },
  { passage: "물을 너무 ____ 마시지 마세요.", prompt: "빈칸에 알맞은 것은?", correct: "빨리", wrong: ["를", "에", "으로"], gloss: "빨리 = terlalu cepat." },
  { passage: "이 상자는 저 상자 ____ 무겁습니다.", prompt: "빈칸에 알맞은 것은?", correct: "보다", wrong: ["하고", "에서", "에게"], gloss: "보다 무겁습니다 = lebih berat." },
  { passage: "안전화를 ____ 사람이 들어오세요.", prompt: "빈칸에 알맞은 것은?", correct: "신은", wrong: ["신고", "신습니다", "신어서"], gloss: "신은 사람 = orang yang memakai sepatu." },
  { passage: "저는 아침마다 커피를 ____.", prompt: "빈칸에 알맞은 것은?", correct: "마십니다", wrong: ["마셨습니까", "마십시다", "마시지"], gloss: "Kebiasaan: 마십니다." },
  { passage: "불이면 비상구 ____ 나가세요.", prompt: "빈칸에 알맞은 것은?", correct: "로", wrong: ["를", "가", "는"], gloss: "비상구로 = melalui pintu darurat." },
];

const dialogues: Array<{ line: string; correct: string; wrong: [string, string, string]; gloss: string }> = [
  { line: "지금 어디 가요?", correct: "공장에 가요.", wrong: ["세 시예요.", "안전모예요.", "네, 먹었어요."], gloss: "어디 → tempat." },
  { line: "점심 먹었어요?", correct: "네, 먹었어요.", wrong: ["버스로 가요.", "안전화예요.", "열두 시 방향이에요."], gloss: "먹었어요 ditanya dengan 네/아니요." },
  { line: "이 모자 써도 돼요?", correct: "네, 쓰세요.", wrong: ["병원에 있어요.", "두 개예요.", "어제 만났어요."], gloss: "Izin memakai: 쓰세요." },
  { line: "회의가 몇 시예요?", correct: "세 시예요.", wrong: ["사무실이에요.", "장갑이에요.", "네, 바빠요."], gloss: "몇 시 → waktu." },
  { line: "누구를 만나요?", correct: "팀장님을 만나요.", wrong: ["시장에서 사요.", "여섯 시예요.", "물을 마셔요."], gloss: "누구 → orang." },
  { line: "뭐 드릴까요?", correct: "물 한 잔 주세요.", wrong: ["회사에 다녀요.", "안전모를 써요.", "어제 쉬었어요."], gloss: "Pesanan: 주세요." },
  { line: "어디가 아파요?", correct: "허리가 아파요.", wrong: ["기차를 타요.", "세 명이에요.", "네, 닫았어요."], gloss: "아파요 → bagian tubuh." },
  { line: "오늘 쉬어요?", correct: "아니요, 일해요.", wrong: ["사과를 사요.", "오른쪽으로 가요.", "마스크예요."], gloss: "쉬어요 → ya/tidak kerja." },
  { line: "어떻게 가요?", correct: "버스로 가요.", wrong: ["친구예요.", "두 시예요.", "밥을 먹어요."], gloss: "어떻게 → cara." },
  { line: "이것 뭐예요?", correct: "소화기예요.", wrong: ["내일 쉬어요.", "왼쪽으로 가요.", "네, 추워요."], gloss: "뭐예요 → nama benda." },
  { line: "언제 퇴근해요?", correct: "여섯 시에 퇴근해요.", wrong: ["창고에 가요.", "장갑을 껴요.", "생선이에요."], gloss: "언제 → waktu pulang." },
  { line: "도와줄까요?", correct: "네, 상자를 옮겨 주세요.", wrong: ["시계를 봐요.", "병원에 있어요.", "아니요, 세 시예요."], gloss: "Tawaran bantuan → minta tolong." },
  { line: "이름 좀 말씀해 주세요.", correct: "저는 민수입니다.", wrong: ["열 시입니다.", "공장입니다.", "안전모입니다."], gloss: "이름 → nama." },
  { line: "예약하셨습니까?", correct: "네, 세 시로 했습니다.", wrong: ["물을 마십니다.", "사다리를 오릅니다.", "불이 났습니다."], gloss: "Reservasi → waktu janji." },
  { line: "어디가 사무실이에요?", correct: "2층입니다.", wrong: ["장갑입니다.", "어제입니다.", "다섯 개입니다."], gloss: "어디 → lokasi." },
  { line: "카드로 계산해도 됩니까?", correct: "네, 됩니다.", wrong: ["기차입니다.", "허리가 아픕니다.", "왼쪽입니다."], gloss: "Kartu boleh: 됩니다." },
  { line: "이 기계 켜도 돼요?", correct: "아니요, 교육 후에 켜세요.", wrong: ["사과입니다.", "두 명입니다.", "네, 배고파요."], gloss: "Mesin hanya setelah pelatihan." },
  { line: "쓰레기 어디에 버려요?", correct: "파란 통에 버리세요.", wrong: ["세 시에 버리세요.", "안전모를 버리세요.", "물을 마시세요."], gloss: "Tempat sampah: 파란 통." },
  { line: "오늘 날씨 어때요?", correct: "비가 와요.", wrong: ["공장이에요.", "망치예요.", "네 명이에요."], gloss: "날씨 → cuaca." },
  { line: "늦게 와서 죄송합니다.", correct: "괜찮습니다. 들어오세요.", wrong: ["소화기입니다.", "열두 시입니다.", "생선을 팝니다."], gloss: "Maaf terlambat → silakan masuk." },
  { line: "물 좀 마셔도 돼요?", correct: "네, 휴게실에서 마시세요.", wrong: ["버스를 타세요.", "불이 났습니다.", "두 개입니다."], gloss: "Minum air di ruang istirahat." },
  { line: "다음 버스 언제 와요?", correct: "십 분 후에 옵니다.", wrong: ["병원입니다.", "장갑입니다.", "네, 왔습니다."], gloss: "Kapan bus → 십 분 후." },
  { line: "이 길 막혔어요?", correct: "네, 오른쪽으로 가세요.", wrong: ["밥을 먹었어요.", "시계예요.", "세 명이에요."], gloss: "Jalan tertutup → belok kanan." },
  { line: "보고서 다 썼어요?", correct: "아직 쓰고 있어요.", wrong: ["비상구예요.", "여섯 시예요.", "네, 신었어요."], gloss: "아직 = belum selesai." },
];

const signs: Array<{ title: string; lines: string[]; tone: "danger" | "info" | "ok"; correct: string; wrong: [string, string, string]; gloss: string }> = [
  { title: "주의", lines: ["바닥이 미끄럽습니다", "뛰지 마세요"], tone: "danger", correct: "뛰지 말아야 합니다.", wrong: ["담배를 피워도 됩니다.", "신발을 벗어야 합니다.", "여기서 자도 됩니다."], gloss: "Lantai licin, jangan lari." },
  { title: "금연", lines: ["담배를 피우지 마세요"], tone: "danger", correct: "담배를 피우면 안 됩니다.", wrong: ["담배를 팔아야 합니다.", "물을 마시면 안 됩니다.", "모자를 써야 합니다."], gloss: "Dilarang merokok." },
  { title: "안전모", lines: ["작업 전 반드시 쓰세요"], tone: "danger", correct: "안전모를 써야 합니다.", wrong: ["안전모를 벗어야 합니다.", "모자를 집에 두세요.", "모자를 팔아야 합니다."], gloss: "Wajib memakai helm." },
  { title: "출입 금지", lines: ["관계자 외 출입 금지"], tone: "danger", correct: "들어가면 안 됩니다.", wrong: ["누구나 들어가도 됩니다.", "여기서 쉬어도 됩니다.", "문을 열어도 됩니다."], gloss: "Dilarang masuk." },
  { title: "비상구", lines: ["화재 시 이 문으로 나가세요"], tone: "ok", correct: "불이 나면 이 문으로 나갑니다.", wrong: ["이 문으로 들어가면 안 됩니다.", "이 문은 창고입니다.", "이 문은 항상 잠급니다."], gloss: "Saat kebakaran keluar lewat pintu ini." },
  { title: "소화기", lines: ["소화기는 여기에 있습니다"], tone: "info", correct: "소화기가 있는 곳입니다.", wrong: ["물을 마시는 곳입니다.", "쓰레기를 버리는 곳입니다.", "회의하는 곳입니다."], gloss: "Lokasi alat pemadam." },
  { title: "손 씻기", lines: ["식사 전에 손을 씻으세요"], tone: "info", correct: "먹기 전에 손을 씻어야 합니다.", wrong: ["먹은 후에만 씻습니다.", "손을 씻으면 안 됩니다.", "장갑을 끼고 먹습니다."], gloss: "Cuci tangan sebelum makan." },
  { title: "소음", lines: ["귀마개를 착용하세요"], tone: "danger", correct: "귀마개를 해야 합니다.", wrong: ["귀마개를 벗어야 합니다.", "음악을 켜야 합니다.", "창문을 열어야 합니다."], gloss: "Pakai penutup telinga." },
  { title: "안전화", lines: ["작업장에서는 안전화만"], tone: "danger", correct: "안전화를 신어야 합니다.", wrong: ["슬리퍼를 신어도 됩니다.", "맨발로 들어가도 됩니다.", "신발을 벗어야 합니다."], gloss: "Wajib sepatu keselamatan." },
  { title: "보호 장갑", lines: ["기계를 만지기 전에 끼세요"], tone: "danger", correct: "장갑을 끼고 기계를 만집니다.", wrong: ["맨손으로 만져도 됩니다.", "장갑을 벗고 일합니다.", "기계를 발로 켭니다."], gloss: "Pakai sarung tangan sebelum mesin." },
  { title: "휴식", lines: ["10:00 - 10:15", "휴게실"], tone: "info", correct: "휴식은 열 시부터입니다.", wrong: ["휴식은 아홉 시입니다.", "휴식은 열두 시입니다.", "오늘은 휴식이 없습니다."], gloss: "Istirahat pukul 10.00." },
  { title: "회의", lines: ["오늘 15:00", "2층 사무실"], tone: "info", correct: "회의는 세 시에 사무실입니다.", wrong: ["회의는 두 시입니다.", "회의는 휴게실입니다.", "오늘은 회의가 없습니다."], gloss: "Rapat pukul 15.00 di kantor." },
  { title: "휴무", lines: ["오늘은 쉽니다", "내일 다시 엽니다"], tone: "info", correct: "오늘은 쉬고 내일 엽니다.", wrong: ["오늘 하루 종일 일합니다.", "내일도 쉽니다.", "지금 바로 엽니다."], gloss: "Hari ini tutup, besok buka." },
  { title: "음료", lines: ["작업 중에는 마시지 마세요"], tone: "danger", correct: "일하면서 마시면 안 됩니다.", wrong: ["일하면서 마셔도 됩니다.", "물을 버려야 합니다.", "음료를 팔아야 합니다."], gloss: "Jangan minum saat bekerja." },
  { title: "서행", lines: ["천천히 지나가세요"], tone: "danger", correct: "천천히 가야 합니다.", wrong: ["빨리 달려도 됩니다.", "여기서 멈추면 안 됩니다.", "차를 세워도 됩니다."], gloss: "Jalan pelan." },
  { title: "리프트", lines: ["리프트 밑으로 가지 마세요"], tone: "danger", correct: "리프트 밑은 위험합니다.", wrong: ["리프트 밑에서 쉬세요.", "리프트 밑으로 들어가도 됩니다.", "리프트를 발로 멈추세요."], gloss: "Jangan berdiri di bawah lift." },
  { title: "분리수거", lines: ["쓰레기는 색 통에 버리세요"], tone: "ok", correct: "쓰레기는 통에 버립니다.", wrong: ["쓰레기는 바닥에 둡니다.", "쓰레기는 가져가면 안 됩니다.", "통을 열면 안 됩니다."], gloss: "Buang sampah di tempatnya." },
  { title: "방문객", lines: ["먼저 안내 데스크로 오세요"], tone: "info", correct: "안내 데스크로 먼저 갑니다.", wrong: ["바로 작업장으로 갑니다.", "데스크는 닫혀 있습니다.", "방문객은 올 수 없습니다."], gloss: "Tamu ke meja informasi dulu." },
];

const tables: Array<{ title: string; headers: string[]; rows: string[][]; correct: string; wrong: [string, string, string]; gloss: string; ask: string }> = [
  { title: "오늘 근무", headers: ["시간", "일"], rows: [["09:00", "아침 조회"], ["12:00", "점심"], ["18:00", "퇴근"]], ask: "점심은 몇 시입니까?", correct: "열두 시입니다.", wrong: ["아홉 시입니다.", "여섯 시입니다.", "열 시입니다."], gloss: "Makan siang pukul 12.00." },
  { title: "버스", headers: ["번호", "방향"], rows: [["1번", "공장"], ["2번", "기숙사"], ["3번", "시장"]], ask: "기숙사로 가는 버스는?", correct: "2번입니다.", wrong: ["1번입니다.", "3번입니다.", "4번입니다."], gloss: "Asrama naik bus 2." },
  { title: "가격", headers: ["음식", "값"], rows: [["김밥", "2,000원"], ["라면", "3,000원"], ["물", "1,000원"]], ask: "라면은 얼마입니까?", correct: "삼천 원입니다.", wrong: ["이천 원입니다.", "천 원입니다.", "사천 원입니다."], gloss: "Ramyeon 3.000 won." },
  { title: "교육", headers: ["날", "내용"], rows: [["월", "안전"], ["수", "기계"], ["금", "한국어"]], ask: "기계 교육은 언제입니까?", correct: "수요일입니다.", wrong: ["월요일입니다.", "금요일입니다.", "화요일입니다."], gloss: "Pelatihan mesin hari Rabu." },
  { title: "당직", headers: ["이름", "장소"], rows: [["민수", "창고"], ["지영", "정문"], ["하늘", "사무실"]], ask: "정문 당직은 누구입니까?", correct: "지영입니다.", wrong: ["민수입니다.", "하늘입니다.", "팀장입니다."], gloss: "Jaga gerbang: Jiyeong." },
  { title: "수확", headers: ["작물", "양"], rows: [["배추", "10상자"], ["무", "6상자"], ["파", "4상자"]], ask: "무는 몇 상자입니까?", correct: "여섯 상자입니다.", wrong: ["열 상자입니다.", "네 상자입니다.", "두 상자입니다."], gloss: "Lobak 6 kardus." },
];

const passages: Array<{ text: string; ask: string; correct: string; wrong: [string, string, string]; gloss: string }> = [
  { text: "민수는 공장에서 일합니다. 일을 시작하기 전에 안전모를 씁니다.", ask: "민수는 언제 안전모를 씁니까?", correct: "일을 시작하기 전에 씁니다.", wrong: ["일을 끝낸 후에 씁니다.", "집에 가서 씁니다.", "점심 후에만 씁니다."], gloss: "Helm dipakai sebelum kerja." },
  { text: "지영 씨는 기숙사에서 삽니다. 아침에는 버스로 공장에 갑니다.", ask: "지영 씨는 어떻게 공장에 갑니까?", correct: "버스로 갑니다.", wrong: ["걸어서 갑니다.", "기차로 갑니다.", "집에 있습니다."], gloss: "Naik bus ke pabrik." },
  { text: "오늘은 비가 옵니다. 바닥이 미끄러우니까 천천히 걸어야 합니다.", ask: "왜 천천히 걸어야 합니까?", correct: "바닥이 미끄럽기 때문입니다.", wrong: ["회의가 없기 때문입니다.", "버스가 없기 때문입니다.", "밥을 먹었기 때문입니다."], gloss: "Jalan pelan karena licin." },
  { text: "하늘 씨는 손을 다쳤습니다. 구급상자를 열고 팀장에게 말했습니다.", ask: "하늘 씨는 무엇을 했습니까?", correct: "다친 뒤 팀장에게 말했습니다.", wrong: ["계속 기계를 켰습니다.", "집에 바로 갔습니다.", "약을 버리지 않았습니다."], gloss: "Setelah cedera, lapor atasan." },
  { text: "식당은 12시에 엽니다. 일을 하는 동안에는 음식을 먹지 않습니다.", ask: "언제 식당이 엽니까?", correct: "열두 시에 엽니다.", wrong: ["아홉 시에 엽니다.", "일을 하면서 엽니다.", "오늘 열지 않습니다."], gloss: "Kantin buka pukul 12." },
  { text: "이 농장에서는 배추를 팝니다. 손님은 오전에 많이 옵니다.", ask: "무엇을 팝니까?", correct: "배추를 팝니다.", wrong: ["생선을 팝니다.", "버스를 팝니다.", "안전모를 팝니다."], gloss: "Menjual sawi." },
  { text: "건설 현장에서는 안전화를 신습니다. 슬리퍼는 신을 수 없습니다.", ask: "무엇을 신을 수 없습니까?", correct: "슬리퍼는 신을 수 없습니다.", wrong: ["안전화는 신을 수 없습니다.", "양말은 신을 수 없습니다.", "장갑은 낄 수 없습니다."], gloss: "Sandal tidak boleh." },
  { text: "수지는 한국어를 배우고 있습니다. 저녁에 한 시간 공부합니다.", ask: "수지는 언제 공부합니까?", correct: "저녁에 공부합니다.", wrong: ["아침에만 공부합니다.", "공부하지 않습니다.", "회사에서 하루 종일 공부합니다."], gloss: "Belajar bahasa Korea sore hari." },
  { text: "창고 문이 열렸습니다. 관계자가 아니면 들어가면 안 됩니다.", ask: "누가 들어갈 수 있습니까?", correct: "관계자만 들어갈 수 있습니다.", wrong: ["누구나 들어갈 수 있습니다.", "손님만 들어갈 수 있습니다.", "문을 닫으면 들어갑니다."], gloss: "Hanya petugas yang boleh masuk." },
  { text: "어제는 회의가 세 시에 있었습니다. 오늘은 회의가 없습니다.", ask: "어제 회의는 몇 시였습니까?", correct: "세 시였습니다.", wrong: ["오늘 세 시입니다.", "어제 회의가 없었습니다.", "여섯 시였습니다."], gloss: "Rapat kemarin pukul 3." },
  { text: "배를 탄 사람들은 구명조끼를 입습니다. 물가에서 뛰지 않습니다.", ask: "배에서 무엇을 입습니까?", correct: "구명조끼를 입습니다.", wrong: ["안전모를 벗습니다.", "슬리퍼만 신습니다.", "아무것도 입지 않습니다."], gloss: "Di kapal pakai rompi pelampung." },
  { text: "시장에서 생선을 샀습니다. 집에 가서 바로 냉장고에 넣었습니다.", ask: "생선을 어디에 넣었습니까?", correct: "냉장고에 넣었습니다.", wrong: ["바닥에 두었습니다.", "버스에 두었습니다.", "창밖에 두었습니다."], gloss: "Ikan dimasukkan ke kulkas." },
  { text: "새 직원은 먼저 안전 교육을 받습니다. 교육을 받기 전에 기계를 켜면 안 됩니다.", ask: "기계를 언제 켜면 안 됩니까?", correct: "교육 전에 켜면 안 됩니다.", wrong: ["교육 후에 켜면 안 됩니다.", "아침에 켜면 안 됩니다.", "팀장이 켜면 안 됩니다."], gloss: "Jangan nyalakan mesin sebelum pelatihan." },
  { text: "기숙사 식당은 아침 7시에 엽니다. 지각하면 밥을 못 먹을 수 있습니다.", ask: "식당은 몇 시에 엽니까?", correct: "일곱 시에 엽니다.", wrong: ["여덟 시에 엽니다.", "열 시에 엽니다.", "열두 시에 엽니다."], gloss: "Kantin asrama buka pukul 7." },
  { text: "농장 일은 날씨를 봅니다. 비가 많이 오면 밖에서 일하지 않습니다.", ask: "비가 많이 오면 어떻게 합니까?", correct: "밖에서 일하지 않습니다.", wrong: ["더 빨리 일합니다.", "지붕 위에서 일합니다.", "기계를 밖에 둡니다."], gloss: "Hujan deras, tidak kerja di luar." },
  { text: "공사장의 사다리는 흔들립니다. 두 사람이 함께 잡고 오릅니다.", ask: "사다리는 어떻게 오릅니까?", correct: "두 사람이 잡고 오릅니다.", wrong: ["혼자 뛰어 오릅니다.", "사다리를 쓰지 않습니다.", "안전화 없이 오릅니다."], gloss: "Naik tangga dipegang dua orang." },
  { text: "사무실 전화는 2층에 있습니다. 방문객은 1층 안내에서 기다립니다.", ask: "방문객은 어디에서 기다립니까?", correct: "1층 안내에서 기다립니다.", wrong: ["2층 전화 옆에서 기다립니다.", "창고에서 기다립니다.", "밖에서 일합니다."], gloss: "Tamu menunggu di informasi lantai 1." },
  { text: "이 공장은 금요일에 한국어 수업이 있습니다. 참여는 자유입니다.", ask: "한국어 수업은 언제 있습니까?", correct: "금요일에 있습니다.", wrong: ["매일 있습니다.", "수업이 없습니다.", "월요일에만 있습니다."], gloss: "Kelas bahasa Korea hari Jumat." },
  { text: "어부들은 새벽에 나갑니다. 날씨가 나쁘면 배를 타지 않습니다.", ask: "날씨가 나쁘면 어떻게 합니까?", correct: "배를 타지 않습니다.", wrong: ["더 멀리 나갑니다.", "밤에도 수영합니다.", "그물을 배에 두지 않습니다."], gloss: "Cuaca buruk, tidak berlayar." },
  { text: "휴게실에서만 물을 마실 수 있습니다. 작업장에서는 컵을 두면 안 됩니다.", ask: "물은 어디에서 마십니까?", correct: "휴게실에서 마십니다.", wrong: ["작업장에서 마십니다.", "기계 위에서 마십니다.", "어디에서도 못 마십니다."], gloss: "Minum air hanya di ruang istirahat." },
  { text: "팀장은 매주 월요일에 안전 회의를 합니다. 빠진 사람은 나중에 내용을 듣습니다.", ask: "안전 회의는 언제 합니까?", correct: "매주 월요일에 합니다.", wrong: ["매일 합니다.", "금요일에만 합니다.", "회의가 없습니다."], gloss: "Rapat keselamatan setiap Senin." },
  { text: "상자를 들 때는 무릎을 굽힙니다. 허리만 숙이면 다칠 수 있습니다.", ask: "상자를 어떻게 듭니까?", correct: "무릎을 굽히고 듭니다.", wrong: ["허리만 숙여 듭니다.", "발로 밉니다.", "사다리 위에 두고 듭니다."], gloss: "Angkat dengan lutut ditekuk." },
  { text: "병원은 정문 옆에 있습니다. 아프면 먼저 팀장에게 말하고 갑니다.", ask: "아프면 먼저 누구에게 말합니까?", correct: "팀장에게 말합니다.", wrong: ["바로 집에 갑니다.", "아무에게도 말하지 않습니다.", "손님에게 말합니다."], gloss: "Sakit, lapor atasan dulu." },
  { text: "이 표지판은 연습용입니다. 실제 현장 표지와 다를 수 있습니다.", ask: "이 글의 내용으로 알맞은 것은?", correct: "연습용 표지판이라는 말입니다.", wrong: ["공식 시험 문제라는 말입니다.", "표지판을 버려도 된다는 말입니다.", "병원 위치만 알려 줍니다."], gloss: "Teks ini hanya latihan." },
];

const announcements: Array<{ script: string; ask: string; correct: string; wrong: [string, string, string]; gloss: string }> = [
  { script: "안내 말씀 드립니다. 2번 출입구로 나가 주십시오.", ask: "어디로 나가라는 안내입니까?", correct: "2번 출입구입니다.", wrong: ["1번 출입구입니다.", "3번 출입구입니다.", "4번 출입구입니다."], gloss: "Keluar lewat pintu 2." },
  { script: "안전모를 쓰지 않은 분은 작업장에 들어갈 수 없습니다.", ask: "무엇에 대한 안내입니까?", correct: "안전모를 써야 들어갈 수 있습니다.", wrong: ["안전모를 벗어야 합니다.", "작업장이 닫혔습니다.", "모자를 집에 두세요."], gloss: "Tanpa helm tidak boleh masuk." },
  { script: "점심시간은 열두 시부터 한 시까지입니다.", ask: "점심은 언제까지입니까?", correct: "한 시까지입니다.", wrong: ["열두 시까지입니다.", "두 시까지입니다.", "세 시까지입니다."], gloss: "Istirahat makan sampai pukul 1." },
  { script: "비가 오니 바닥이 미끄럽습니다. 뛰지 마십시오.", ask: "왜 뛰지 말라고 합니까?", correct: "바닥이 미끄럽기 때문입니다.", wrong: ["회의가 있기 때문입니다.", "버스가 없기 때문입니다.", "불이 나기 때문입니다."], gloss: "Jangan lari karena licin." },
  { script: "분실물은 1층 안내 데스크로 가져다 주십시오.", ask: "분실물은 어디에 둡니까?", correct: "1층 안내 데스크입니다.", wrong: ["2층 사무실입니다.", "창고입니다.", "휴게실입니다."], gloss: "Barang hilang ke informasi lantai 1." },
  { script: "오늘 기계 교육은 오후 세 시에 시작합니다.", ask: "교육은 몇 시입니까?", correct: "세 시입니다.", wrong: ["두 시입니다.", "네 시입니다.", "다섯 시입니다."], gloss: "Pelatihan pukul 3 sore." },
  { script: "기숙사 식당은 아침 일곱 시에 엽니다.", ask: "식당은 몇 시에 엽니까?", correct: "일곱 시입니다.", wrong: ["여섯 시입니다.", "여덟 시입니다.", "아홉 시입니다."], gloss: "Kantin buka pukul 7." },
  { script: "화재 시에는 엘리베이터를 타지 말고 계단으로 나가십시오.", ask: "불이 나면 무엇을 타면 안 됩니까?", correct: "엘리베이터입니다.", wrong: ["계단입니다.", "비상구입니다.", "안전화입니다."], gloss: "Kebakaran: jangan naik lift." },
  { script: "오늘 2번 버스는 십 분 늦습니다.", ask: "무슨 버스가 늦습니까?", correct: "2번 버스입니다.", wrong: ["1번 버스입니다.", "3번 버스입니다.", "기차입니다."], gloss: "Bus 2 terlambat 10 menit." },
  { script: "작업이 끝나면 도구를 제자리에 두십시오.", ask: "일이 끝나면 무엇을 합니까?", correct: "도구를 제자리에 둡니다.", wrong: ["도구를 가져갑니다.", "도구를 버립니다.", "도구를 숨깁니다."], gloss: "Kembalikan alat ke tempatnya." },
  { script: "방문객은 사진을 찍을 수 없습니다.", ask: "방문객은 무엇을 할 수 없습니까?", correct: "사진을 찍을 수 없습니다.", wrong: ["안내 데스크에 갈 수 없습니다.", "안전모를 쓸 수 없습니다.", "이름을 말할 수 없습니다."], gloss: "Tamu tidak boleh foto." },
  { script: "물품 창고는 오후 다섯 시에 닫습니다.", ask: "창고는 몇 시에 닫습니까?", correct: "다섯 시입니다.", wrong: ["네 시입니다.", "여섯 시입니다.", "세 시입니다."], gloss: "Gudang tutup pukul 5." },
  { script: "손을 다치면 일을 멈추고 팀장에게 알리십시오.", ask: "손을 다치면 어떻게 합니까?", correct: "일을 멈추고 팀장에게 알립니다.", wrong: ["계속 일합니다.", "집에 바로 갑니다.", "아무에게도 말하지 않습니다."], gloss: "Cedera: berhenti dan lapor." },
  { script: "오늘 한국어 수업은 휴게실에서 합니다.", ask: "수업은 어디에서 합니까?", correct: "휴게실입니다.", wrong: ["창고입니다.", "정문입니다.", "버스 안입니다."], gloss: "Kelas di ruang istirahat." },
  { script: "농장 입구에서 장화를 씻고 들어가십시오.", ask: "들어가기 전에 무엇을 합니까?", correct: "장화를 씻습니다.", wrong: ["장화를 버립니다.", "모자를 팝니다.", "바로 들어갑니다."], gloss: "Cuci sepatu bot sebelum masuk." },
  { script: "생선은 받은 뒤 바로 냉장고에 넣으십시오.", ask: "생선은 어디에 넣습니까?", correct: "냉장고입니다.", wrong: ["바닥에 둡니다.", "버스에 둡니다.", "밖에 둡니다."], gloss: "Ikan langsung ke kulkas." },
  { script: "사다리 작업은 두 사람이 함께 하십시오.", ask: "사다리 작업은 몇 사람이 합니까?", correct: "두 사람입니다.", wrong: ["한 사람입니다.", "세 사람입니다.", "네 사람입니다."], gloss: "Kerja tangga berdua." },
  { script: "카드 결제는 1층 매점에서만 됩니다.", ask: "카드는 어디에서 씁니까?", correct: "1층 매점입니다.", wrong: ["2층 사무실입니다.", "창고입니다.", "버스 안입니다."], gloss: "Kartu hanya di kios lantai 1." },
  { script: "내일 아침 조례는 여덟 시입니다. 늦지 마십시오.", ask: "조례는 몇 시입니까?", correct: "여덟 시입니다.", wrong: ["일곱 시입니다.", "아홉 시입니다.", "열 시입니다."], gloss: "Apel pagi pukul 8." },
  { script: "귀마개 없이 소음 작업장에 들어가지 마십시오.", ask: "무엇 없이 들어가면 안 됩니까?", correct: "귀마개입니다.", wrong: ["시계입니다.", "전화기입니다.", "사과입니다."], gloss: "Tanpa penutup telinga dilarang masuk." },
  { script: "오늘 당직은 지영 씨가 정문에서 합니다.", ask: "당직은 누구입니까?", correct: "지영 씨입니다.", wrong: ["민수 씨입니다.", "하늘 씨입니다.", "손님입니다."], gloss: "Jaga gerbang: Jiyeong." },
  { script: "분리수거 통은 휴게실 옆에 있습니다.", ask: "쓰레기 통은 어디에 있습니까?", correct: "휴게실 옆입니다.", wrong: ["정문 앞입니다.", "2층 사무실입니다.", "버스 안입니다."], gloss: "Tempat sampah di samping ruang istirahat." },
  { script: "바람이 강하면 지붕 작업을 멈추십시오.", ask: "언제 지붕 작업을 멈춥니까?", correct: "바람이 강할 때입니다.", wrong: ["비가 그칠 때입니다.", "점심시간입니다.", "손님이 올 때입니다."], gloss: "Angin kencang, hentikan kerja atap." },
  { script: "이 안내는 연습용입니다. 실제 방송이 아닙니다.", ask: "이 안내의 내용으로 알맞은 것은?", correct: "연습용 안내입니다.", wrong: ["공식 시험 방송입니다.", "오늘 공장이 닫힌다는 안내입니다.", "병원을 예약하라는 안내입니다."], gloss: "Pengumuman ini hanya latihan." },
];

const times = ["여덟 시", "아홉 시", "열 시", "열한 시", "열두 시", "한 시", "두 시", "세 시", "네 시", "다섯 시", "여섯 시", "일곱 시"] as const;
const events = [
  { noun: "회의", particle: "는", ask: "회의는 몇 시입니까?" },
  { noun: "출근", particle: "은", ask: "출근은 몇 시입니까?" },
  { noun: "점심", particle: "은", ask: "점심은 몇 시입니까?" },
  { noun: "퇴근", particle: "은", ask: "퇴근은 몇 시입니까?" },
  { noun: "교육", particle: "은", ask: "교육은 몇 시입니까?" },
  { noun: "휴식", particle: "은", ask: "휴식은 몇 시입니까?" },
] as const;
const places = ["병원", "공장", "시장", "기숙사", "식당", "사무실", "창고", "휴게실", "정문", "매점", "농장", "부두"] as const;

const themes = [
  "Sehari-hari",
  "Pabrik",
  "Pertanian",
  "Konstruksi",
  "Transportasi",
  "Keselamatan",
] as const;

function otherWords(index: number) {
  const wrong = [1, 2, 3].map((step) => objects[(index + step) % objects.length]!.word);
  return wrong as [string, string, string];
}

function otherTimes(index: number) {
  return [1, 2, 3].map((step) => times[(index + step) % times.length]!) as [string, string, string];
}

function otherPlaces(index: number) {
  return [1, 2, 3].map((step) => places[(index + step) % places.length]!) as [string, string, string];
}

function readingQuestion(partial: Omit<BankQuestion, "section">): BankQuestion {
  return { section: "reading", ...partial };
}

function listeningQuestion(partial: Omit<BankQuestion, "section">): BankQuestion {
  return { section: "listening", ...partial };
}

export function buildPracticeBank(): BankPackage[] {
  return themes.map((theme, packageIndex) => {
    const questions: BankQuestion[] = [];
    const slot = (offset: number) => (packageIndex + offset) % 4;

    for (let n = 0; n < 4; n += 1) {
      const index = packageIndex * 4 + n;
      const item = objects[index]!;
      const choice = place(item.word, otherWords(index), slot(n));
      questions.push(readingQuestion({
        category: "그림 어휘",
        prompt: "그림을 보고 알맞은 단어를 고르십시오.",
        explanation: `Gambar ini ${item.gloss} (${item.word}). Soal latihan asli, bukan soal resmi.`,
        image: { kind: "icon", icon: item.icon },
        ...choice,
      }));
    }

    for (let n = 0; n < 4; n += 1) {
      const item = grammars[packageIndex * 4 + n]!;
      const choice = place(item.correct, item.wrong, slot(n + 1));
      questions.push(readingQuestion({
        category: "어휘 문법",
        prompt: item.prompt,
        passage: item.passage,
        explanation: item.gloss,
        ...choice,
      }));
    }

    for (let n = 0; n < 4; n += 1) {
      const item = dialogues[packageIndex * 4 + n]!;
      const choice = place(item.correct, item.wrong, slot(n + 2));
      questions.push(readingQuestion({
        category: "대화 읽기",
        prompt: "이어질 말로 알맞은 것은?",
        passage: `가: ${item.line}\n나: ________`,
        explanation: item.gloss,
        ...choice,
      }));
    }

    for (let n = 0; n < 3; n += 1) {
      const item = signs[packageIndex * 3 + n]!;
      const choice = place(item.correct, item.wrong, slot(n));
      questions.push(readingQuestion({
        category: "안내문",
        prompt: "안내문의 내용으로 알맞은 것은?",
        explanation: item.gloss,
        image: { kind: "sign", title: item.title, lines: [...item.lines], tone: item.tone },
        ...choice,
      }));
    }

    const table = tables[packageIndex]!;
    questions.push(readingQuestion({
      category: "안내문",
      prompt: table.ask,
      explanation: table.gloss,
      image: { kind: "table", title: table.title, headers: table.headers, rows: table.rows },
      ...place(table.correct, table.wrong, slot(3)),
    }));

    for (let n = 0; n < 4; n += 1) {
      const item = passages[packageIndex * 4 + n]!;
      const choice = place(item.correct, item.wrong, slot(n + 1));
      questions.push(readingQuestion({
        category: "내용 이해",
        prompt: item.ask,
        passage: item.text,
        explanation: item.gloss,
        ...choice,
      }));
    }

    for (let n = 0; n < 4; n += 1) {
      const index = packageIndex * 4 + n;
      const event = events[index % events.length]!;
      const time = times[index % times.length]!;
      const choice = place(time, otherTimes(index), slot(n));
      questions.push(listeningQuestion({
        category: "숫자 듣기",
        prompt: event.ask,
        explanation: `${event.noun} pada pukul ${time}.`,
        audio: [{ voice: n % 2 === 0 ? "female" : "male", text: `오늘 ${event.noun}${event.particle} ${time}입니다.` }],
        ...choice,
      }));
    }

    for (let n = 0; n < 4; n += 1) {
      const index = (packageIndex * 4 + n + 8) % objects.length;
      const item = objects[index]!;
      const choice = place(item.word, otherWords(index), slot(n + 1));
      questions.push(listeningQuestion({
        category: "그림 듣기",
        prompt: "그림과 들은 내용으로 알맞은 단어는?",
        explanation: `Audio memberi petunjuk tanpa menyebut nama. Jawabannya ${item.word} (${item.gloss}).`,
        image: { kind: "icon", icon: item.icon },
        audio: [
          { voice: "female", text: "그림을 보세요." },
          { voice: "male", text: `${item.clue}입니다. 무엇입니까?` },
        ],
        ...choice,
      }));
    }

    for (let n = 0; n < 4; n += 1) {
      const item = dialogues[(packageIndex * 4 + n + 12) % dialogues.length]!;
      const choice = place(item.correct, item.wrong, slot(n + 2));
      questions.push(listeningQuestion({
        category: "대화 듣기",
        prompt: "이어서 할 말로 알맞은 것은?",
        explanation: item.gloss,
        audio: [{ voice: n % 2 === 0 ? "female" : "male", text: item.line }],
        ...choice,
      }));
    }

    for (let n = 0; n < 4; n += 1) {
      const index = packageIndex * 4 + n + 3;
      const placeName = places[index % places.length]!;
      const time = times[(index + 3) % times.length]!;
      const askPlace = n % 2 === 0;
      const choice = askPlace
        ? place(placeName, otherPlaces(index), slot(n))
        : place(time, otherTimes(index + 1), slot(n));
      questions.push(listeningQuestion({
        category: "대화 이해",
        prompt: askPlace ? "남자는 어디에 갑니까?" : "몇 시에 만납니까?",
        explanation: askPlace ? `Pria pergi ke ${placeName}.` : `Janji pada ${time}.`,
        audio: [
          { voice: "female", text: "어디에 가요? 몇 시에 만나요?" },
          { voice: "male", text: `${placeName}에 갑니다. ${time}에 만납니다.` },
        ],
        ...choice,
      }));
    }

    for (let n = 0; n < 4; n += 1) {
      const item = announcements[packageIndex * 4 + n]!;
      const choice = place(item.correct, item.wrong, slot(n + 3));
      questions.push(listeningQuestion({
        category: "안내 방송",
        prompt: item.ask,
        explanation: item.gloss,
        audio: [{ voice: "female", text: item.script }],
        ...choice,
      }));
    }

    const reading = questions.filter((question) => question.section === "reading");
    const listening = questions.filter((question) => question.section === "listening");
    if (reading.length !== 20 || listening.length !== 20) {
      throw new Error(`${theme}: expected 20+20, got ${reading.length}+${listening.length}.`);
    }

    return {
      title: `Paket Latihan ${packageIndex + 1} · ${theme} (soal asli)`,
      description:
        "Soal latihan asli, bukan soal resmi HRD Korea. Saat mulai, urutan diacak di dalam bagian: nomor 1–20 membaca, 21–40 mendengar. Ada soal gambar di membaca dan mendengar. Audio mendengar dibuat untuk latihan ini.",
      questions: [...reading, ...listening],
    };
  });
}
