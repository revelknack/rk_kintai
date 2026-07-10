/* Shared header/nav + auth guard used by every page except login.html */

const RKUI = (() => {
  const NAV_ITEMS = [
    { href: "index.html", label: "打刻", roles: ["employee", "admin"] },
    { href: "attendance.html", label: "勤怠一覧", roles: ["employee", "admin"] },
    { href: "requests.html", label: "申請", roles: ["employee", "admin"] },
    { href: "admin.html", label: "管理者", roles: ["admin"] },
  ];

  function requireAuth() {
    const session = RK.getSession();
    if (!session) {
      window.location.href = "login.html";
      return null;
    }
    return session;
  }

  function currentPage() {
    const path = window.location.pathname.split("/").pop() || "index.html";
    return path;
  }

  function initials(name) {
    return name ? name.replace(/[^\p{L}]/gu, "").slice(0, 1) : "?";
  }

  function mountHeader() {
    const session = requireAuth();
    if (!session) return null;

    const page = currentPage();
    const navHtml = NAV_ITEMS.filter((item) => item.roles.includes(session.role))
      .map((item) => `<a href="${item.href}" class="${item.href === page ? "active" : ""}">${item.label}</a>`)
      .join("");

    const el = document.getElementById("app-header");
    el.innerHTML = `
      <div class="topbar-inner">
        <div class="brand">
          <span class="brand-mark">RK</span>
          <span>RK勤怠</span>
        </div>
        <nav class="main-nav">${navHtml}</nav>
        <div class="topbar-user">
          <div class="user-chip">
            <span class="avatar">${initials(session.name)}</span>
            <span>${session.name}<br><small style="color:var(--sub)">${session.dept}</small></span>
          </div>
          <button class="logout-btn" id="logout-btn">ログアウト</button>
        </div>
      </div>
    `;

    document.getElementById("logout-btn").addEventListener("click", () => {
      RK.clearSession();
      window.location.href = "login.html";
    });

    return session;
  }

  return { requireAuth, mountHeader };
})();
