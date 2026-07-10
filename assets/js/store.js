/* rk_kintai mock data layer — all state lives in localStorage, no backend. */

const RK = (() => {
  const KEYS = {
    session: "rk_kintai_session",
    employees: "rk_kintai_employees",
    records: "rk_kintai_records",
    requests: "rk_kintai_requests",
    seeded: "rk_kintai_seeded_v1",
  };

  const EMPLOYEES = [
    { id: "emp001", name: "山田 太郎", dept: "営業部", role: "employee" },
    { id: "emp002", name: "佐藤 花子", dept: "開発部", role: "employee" },
    { id: "emp003", name: "鈴木 一郎", dept: "開発部", role: "employee" },
    { id: "emp004", name: "高橋 美咲", dept: "人事部", role: "employee" },
    { id: "emp005", name: "田中 健", dept: "管理部", role: "admin" },
  ];

  function pad(n) { return String(n).padStart(2, "0"); }
  function dateKey(y, m, d) { return `${y}-${pad(m)}-${pad(d)}`; }
  function todayParts() {
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
  }
  function minutesToHM(mins) {
    if (mins == null || isNaN(mins)) return "-";
    const h = Math.floor(mins / 60);
    const m = Math.abs(mins % 60);
    return `${h}:${pad(m)}`;
  }
  function timeToMinutes(hhmm) {
    if (!hhmm) return null;
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  }

  // Simple seeded pseudo-random so the mock data is stable across reloads
  // until localStorage is cleared, but varies per employee/day.
  function seededRandom(seedStr) {
    let h = 0;
    for (let i = 0; i < seedStr.length; i++) {
      h = (h << 5) - h + seedStr.charCodeAt(i);
      h |= 0;
    }
    return () => {
      h = (h * 1103515245 + 12345) & 0x7fffffff;
      return (h % 1000) / 1000;
    };
  }

  function generateMonthRecords(empId, year, month) {
    const records = {};
    const daysInMonth = new Date(year, month, 0).getDate();
    const today = todayParts();
    const isCurrentMonth = year === today.y && month === today.m;
    const lastDay = isCurrentMonth ? today.d - 1 : daysInMonth;
    const rand = seededRandom(`${empId}-${year}-${month}`);

    for (let d = 1; d <= Math.max(lastDay, 0); d++) {
      const dow = new Date(year, month - 1, d).getDay();
      if (dow === 0 || dow === 6) continue; // weekends: no record

      const roll = rand();
      const key = dateKey(year, month, d);

      if (roll < 0.05) {
        records[key] = { status: "absence", clockIn: null, clockOut: null, breakMin: 0, note: "欠勤" };
        continue;
      }
      if (roll < 0.1) {
        records[key] = { status: "paid_leave", clockIn: null, clockOut: null, breakMin: 0, note: "有給休暇" };
        continue;
      }

      const startJitter = Math.floor(rand() * 20) - 5; // -5..14 min around 9:00
      const clockInMin = 9 * 60 + Math.max(startJitter, 0);
      const overtimeRoll = rand();
      const workMin = overtimeRoll > 0.75 ? 8 * 60 + 60 + Math.floor(rand() * 90) : 8 * 60 + Math.floor(rand() * 20);
      const breakMin = 60;
      const clockOutMin = clockInMin + workMin + breakMin;

      const toHHMM = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

      records[key] = {
        status: "normal",
        clockIn: toHHMM(clockInMin),
        clockOut: toHHMM(clockOutMin),
        breakMin,
        note: "",
      };
    }
    return records;
  }

  function seedIfNeeded() {
    if (localStorage.getItem(KEYS.seeded)) return;

    localStorage.setItem(KEYS.employees, JSON.stringify(EMPLOYEES));

    const today = todayParts();
    const allRecords = {};
    EMPLOYEES.forEach((emp) => {
      Object.assign(allRecords, prefixKeys(emp.id, generateMonthRecords(emp.id, today.y, today.m)));
      const prevMonth = today.m === 1 ? 12 : today.m - 1;
      const prevYear = today.m === 1 ? today.y - 1 : today.y;
      Object.assign(allRecords, prefixKeys(emp.id, generateMonthRecords(emp.id, prevYear, prevMonth)));
    });
    localStorage.setItem(KEYS.records, JSON.stringify(allRecords));

    const sampleRequests = [
      {
        id: "req001",
        empId: "emp002",
        empName: "佐藤 花子",
        type: "有給休暇",
        date: dateKey(today.y, today.m, Math.min(today.d + 3, 28)),
        endDate: null,
        hours: null,
        reason: "私用のため",
        status: "承認待ち",
        createdAt: new Date().toISOString(),
      },
      {
        id: "req002",
        empId: "emp003",
        empName: "鈴木 一郎",
        type: "残業申請",
        date: dateKey(today.y, today.m, Math.max(today.d - 1, 1)),
        endDate: null,
        hours: 2,
        reason: "リリース対応のため",
        status: "承認待ち",
        createdAt: new Date().toISOString(),
      },
      {
        id: "req003",
        empId: "emp001",
        empName: "山田 太郎",
        type: "半休",
        date: dateKey(today.y, today.m, Math.max(today.d - 4, 1)),
        endDate: null,
        hours: null,
        reason: "通院のため",
        status: "承認",
        createdAt: new Date().toISOString(),
      },
    ];
    localStorage.setItem(KEYS.requests, JSON.stringify(sampleRequests));
    localStorage.setItem(KEYS.seeded, "1");
  }

  function prefixKeys(empId, recordsForMonth) {
    const out = {};
    Object.entries(recordsForMonth).forEach(([date, val]) => {
      out[`${empId}:${date}`] = val;
    });
    return out;
  }

  function getEmployees() {
    return JSON.parse(localStorage.getItem(KEYS.employees) || "[]");
  }
  function getEmployee(empId) {
    return getEmployees().find((e) => e.id === empId) || null;
  }
  function getAllRecords() {
    return JSON.parse(localStorage.getItem(KEYS.records) || "{}");
  }
  function setAllRecords(records) {
    localStorage.setItem(KEYS.records, JSON.stringify(records));
  }
  function getRecord(empId, dateStr) {
    return getAllRecords()[`${empId}:${dateStr}`] || null;
  }
  function setRecord(empId, dateStr, record) {
    const all = getAllRecords();
    all[`${empId}:${dateStr}`] = record;
    setAllRecords(all);
  }
  function getMonthRecords(empId, year, month) {
    const all = getAllRecords();
    const prefix = `${empId}:${year}-${pad(month)}-`;
    const out = {};
    Object.entries(all).forEach(([k, v]) => {
      if (k.startsWith(prefix)) out[k.split(":")[1]] = v;
    });
    return out;
  }

  function getRequests() {
    return JSON.parse(localStorage.getItem(KEYS.requests) || "[]")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  function saveRequests(list) {
    localStorage.setItem(KEYS.requests, JSON.stringify(list));
  }
  function addRequest(req) {
    const list = getRequests();
    list.unshift({ id: `req${Date.now()}`, createdAt: new Date().toISOString(), status: "承認待ち", ...req });
    saveRequests(list);
  }
  function updateRequestStatus(id, status) {
    const list = getRequests().map((r) => (r.id === id ? { ...r, status } : r));
    saveRequests(list);
  }

  function getSession() {
    return JSON.parse(localStorage.getItem(KEYS.session) || "null");
  }
  function setSession(session) {
    localStorage.setItem(KEYS.session, JSON.stringify(session));
  }
  function clearSession() {
    localStorage.removeItem(KEYS.session);
  }

  return {
    KEYS,
    EMPLOYEES,
    pad,
    dateKey,
    todayParts,
    minutesToHM,
    timeToMinutes,
    seedIfNeeded,
    getEmployees,
    getEmployee,
    getRecord,
    setRecord,
    getMonthRecords,
    getRequests,
    addRequest,
    updateRequestStatus,
    getSession,
    setSession,
    clearSession,
  };
})();

RK.seedIfNeeded();
