

export const STATUS_FILTERS = ["All", "Complete", "Pending", "Review"];

export const FINALIZATION_LIST = [
  { id: 1, testName: "Mock Test 01", username: "sanjay97", email: "sanjay@gmail.com", role: "Admin", date: "14 Oct 2026, 12:05 PM", status: "Review" },
  { id: 2, testName: "Mock Test 01", username: "mayjanjk41", email: "mayjanjk@gmail.com", role: "Super Admin", date: "08 Sep 2026, 07:54 AM", status: "Complete" },
  { id: 3, testName: "Mock Test 02", username: "anooprist350", email: "anoop.rist@gmail.com", role: "Operator", date: "02 Sep 2026, 10:49 AM", status: "Pending" },
  { id: 4, testName: "Mock Test 04", username: "sunita.jk146", email: "sunita.kumar@gmail.com", role: "Moderator", date: "30 Sep 2026, 05:42 PM", status: "Complete" },
  { id: 5, testName: "Mock Test 03", username: "neha.s22", email: "neha.sharma@gmail.com", role: "Operator", date: "29 Sep 2026, 11:18 AM", status: "Review" },
  { id: 6, testName: "Mock Test 05", username: "rahul.verma", email: "rahul.verma@gmail.com", role: "Admin", date: "27 Sep 2026, 03:30 PM", status: "Pending" },
  { id: 7, testName: "Mock Test 02", username: "priya09", email: "priya.nair@gmail.com", role: "Moderator", date: "25 Sep 2026, 09:12 AM", status: "Complete" },
  { id: 8, testName: "Mock Test 06", username: "vikas_k", email: "vikas.kapoor@gmail.com", role: "Operator", date: "22 Sep 2026, 01:47 PM", status: "Review" },
  { id: 9, testName: "Mock Test 03", username: "anjali.r", email: "anjali.rao@gmail.com", role: "Super Admin", date: "20 Sep 2026, 04:05 PM", status: "Complete" },
  { id: 10, testName: "Mock Test 07", username: "deepak77", email: "deepak.joshi@gmail.com", role: "Operator", date: "18 Sep 2026, 08:36 AM", status: "Pending" },
  { id: 11, testName: "Mock Test 04", username: "kiran.p", email: "kiran.patel@gmail.com", role: "Admin", date: "15 Sep 2026, 06:21 PM", status: "Review" },
  { id: 12, testName: "Mock Test 08", username: "manoj.t", email: "manoj.tiwari@gmail.com", role: "Moderator", date: "11 Sep 2026, 12:59 PM", status: "Complete" },
];



export const QUESTIONS_PER_SHEET = 60;
const TOTAL_SHEETS = 48;
const COMPLETED_SHEETS = 11;

// small deterministic "random" so the same sheet always looks the same
const rnd = (n) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

const makeSheet = (i) => {
  const done = i < COMPLETED_SHEETS;
  const answers = Array.from({ length: QUESTIONS_PER_SHEET }, (_, q) => ({ value: String(1 + Math.floor(rnd(i * 97 + q) * 4)), issue: null }));
  if (!done) {
    answers[11] = { value: "M", issue: "multiple" };
    if (i % 3 === 0) answers[26] = { value: "-", issue: "blank" };
  }
  return {
    id: i + 1,
    fileName: `SSC_Pro_Section A_${1200 + i}.jpg`,
    template: "SSC OMR Template",
    createdBy: "Operator ID 35476",
    scanTime: "11 Sep 2026, 04:17 PM",
    rollNumber: String(24790000 + i * 137 + 86),
    paperCode: String(21000 + i * 3),
    status: done ? "Complete" : "Pending",
    answers,
  };
};

/** The page opens on the first sheet that is not completed yet (sheet 12 here). */
export const getFinalizationTest = (id) => {
  const row = FINALIZATION_LIST.find((r) => String(r.id) === String(id));
  return {
    title: row ? row.testName : "Mock Test",
    templateName: "SSC OMR Template",
    sheets: Array.from({ length: TOTAL_SHEETS }, (_, i) => makeSheet(i)),
    startIndex: COMPLETED_SHEETS,
  };
};