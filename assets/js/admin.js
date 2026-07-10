const session = RKUI.mountHeader();

if (session) {
  if (session.role !== "admin") {
    window.location.href = "index.html";
  } else {
    const pendingBody = document.getElementById("pending-body");
    const summaryBody = document.getElementById("summary-body");
    const statPending = document.getElementById("stat-pending");
    const statHeadcount = document.getElementById("stat-headcount");
    const statAbsent = document.getElementById("stat-absent-today");

    const STATUS_CLASS = { "承認待ち": "pending", "承認": "ok", "却下": "rejected" };
    const today = RK.todayParts();
    const todayKey = RK.dateKey(today.y, today.m, today.d);

    function dayWorkMinutes(rec) {
      if (!rec || !rec.clockIn || !rec.clockOut) return null;
      const total = RK.timeToMinutes(rec.clockOut) - RK.timeToMinutes(rec.clockIn);
      return Math.max(total - (rec.breakMin || 0), 0);
    }

    function renderPending() {
      const pending = RK.getRequests().filter((r) => r.status === "承認待ち");
      statPending.textContent = `${pending.length}`;

      if (pending.length === 0) {
        pendingBody.innerHTML = `<tr><td colspan="6"><div class="empty-state">承認待ちの申請はありません。</div></td></tr>`;
        return;
      }
      pendingBody.innerHTML = pending.map((r) => `
        <tr>
          <td>${r.empName}</td>
          <td>${r.type}</td>
          <td>${r.date}${r.hours ? ` (${r.hours}h)` : ""}</td>
          <td>${r.reason}</td>
          <td><span class="badge ${STATUS_CLASS[r.status]}">${r.status}</span></td>
          <td>
            <button class="btn small success" data-approve="${r.id}">承認</button>
            <button class="btn small danger" data-reject="${r.id}">却下</button>
          </td>
        </tr>
      `).join("");

      pendingBody.querySelectorAll("[data-approve]").forEach((btn) => {
        btn.addEventListener("click", () => {
          RK.updateRequestStatus(btn.dataset.approve, "承認");
          renderPending();
        });
      });
      pendingBody.querySelectorAll("[data-reject]").forEach((btn) => {
        btn.addEventListener("click", () => {
          RK.updateRequestStatus(btn.dataset.reject, "却下");
          renderPending();
        });
      });
    }

    function renderSummary() {
      const employees = RK.getEmployees();
      statHeadcount.textContent = `${employees.length}`;

      let absentToday = 0;
      const rows = employees.map((emp) => {
        const todayRec = RK.getRecord(emp.id, todayKey);
        let todayStatus = "未出勤";
        let cls = "neutral";
        if (todayRec) {
          if (todayRec.status === "absence") { todayStatus = "欠勤"; cls = "rejected"; absentToday += 1; }
          else if (todayRec.status === "paid_leave") { todayStatus = "有給休暇"; cls = "neutral"; }
          else if (todayRec.clockOut) { todayStatus = "退勤済み"; cls = "ok"; }
          else if (todayRec.breakStart && !todayRec.breakEnd) { todayStatus = "休憩中"; cls = "pending"; }
          else if (todayRec.clockIn) { todayStatus = "勤務中"; cls = "ok"; }
        }

        const monthRecords = RK.getMonthRecords(emp.id, today.y, today.m);
        let totalMin = 0;
        let overtimeMin = 0;
        Object.values(monthRecords).forEach((rec) => {
          const workMin = dayWorkMinutes(rec);
          if (rec.status === "normal" && workMin != null) {
            totalMin += workMin;
            overtimeMin += Math.max(workMin - 8 * 60, 0);
          }
        });

        return `
          <tr>
            <td>${emp.name}</td>
            <td>${emp.dept}</td>
            <td><span class="badge ${cls}">${todayStatus}</span></td>
            <td>${RK.minutesToHM(totalMin)}</td>
            <td>${RK.minutesToHM(overtimeMin)}</td>
          </tr>
        `;
      });

      summaryBody.innerHTML = rows.join("");
      statAbsent.textContent = `${absentToday}`;
    }

    renderPending();
    renderSummary();
  }
}
