# 點擊與輔助升級驗證

## 行為與範圍

- 幸運清單限 Lucky day、Serendipity、Get lucky；獨立選項預設開啟，總自購開關仍須啟用。付得起才優先買，保留設定的銀行額、vault 與排除規則；無虛構 ROI。
- 點擊觀察記錄 `Game.cookieClicks` 增量，不記錄歷史餅乾金額。採 5 分鐘視窗及完整觀察時間作分母，每 30 秒發布點擊率；起始不追溯舊點擊，重生、計數倒退及時鐘倒退時清除歷史。
- 當前原生 CPC 決定收入。原生 `mouseCps()` 試算區分固定點擊收益及 CpS 相依收益，跨 Frenzy／Click frenzy 到期分段估時；不額外建立計時器。
- 有實測點擊時停用只有被動收益的建築投影，保留原生 gains；零點擊維持原有投影路徑。未支援的特殊／自訂 buff 仍受既有時間窗模型限制，未聲稱可精確預測所有其他模組。
- 自購 One mind 的呼叫堆疊內才暫時攔截 `Game.Prompt`；須同時匹配升級 registry 身分、原生警告標記及該升級的原生 Yes action。不執行字串、不掃描畫面、不全域點 Yes；結束或例外均還原 Prompt。
- 升天、轉生或已有提示時不自購。升級預試算購買後銀行額，恢復狀態後才真正購買。選項改為原生按鈕並提供 `aria-pressed`。

## 可重跑檢查

於本工作樹執行：

```powershell
.\scripts\dev.ps1 check
npm run build
node scripts/perf/click-utility-smoke.mjs 'D:\SteamLibrary\steamapps\common\Cookie Clicker\resources\app\src\main.js' 2.053
```

- 來源測試：235 項，包含低頻發布、閒置衰減、reset、純點擊估值、原生狀態還原、跨 buff 到期與 elapsed offset、銀行、vault、未知警告及升天保護。
- 工具測試：101 項。TypeScript 與 build 通過；lint 零錯誤，一項既有 `no-this-alias` 警告。
- 原生核心煙霧測試：遊戲 2.053、20 建築、875 升級。四種 buff 組合的 Plastic mouse 估值符合原生未 buff 收益；跨 Frenzy 到期等待符合分段收入。五筆原生購買成功（滑鼠、三項幸運、One mind），無多餘提示，保留銀行額。
- 遊戲核心 SHA256：`a8813ec2ee97edf5ebff6a3ce2037dcb65c08abd13c123bb92efda89b06ef4f7`。
- 獨立唯讀審查發現升天購買與跨 buff 點擊估時問題；修正後複核兩項均 resolved，未發現新增正向錯誤。使用本 session 已授權的原生子代理替代缺失 runner，無正式 runner packet。

## 限制與續接

以上為來源測試與合成原生核心驗證；未啟動、部署或修改正式遊戲及存檔。尚未驗證可見 UI、16 模組共存或新點擊路徑的 100ms 效能門檻。既有 2053.01 的效能結果不得當作本開發版證據；發布版本與工坊未更新。外部任務未同步。
