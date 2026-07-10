const session = RKUI.mountHeader();

if (session) {
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  const today = RK.todayParts();
  let viewYear = today.y;
  let viewMonth = today.m;

  const monthLabel = document.getElementById("month-label");
  const tbody = document.getElementById("attendance-body");
  const statWorkDays = document.getElementById("stat-workdays");
  const statTotalHours = document.getElementById("stat-total-hours");
  const statOvertime = document.getElementById("stat-overtime");
  const statLeave = document.getElementById("stat-leave");

  const STATUS_LABEL = {
    normal: { text: "出勤", cls: "ok" },
    working: { text: "勤務中", cls: "ok" },
    break: { text: "休憩中", cls: "pending" },
    absence: { text: "欠勤", cls: "rejected" },
    paid_leave: { text: "有給休暇", cls: "neutral" },
    half_day: { text: "半休", cls: "neutral" },
    weekend: { text: "-", cls: "neutral" },
  };

  function dayWorkMinutes(rec) {
    if (!rec || !rec.clockIn || !rec.clockOut) return null;
    const total = RK.timeToMinutes(rec.clockOut) - RK.timeToMinutes(rec.clockIn);
    return Math.max(total - (rec.breakMin || 0), 0);
  }

  function render() {
    monthLabel.textContent = `${viewYear}年${viewMonth}月`;

    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const records = RK.getMonthRecords(session.employeeId, viewYear, viewMonth);

    let workDays = 0;
    let totalWorkMin = 0;
    let overtimeMin = 0;
    let leaveDays = 0;
    const rows = [];

    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(viewYear, viewMonth - 1, d).getDay();
      const key = RK.dateKey(viewYear, viewMonth, d);
      const isWeekend = dow === 0 || dow === 6;
      const isFuture = viewYear === today.y && viewMonth === today.m && d > today.d;
      const rec = records[key];

      let statusKey = isWeekend ? "weekend" : rec ? rec.status : (isFuture ? null : "-");
      const label = statusKey && STATUS_LABEL[statusKey] ? STATUS_LABEL[statusKey] : { text: isFuture ? "-" : "-", cls: "neutral" };

      const workMin = rec ? dayWorkMinutes(rec) : null;
      if (rec && rec.status === "normal" && workMin != null) {
        workDays += 1;
        totalWorkMin += workMin;
        overtimeMin += Math.max(workMin - 8 * 60, 0);
      }
      if (rec && (rec.status === "paid_leave" || rec.status === "half_day")) leaveDays += 1;

      rows.push(`
        <tr class="${isWeekend ? "is-weekend" : ""} ${key === RK.dateKey(today.y, today.m, today.d) ? "is-today" : ""}">
          <td>${d}日</td>
          <td>${weekdays[dow]}</td>
          <td>${rec ? (rec.clockIn || "-") : "-"}</td>
          <td>${rec ? (rec.clockOut || "-") : "-"}</td>
          <td>${rec && rec.breakMin ? RK.minutesToHM(rec.breakMin) : "-"}</td>
          <td>${workMin != null ? RK.minutesToHM(workMin) : "-"}</td>
          <td><span class="badge ${label.cls}">${label.text}</span></td>
        </tr>
      `);
    }

    tbody.innerHTML = rows.join("");
    statWorkDays.textContent = `${workDays}`;
    statTotalHours.textContent = RK.minutesToHM(totalWorkMin);
    statOvertime.textContent = RK.minutesToHM(overtimeMin);
    statLeave.textContent = `${leaveDays}`;
  }

  document.getElementById("prev-month").addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 1) { viewMonth = 12; viewYear -= 1; }
    render();
  });
  document.getElementById("next-month").addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 12) { viewMonth = 1; viewYear += 1; }
    render();
  });

  render();
}
