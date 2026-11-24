# 批次購買與固定策略

## 行為

- x10／x100 的手動與自動購買共用完整批次價格及銀行檢查。123 件選 x100，只能整批補 77 件至 200；資金不足不買部分。手點重新檢查資金，忽略過期倒數；x1 與出售保留既有行為。零推薦分數時仍顯示等待，不因整頁分數皆零而略過倒數更新。
- 建築等待時間使用原生 `getSumPrice()` 估算補至下一個倍數所需總價，包含目前銀行額。原生批次總價的捨入與逐件價格、動態銀行額可能不同；真正購買仍由逐件預檢決定。
- 策略固定 A*；Beam 實作、回退、舊 frontier 欄位及整個 Strategy engine 設定區已移除。參數放 `defaultStrategySettings`／實例內部 `strategySettings`，不保存到使用者設定，舊存檔的搜尋參數不再載入。
- A* 逾時且無進展或發生例外時，回退至原生單步分數，不啟動其他搜尋演算法。開發量測的 legacy `search` variant 保留為相同 A* 的別名，不再切換演算法。

## 已執行驗證

- 44 項手動批次、自購銀行與快速銀行證明測試通過。型別檢查與建置通過。
- 原生遊戲 2.053 合成核心：x10、x100 均顯示批次等待；資金只能買部分時零購買、零支出；資金充足時只補至下一個倍數，過期等待文字不阻擋。
- 最終來源測試 252 項及工具測試 101 項通過，含舊設定忽略、搜尋失敗立即回退原生分數、設定區移除、焦點保護及零分數倒數顯示。TypeScript、build 通過；lint 零錯誤，一項既有 `no-this-alias` 警告。
- `node scripts/perf/search-oracle.mjs`：16 組合成情境（5／9 候選、兩種銀行額、資金與 CpS），六組參數比較窮舉深度 3 的前三名；每組先暖機一次、量測五次。
- 六組均無前三名錯位。保留原有 140 展開節點、220 open 上限、heuristic weight 0.35、深度 3、frontier 5、Top-K 9。重跑 p95 約 0.65ms；提高至 600 展開節點未改善這些樣本的前三名。全量／增量搜尋預算維持 5.2／1.6ms。原始結果留 ignored `tmp/manual-bulk/search-oracle.json`。
- 此比較僅固定價格的純量模型，不包含 CalculateGains、UI、其他模組；不宣稱全域最佳值或新版本已通過 100ms 遊戲效能門檻。
- 獨立唯讀審查發現回退仍混入舊平滑分數，以及量測工具未還原內部預算；均修正並複核 resolved，無未解 finding。未使用缺失的正式 runner，採本 session 已授權的原生子代理。

重跑命令：

```powershell
.\scripts\dev.ps1 check
npm run build
node scripts/perf/search-oracle.mjs
node scripts/perf/manual-bulk-smoke.mjs 'D:\SteamLibrary\steamapps\common\Cookie Clicker\resources\app\src\main.js' 2.053
node scripts/perf/click-utility-smoke.mjs 'D:\SteamLibrary\steamapps\common\Cookie Clicker\resources\app\src\main.js' 2.053
```

## 續接

設定頁輸入框取得焦點時，暫停 `Game.UpdateMenu` 與本模組直接重建；離開輸入框後，下一次原生呼叫恢復更新。保留輸入節點、值與游標，不移動焦點或加計時器；導航至其他頁面及設定頁外輸入框不受影響。卸載時只還原本模組仍持有的 wrapper；後載模組的 wrapper 留存，本模組保護失效以免殘留攔截。

尚未驗證正式可見 UI、共存模組或新策略的完整更新 100ms 門檻；未部署／發布，不修改正式存檔。原生工具替代沿用本 session 授權，外部任務未同步。
