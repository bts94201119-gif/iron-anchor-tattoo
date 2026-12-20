(() => {
  const worksGrid = document.getElementById("worksGrid");
  const filterForm = document.getElementById("filterForm");
  const resetBtn = document.getElementById("resetFilters");
  const emptyResetBtn = document.getElementById("emptyResetBtn");
  const emptyState = document.getElementById("emptyState");
  const resultsCount = document.getElementById("resultsCount");
  const statusChips = document.querySelectorAll(".chip[data-status]");

  // Lightbox elements
  const lightbox = document.getElementById("lightbox");
  const lbBackdrop = document.getElementById("lbBackdrop");
  const lbClose = document.getElementById("lbClose");
  const lbImage = document.getElementById("lbImage");
  const lbId = document.getElementById("lbId");
  const lbStatus = document.getElementById("lbStatus");
  const lbTitle = document.getElementById("lbTitle");
  const lbArtistSeal = document.getElementById("lbArtistSeal");
  const lbArtistLink = document.getElementById("lbArtistLink");
  const lbDesc = document.getElementById("lbDesc");
  const lbStyleColor = document.getElementById("lbStyleColor");
  const lbPlacement = document.getElementById("lbPlacement");
  const lbSize = document.getElementById("lbSize");
  const lbPrice = document.getElementById("lbPrice");
  const lbRules = document.getElementById("lbRules");
  const lbBookBtn = document.getElementById("lbBookBtn");
  const lbArtistPageBtn = document.getElementById("lbArtistPageBtn");

  function escapeHtml(text) {
    return String(text ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function openLightbox(work) {
    if (!lightbox) return;
    lbImage.src = work.image;
    lbImage.alt = `${work.title} - ${work.style}`;
    lbId.textContent = work.id;
    lbStatus.textContent = work.status.replace("認領圖-", "");
    lbStatus.className = `status-badge ${work.status_class || "status-completed"}`;
    lbTitle.textContent = work.title;
    lbArtistSeal.textContent = work.artist_seal || "";
    lbArtistLink.textContent = work.artist_name || work.artist;
    lbArtistLink.href = `/artists/${encodeURIComponent(work.artist)}`;
    lbDesc.textContent = work.description || "";
    lbStyleColor.textContent = `${work.style}／${work.color}`;
    lbPlacement.textContent = work.placement;
    lbSize.textContent = work.size;
    lbPrice.textContent = work.price_range;
    lbRules.textContent = work.rules;

    const bookingUrl = `/booking?artist=${encodeURIComponent(work.artist)}&work=${encodeURIComponent(work.id)}`;
    lbBookBtn.href = bookingUrl;
    if (work.status === "認領圖-可認領") {
      lbBookBtn.textContent = "我要認領這張圖";
    } else if (work.status === "認領圖-已預訂") {
      lbBookBtn.textContent = "候補／客製同風格";
    } else {
      lbBookBtn.textContent = "預約同風格客製";
    }

    if (lbArtistPageBtn && lbArtistPageBtn.getAttribute("href")?.startsWith("/artists")) {
      lbArtistPageBtn.href = `/artists/${encodeURIComponent(work.artist)}`;
    }

    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    lbClose?.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  // Event delegation for opening any work card
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest(".work-open-trigger");
    if (!trigger) return;
    try {
      const work = JSON.parse(trigger.getAttribute("data-work"));
      openLightbox(work);
    } catch (err) {
      console.error("無法解析作品資料", err);
    }
  });

  lbClose?.addEventListener("click", closeLightbox);
  lbBackdrop?.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox?.classList.contains("is-open")) {
      closeLightbox();
    }
  });

  // Dynamic filtering (only active on /works page)
  if (!filterForm || !worksGrid) return;

  function syncStatusChips(statusValue) {
    statusChips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.status === statusValue);
    });
  }

  function buildWorkCardHtml(work) {
    const jsonPayload = escapeHtml(JSON.stringify(work));
    const badgeLabel = escapeHtml(work.status.replace("認領圖-", ""));
    return `
      <article class="work-card work-card-interactive" data-work-id="${escapeHtml(work.id)}">
        <button
          type="button"
          class="work-open-trigger"
          data-work="${jsonPayload}"
          aria-label="開啟 ${escapeHtml(work.title)} 大圖與詳情"
        >
          <div class="work-media">
            <img src="${escapeHtml(work.image)}" alt="${escapeHtml(work.title)} - ${escapeHtml(work.style)}" loading="lazy">
            <span class="status-badge ${escapeHtml(work.status_class)}">${badgeLabel}</span>
            <span class="work-hover-hint">VIEW FLASH ＋</span>
          </div>
          <div class="work-card-body">
            <div class="work-meta-top">
              <span class="work-id">${escapeHtml(work.id)}</span>
              <span class="work-style-tag">${escapeHtml(work.style)}・${escapeHtml(work.color)}</span>
            </div>
            <h3 class="work-title">${escapeHtml(work.title)}</h3>
            <p class="work-price-preview">${escapeHtml(work.price_range)}</p>
            <div class="work-card-foot">
              <span class="work-artist-link">
                <span class="mini-badge" aria-hidden="true">${escapeHtml(work.artist_seal)}</span>
                ${escapeHtml(work.artist_name)}
              </span>
              <span class="work-placement">${escapeHtml(work.placement)}・${escapeHtml(work.size)}</span>
            </div>
          </div>
        </button>
      </article>
    `;
  }

  async function applyFilters() {
    const formData = new FormData(filterForm);
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
      if (value) params.set(key, value);
    }

    syncStatusChips(params.get("status") || "");

    const queryString = params.toString();
    const newUrl = queryString ? `/works?${queryString}` : "/works";
    window.history.replaceState({}, "", newUrl);

    try {
      const resp = await fetch(queryString ? `/api/works?${queryString}` : "/api/works");
      if (!resp.ok) throw new Error("API error");
      const data = await resp.json();

      worksGrid.innerHTML = data.items.map(buildWorkCardHtml).join("");
      if (resultsCount) {
        resultsCount.innerHTML = `共顯示 <strong>${data.count}</strong> / ${data.total} 件作品`;
      }
      if (emptyState) {
        emptyState.classList.toggle("is-hidden", data.count > 0);
      }
    } catch (err) {
      console.error("篩選失敗", err);
    }
  }

  function resetAllFilters() {
    filterForm.reset();
    // Explicitly clear all select values (override server-rendered `selected` attributes)
    filterForm.querySelectorAll("select").forEach((sel) => {
      sel.value = "";
    });
    applyFilters();
  }

  filterForm.querySelectorAll("select").forEach((select) => {
    select.addEventListener("change", applyFilters);
  });

  statusChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const statusSelect = document.getElementById("filterStatus");
      if (statusSelect) {
        statusSelect.value = chip.dataset.status || "";
        applyFilters();
      }
    });
  });

  resetBtn?.addEventListener("click", resetAllFilters);
  emptyResetBtn?.addEventListener("click", resetAllFilters);
})();
