const session = RKUI.mountHeader();

if (session) {
  const form = document.getElementById("request-form");
  const typeSelect = document.getElementById("req-type");
  const hoursRow = document.getElementById("hours-row");
  const tbody = document.getElementById("requests-body");
  const dateInput = document.getElementById("req-date");

  const STATUS_CLASS = { "承認待ち": "pending", "承認": "ok", "却下": "rejected" };

  const today = RK.todayParts();
  dateInput.value = RK.dateKey(today.y, today.m, today.d);

  function toggleHours() {
    hoursRow.style.display = typeSelect.value === "残業申請" ? "grid" : "none";
  }
  typeSelect.addEventListener("change", toggleHours);
  toggleHours();

  function render() {
    const mine = RK.getRequests().filter((r) => r.empId === session.employeeId);
    if (mine.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state">申請履歴はまだありません。</div></td></tr>`;
      return;
    }
    tbody.innerHTML = mine.map((r) => `
      <tr>
        <td>${r.type}</td>
        <td>${r.date}${r.hours ? ` (${r.hours}h)` : ""}</td>
        <td>${r.reason}</td>
        <td><span class="badge ${STATUS_CLASS[r.status]}">${r.status}</span></td>
        <td>${new Date(r.createdAt).toLocaleDateString("ja-JP")}</td>
      </tr>
    `).join("");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    RK.addRequest({
      empId: session.employeeId,
      empName: session.name,
      type: fd.get("type"),
      date: fd.get("date"),
      hours: fd.get("type") === "残業申請" ? Number(fd.get("hours") || 0) : null,
      reason: fd.get("reason") || "-",
    });
    form.reset();
    dateInput.value = RK.dateKey(today.y, today.m, today.d);
    toggleHours();
    render();
  });

  render();
}
