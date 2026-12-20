# 鐵錨刺青社（IRON ANCHOR TATTOO PARLOR）網站

以 **FastAPI + Jinja2 + JSON + 原生 HTML/CSS/JS** 打造的美式傳統（Old School / Neo-Traditional）刺青店官網，專為 **GitHub → Vercel** 無資料庫靜態資料部署設計。

## 特色亮點

- **美式老派刺青店視覺**：深炭黑店面背景搭配復古泛黃 Flash 紙張區塊、粗黑框硬陰影、紅／金／海軍藍高對比色盤、跑馬燈橫條與手機優先 RWD。
- **Flash 作品牆多維度篩選**：依「風格（Old School / Neo-Traditional / 美式黑灰 / Chicano）、刺青師、部位、色調、狀態」即時呼叫 `/api/works` 動態篩選，並同步更新網址列。
- **大圖燈箱（Lightbox）**：點開圖稿即可檢視完整 Flash、尺寸、價格區間與認領規則，支援 `ESC` 關閉與「一鍵帶入預約單」。
- **零資料庫預約流程**：Vercel 為唯讀無狀態環境，客人填寫表單後由前端產生格式化預約訊息，一鍵複製並引導私訊 **Instagram / LINE 官方帳號**。
- **改 JSON + 推 GitHub 即更新**：所有店鋪資訊、刺青師名單與 Flash 清單皆集中於 `data/*.json`。

---

## 本機啟動（Windows PowerShell）

```powershell
# 1. 建立並啟用虛擬環境
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2. 安裝套件
pip install -r requirements.txt

# 3. 啟動開發伺服器（若 8000 被佔用可改 8088）
uvicorn api.index:app --reload --port 8088
```

開啟瀏覽器：
- 首頁：<http://127.0.0.1:8088>
- 作品牆：<http://127.0.0.1:8088/works>
- 刺青師：<http://127.0.0.1:8088/artists>
- 預約諮詢：<http://127.0.0.1:8088/booking>
- API 健康檢查：<http://127.0.0.1:8088/api/health>

---

## 如何替換成真實照片與店鋪資訊？

1. **店名、地址與社群連結**：編輯 `data/studio.json`。
2. **刺青師資料與頭像**：編輯 `data/artists.json`，將真實照片（建議 WebP）放進 `static/images/artists/`。
3. **新增 Flash / 作品**：照片壓縮為 **WebP**（寬度 `≤ 1200px`、單張 `150–300 KB` 以內）放進 `static/images/works/`，再於 `data/works.json` 新增一筆物件即可。

---

## 上傳 GitHub 並部署到 Vercel

```powershell
git init
git add .
git commit -m "feat: 鐵錨刺青社美式刺青官網"
git branch -M main
git remote add origin https://github.com/你的帳號/iron-anchor-tattoo.git
git push -u origin main
```

接著登入 [Vercel](https://vercel.com/) → **Add New... > Project** → 選擇剛上傳的 Repo 直接點 **Deploy** 即可（`vercel.json` 與 `requirements.txt` 已配置完成）。部署後可打開 `/api/health` 確認正常運行。
