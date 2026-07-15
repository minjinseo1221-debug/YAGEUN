const TEAM_MEMBERS = [
  "김동욱",
  "서민진",
  "정유석",
  "장동호",
  "이다연",
  "장래홍",
  "조예은",
  "김형섭"
];

const config = window.APP_CONFIG || {};
const isConfigured =
  config.SUPABASE_URL &&
  config.SUPABASE_ANON_KEY &&
  !config.SUPABASE_URL.includes("YOUR_PROJECT_ID") &&
  !config.SUPABASE_ANON_KEY.includes("YOUR_SUPABASE_ANON_KEY");

const db = isConfigured
  ? window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY)
  : null;

const $ = (selector) => document.querySelector(selector);
const employeeName = $("#employeeName");
const workDate = $("#workDate");
const startTime = $("#startTime");
const endTime = $("#endTime");
const reason = $("#reason");
const durationText = $("#durationText");
const formMessage = $("#formMessage");
const summaryDate = $("#summaryDate");
const summaryBody = $("#summaryBody");
const summaryMessage = $("#summaryMessage");

function getKoreaDateString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function formatKoreanDate(dateString) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short"
  }).format(new Date(`${dateString}T00:00:00+09:00`));
}

function minutesBetween(start, end) {
  if (!start || !end) return 0;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  let minutes = eh * 60 + em - (sh * 60 + sm);
  if (minutes < 0) minutes += 24 * 60;
  return minutes;
}

function durationLabel(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}시간 ${mins}분`;
}

function setMessage(element, text, type = "") {
  element.textContent = text;
  element.className = `message ${type}`.trim();
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function initialize() {
  const today = getKoreaDateString();
  workDate.value = today;
  workDate.max = today;
  summaryDate.value = today;
  $("#todayBadge").textContent = formatKoreanDate(today);

  TEAM_MEMBERS.forEach((name) => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    employeeName.appendChild(option);
  });

  renderMemberStatus([]);
  bindEvents();

  if (!isConfigured) {
    setMessage(
      formMessage,
      "config.js에 Supabase URL과 Key를 입력해야 저장 기능이 활성화됩니다.",
      "error"
    );
  }
}

function bindEvents() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((item) => item.classList.remove("active"));
      tab.classList.add("active");
      $(`#${tab.dataset.tab}`).classList.add("active");
      if (tab.dataset.tab === "summaryPanel") loadSummary();
    });
  });

  [startTime, endTime].forEach((input) => {
    input.addEventListener("input", () => {
      durationText.textContent = durationLabel(minutesBetween(startTime.value, endTime.value));
    });
  });

  reason.addEventListener("input", () => {
    $("#reasonCount").textContent = reason.value.length;
  });

  $("#overtimeForm").addEventListener("submit", submitOvertime);
  $("#refreshButton").addEventListener("click", loadSummary);
  summaryDate.addEventListener("change", loadSummary);
  $("#csvButton").addEventListener("click", downloadCsv);
}

async function submitOvertime(event) {
  event.preventDefault();

  if (!db) {
    setMessage(formMessage, "Supabase 설정을 먼저 완료해 주세요.", "error");
    return;
  }

  const minutes = minutesBetween(startTime.value, endTime.value);
  if (minutes <= 0) {
    setMessage(formMessage, "시작 시간과 종료 시간을 확인해 주세요.", "error");
    return;
  }

  const submitButton = $("#submitButton");
  submitButton.disabled = true;
  submitButton.textContent = "등록 중...";
  setMessage(formMessage, "");

  const payload = {
    employee_name: employeeName.value,
    work_date: workDate.value,
    start_time: startTime.value,
    end_time: endTime.value,
    overtime_minutes: minutes,
    reason: reason.value.trim(),
    updated_at: new Date().toISOString()
  };

  const { error } = await db
    .from("overtime_records")
    .upsert(payload, { onConflict: "employee_name,work_date" });

  submitButton.disabled = false;
  submitButton.textContent = "등록하기";

  if (error) {
    console.error(error);
    setMessage(formMessage, `등록에 실패했습니다: ${error.message}`, "error");
    return;
  }

  setMessage(formMessage, "초과근무 내역이 등록되었습니다.", "success");
  startTime.value = "";
  endTime.value = "";
  reason.value = "";
  $("#reasonCount").textContent = "0";
  durationText.textContent = "0시간 0분";
}

