# Ares 的英文老師 — 專案開發與自動部署規則 (`AGENTS.md`)

> 適用範圍：`Ares-English/ares-english`（GitHub Pages：`https://ares-english.github.io/ares-english/`）
> 目標使用者：成年英語學習者（零基礎起步、菲律賓 1 對 1 半年經驗、不想死背單字、希望無感雙軌切換＋戴耳機免手控口說練習）。

---

## 一、 核心架構與部署鐵律

1. **零建置純靜態 PWA**：
   - 保持 `index.html` + `styles.css` + `app.js` + `scenarios.js` + `sw.js` + `manifest.json` + `icon.svg` 純靜態結構，不引入 npm / Vite 建置流程，確保 GitHub Pages 直接上線與離線快取零依賴。
2. **每次改版必升版防快取（防止 iPhone 新舊混搭）**：
   - 凡修改 `index.html`、`styles.css`、`app.js` 或 `scenarios.js`，**必須同步遞增**：
     - `sw.js` 的 `CACHE_NAME`（如 `ares-english-tutor-v10` → `v11`）與 `STATIC_ASSETS` 中的 `?v=X`
     - `index.html` 中引用的 `styles.css?v=X`、`scenarios.js?v=X`、`app.js?v=X` 及設定頁最下方顯示之目前版本號文字。
   - `sw.js` 對 `.html / .js / .css / .json` 必須維持 **Network-First** 策略（有網先抓最新、斷網才用快取），嚴禁改回 Cache-First。
3. **改完自動驗證並推送 GitHub**：
   - 修改 JS 後先執行 `node --check app.js`、`node --check sw.js`、`node --check scenarios.js` 確認零語法錯誤。
   - 驗證通過後，直接推送至 `Ares-English/ares-english` 的 `main` 分支（GitHub Pages 會自動重建部署）。

---

## 二、 存檔與金鑰安全鐵律

1. **嚴禁修改 `SAVE_KEY` 與刪改舊欄位**：
   - 固定使用 `localStorage` 鍵名：`ares_english_tutor_save_v1`。
   - 新功能一律採「**只增不刪**」，並在 `DEFAULT_SAVE` 補安全預設值，確保 `mergeSave()` 可自動遷移舊存檔。
   - 保護使用者已累積之 `wordMemory`（單字花園）與 `offlineVault`（自動長大離線句庫，上限 200 句、優先保留 `struggled` 句）。
2. **API 金鑰安全與相容性**：
   - **嚴禁將任何 API Key 寫死在程式碼或上傳至公開 Repo**；金鑰僅存於使用者 iPhone 本機 `localStorage`。
   - 呼叫 Gemini API 一律使用官方 **`x-goog-api-key` HTTP 標頭**（相容新版 `AQ.` 開頭金鑰，勿改回 `?key=`）。
   - 維持 `gemini-3.5-flash-lite` 為預設模型，並保留 `HTTP 404` 時自動查詢 `/v1beta/models` 偵測可用 Flash 模型的備援機制。

---

## 三、 學習體驗與 iPhone 友善標準

1. **雙軌無感切換**：有網自動用 AI 即時外師（直接傳送 `MediaRecorder` 原聲、`audio/mp4` 相容 iPhone Safari）；斷網或逾時自動切回離線守護引擎與 `offlineVault` 輪播重溫。
2. **溫柔不打斷教學法**：每則回覆保持簡短 1～2 句，配備三階救命樓梯（`聽/慢速` → `換簡單說法` → `中文提示`）與最多 1 個白話嘴型發音小提示（禁硬塞 KK 音標）。
3. **iOS 音訊防吞音**：`speechSynthesis` 僅在 `speaking || pending` 時呼叫 `cancel()` 並延遲短時間再 `speak()`；保留頂部 `🔊/🔇` 擴音靜音切換、`🎧` 免手控自動對話模式、口音／聲音選擇器與即時 `🔊 試聽` 按鈕。
4. **行動版滿版排版**：外師對話氣泡於手機上採滿寬排版，頂部 5 顆功能鈕在 `max-width: 420px` 下維持緊湊不擠壓左側標題。
