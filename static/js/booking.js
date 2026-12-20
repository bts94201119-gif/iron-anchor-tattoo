(() => {
  const form = document.getElementById("bookingForm");
  const summaryCard = document.getElementById("summaryCard");
  const summaryText = document.getElementById("summaryText");
  const copyBtn = document.getElementById("copySummaryBtn");
  const copyFeedback = document.getElementById("copyFeedback");

  if (!form || !summaryCard || !summaryText) return;

  const studioName = form.dataset.studioName || "鐵錨刺青社";

  function formatSummary(data) {
    const lines = [
      `【${studioName} 刺青預約諮詢】`,
      `稱呼：${data.name}`,
      `聯絡方式：${data.contact}`,
      `預約類型：${data.bookingType}`,
      `指定師傅：${data.artist}`,
    ];

    if (data.work) {
      lines.push(`參考／認領作品：${data.work}`);
    }

    lines.push(
      `刺青部位：${data.placement}`,
      `預計尺寸：${data.size}`,
      `偏好色調：${data.colorPref}`
    );

    if (data.preferredTime) {
      lines.push(`希望時段：${data.preferredTime}`);
    }
    if (data.notes) {
      lines.push(`想法／備註：${data.notes}`);
    }

    lines.push("已確認年滿 18 歲並同意工作室預約須知。");
    return lines.join("\n");
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const payload = {
      name: document.getElementById("clientName").value.trim(),
      contact: document.getElementById("clientContact").value.trim(),
      bookingType: document.getElementById("bookingType").value,
      artist: document.getElementById("artistSelect").value,
      work: document.getElementById("workSelect").value,
      placement: document.getElementById("placement").value,
      size: document.getElementById("size").value.trim(),
      colorPref: document.getElementById("colorPref").value,
      preferredTime: document.getElementById("preferredTime").value.trim(),
      notes: document.getElementById("notes").value.trim(),
    };

    const message = formatSummary(payload);
    summaryText.textContent = message;
    summaryCard.classList.remove("is-hidden");

    const copied = await copyToClipboard(message);
    if (copyFeedback) {
      copyFeedback.textContent = copied
        ? "已自動複製到剪貼簿！直接點下方前往 IG 或 LINE 貼上即可。"
        : "請點「一鍵複製預約訊息」後貼到 IG 或 LINE。";
    }

    summaryCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  copyBtn?.addEventListener("click", async () => {
    const ok = await copyToClipboard(summaryText.textContent || "");
    if (copyFeedback) {
      copyFeedback.textContent = ok
        ? "複製成功！現在可以貼上至 IG 私訊或 LINE。"
        : "複製失敗，請手動選取上方文字複製。";
    }
  });
})();