async function loadSummary() {
  if (!db) {
    setMessage(summaryMessage, "Supabase 설정을 먼저 완료해 주세요.", "error");
    return;
  }

  setMessage(summaryMessage, "불러오는 중...");
  summaryBody.innerHTML = `<tr><td colspan="7" class="empty">불러오는 중...</td></tr>`;

  const { data, error } = await db
    .from("overtime_records")
    .select("*")
    .eq("work_date", summaryDate.value)
    .order("employee_name", { ascending: true });

  if (error) {
    console.error(error);
    setMessage(summaryMessage, `조회에 실패했습니다: ${error.message}`, "error");
    summaryBody.innerHTML = `<tr><td colspan="7" class="empty">조회 실패</td></tr>`;
    return;
  }

  window.currentSummaryRows = data || [];
  renderSummary(window.currentSummaryRows);
  setMessage(summaryMessage, `${formatKoreanDate(summaryDate.value)} 기준입니다.`);
}

function renderSummary(rows) {
  const submittedNames = rows.map((row) => row.employee_name);
  const totalMinutes = rows.reduce((sum, row) => sum + Number(row.overtime_minutes || 0), 0);

  $("#submittedCount").textContent = `${rows.length}명`;
  $("#missingCount").textContent = `${TEAM_MEMBERS.length - rows.length}명`;
  $("#totalHours").textContent = durationLabel(totalMinutes);
  renderMemberStatus(submittedNames);

  if (!rows.length) {
    summaryBody.innerHTML = `<tr><td colspan="7" class="empty">등록된 초과근무 내역이 없습니다.</td></tr>`;
    return;
  }

  summaryBody.innerHTML = rows.map((row) => `
    <tr>
      <td><strong>${escapeHtml(row.employee_name)}</strong></td>
      <td>${escapeHtml(row.work_date)}</td>
      <td>${escapeHtml(row.start_time?.slice(0, 5))} ~ ${escapeHtml(row.end_time?.slice(0, 5))}</td>
      <td>${durationLabel(Number(row.overtime_minutes))}</td>
      <td class="reason-cell">${escapeHtml(row.reason)}</td>
      <td>${new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date(row.updated_at))}</td>
      <td>
        <button
          type="button"
          class="delete-button"
          data-record-id="${row.id}"
          data-employee-name="${escapeHtml(row.employee_name)}"
        >
          삭제
        </button>
      </td>
    </tr>
  `).join("");

  bindDeleteButtons();
}

function bindDeleteButtons() {
  document.querySelectorAll(".delete-button").forEach((button) => {
    button.addEventListener("click", async () => {
      const recordId = button.dataset.recordId;
      const employee = button.dataset.employeeName;

      const confirmed = window.confirm(
        `${employee}님의 초과근무 내역을 정말 삭제하시겠습니까?`
      );

      if (!confirmed) return;

      button.disabled = true;
      button.textContent = "삭제 중...";

      const { error } = await db
        .from("overtime_records")
        .delete()
        .eq("id", recordId);

      if (error) {
        console.error(error);
        setMessage(summaryMessage, `삭제에 실패했습니다: ${error.message}`, "error");
        button.disabled = false;
        button.textContent = "삭제";
        return;
      }

      setMessage(summaryMessage, "초과근무 내역이 삭제되었습니다.", "success");
      await loadSummary();
    });
  });
}

function renderMemberStatus(submittedNames) {
  $("#memberStatus").innerHTML = TEAM_MEMBERS.map((name) => {
    const done = submittedNames.includes(name);
    return `<span class="member-chip ${done ? "done" : ""}">${name} ${done ? "✓" : "미제출"}</span>`;
  }).join("");
}

function downloadCsv() {
  const rows = window.currentSummaryRows || [];
  if (!rows.length) {
    setMessage(summaryMessage, "다운로드할 내역이 없습니다.", "error");
    return;
  }

  const headers = ["성명", "일자", "시작 시간", "종료 시간", "초과근무(분)", "초과근무", "사유"];
  const csvRows = rows.map((row) => [
    row.employee_name,
    row.work_date,
    row.start_time?.slice(0, 5),
    row.end_time?.slice(0, 5),
    row.overtime_minutes,
    durationLabel(Number(row.overtime_minutes)),
    row.reason
  ]);

  const csv = [headers, ...csvRows]
    .map((columns) => columns.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `초과근무_${summaryDate.value}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

initialize();
