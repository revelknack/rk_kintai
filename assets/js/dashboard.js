const session = RKUI.mountHeader();

if (session) {
  const clockTimeEl = document.getElementById("clock-time");
  const clockDateEl = document.getElementById("clock-date");
  const statusEl = document.getElementById("clock-status");
  const btnIn = document.getElementById("btn-in");
  const btnBreakStart = document.getElementById("btn-break-start");
  const btnBreakEnd = document.getElementById("btn-break-end");
  const btnOut = document.getElementById("btn-out");
  const logIn = document.getElementById("log-in");
  const logBreak = document.getElementById("log-break");
  const logOut = document.getElementById("log-out");

  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  function todayKey() {
    const t = RK.todayParts();
    return RK.dateKey(t.y, t.m, t.d);
  }

  function nowHHMM() {
    const d = new Date();
    return `${RK.pad(d.getHours())}:${RK.pad(d.getMinutes())}`;
  }

  function tickClock() {
    const d = new Date();
    clockTimeEl.textContent = `${RK.pad(d.getHours())}:${RK.pad(d.getMinutes())}:${RK.pad(d.getSeconds())}`;
    clockDateEl.textContent = `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 (${weekdays[d.getDay()]})`;
  }
  tickClock();
  setInterval(tickClock, 1000);

  function render() {
    const rec = RK.getRecord(session.employeeId, todayKey()) || {};

    logIn.textContent = rec.clockIn || "--:--";
    logBreak.textContent = rec.breakStart
      ? `${rec.breakStart} - ${rec.breakEnd || "--:--"}`
      : (rec.breakMin ? RK.minutesToHM(rec.breakMin) : "--:--");
    logOut.textContent = rec.clockOut || "--:--";

    let statusLabel = "未出勤";
    let statusClass = "badge neutral";
    if (rec.clockOut) { statusLabel = "退勤済み"; statusClass = "badge ok"; }
    else if (rec.breakStart && !rec.breakEnd) { statusLabel = "休憩中"; statusClass = "badge pending"; }
    else if (rec.clockIn) { statusLabel = "勤務中"; statusClass = "badge ok"; }
    statusEl.textContent = statusLabel;
    statusEl.className = statusClass;

    btnIn.disabled = !!rec.clockIn;
    btnBreakStart.disabled = !rec.clockIn || !!rec.breakStart || !!rec.clockOut;
    btnBreakEnd.disabled = !rec.breakStart || !!rec.breakEnd || !!rec.clockOut;
    btnOut.disabled = !rec.clockIn || !!rec.clockOut || (rec.breakStart && !rec.breakEnd);
  }

  function updateToday(patch) {
    const key = todayKey();
    const rec = RK.getRecord(session.employeeId, key) || {};
    RK.setRecord(session.employeeId, key, { ...rec, ...patch });
    render();
  }

  btnIn.addEventListener("click", () => updateToday({ clockIn: nowHHMM(), status: "working" }));
  btnBreakStart.addEventListener("click", () => updateToday({ breakStart: nowHHMM(), status: "break" }));
  btnBreakEnd.addEventListener("click", () => updateToday({ breakEnd: nowHHMM(), status: "working" }));
  btnOut.addEventListener("click", () => {
    const key = todayKey();
    const rec = RK.getRecord(session.employeeId, key) || {};
    const breakMin = rec.breakStart && rec.breakEnd
      ? RK.timeToMinutes(rec.breakEnd) - RK.timeToMinutes(rec.breakStart)
      : 60;
    RK.setRecord(session.employeeId, key, {
      status: "normal",
      clockIn: rec.clockIn,
      breakStart: rec.breakStart,
      breakEnd: rec.breakEnd,
      clockOut: nowHHMM(),
      breakMin: Math.max(breakMin, 0),
      note: "",
    });
    render();
  });

  render();
}
