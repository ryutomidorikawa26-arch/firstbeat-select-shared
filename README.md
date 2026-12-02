# FirstBeat Select 共同選曲版（7,057曲）

## 初回公開（Windows PCで1回だけ）
旧版Cloudflare Pagesの静的ZIPアップロード方式では共有保存ができないため、新しいCloudflare Worker（静的アセット＋SQLite Durable Object）として公開します。旧サイトは残しておいてください。

1. ZIPを展開して、`wrangler.jsonc` があるフォルダを開く。
2. Node.js LTS（22以上推奨）を入れる: https://nodejs.org/ja/download 。PowerShellを開き直し `node -v`、`npm -v` で確認。
3. このフォルダで PowerShell を開き、以下を順番に実行。npm が確認を出したら y を入力。PowerShellの実行ポリシーで npx が拒否される場合にも使えるよう npx.cmd としています。

```powershell
npx.cmd wrangler@latest login
npx.cmd wrangler@latest deploy
npx.cmd wrangler@latest secret put ROOM_KEY
```

最後のコマンドで家族用の十分長いランダムな英数字の合言葉（最低12文字、24文字以上推奨）を入力。入力内容は表示されないことがあります。ソースや設定ファイルには合言葉を書かないでください。公開時にアカウント選択を求められたら自分のアカウントを選びます。Worker Freeのまま利用する想定です。名前 `firstbeat-select-shared` が既存の別アプリと衝突する場合だけ `wrangler.jsonc` の name を変更してから初回公開してください。すでに選曲を開始した後はWorker名・Durable Objectクラス・namespaceを変更しないでください。

4. deploy が表示した `https://...workers.dev` を開き、合言葉を入力。家族には同じURLと合言葉を個別に共有してください。公開URLだけでは選曲結果にアクセスできませんが、曲の候補一覧と画面は公開アセットです。
5. 2台で参加して別の曲が表示されること、片方の採用で両方の件数が更新されることを確認してから本格的に開始。
6. PCは以後OFFでOK。スマホはオンラインで操作。ブラウザからホーム画面に追加できる場合は追加してもOK。オフラインの選曲は対応しません。

公式資料: https://developers.cloudflare.com/durable-objects/get-started/ 、https://developers.cloudflare.com/workers/static-assets/binding/ 、https://developers.cloudflare.com/durable-objects/platform/pricing/

## 選曲のルール
- 全員が1つの7,057曲リストを共有。初期は全曲未確認。端末ごとの担当割り振り不要。
- 選曲画面で表示中の曲を90秒間予約。表示中は約8秒ごとに同期して延長します。他の参加者が予約中の曲は候補から外れます。別の曲へ移動すると予約解除。ブラウザを閉じたり切断した場合は期限切れで解除。サーバーが再起動した場合は予約を取り直します。確定済みの判断は永続保存されています。
- 採用・不採用は共有サーバーの保存成功後に進みます。通信断や競合時は最新結果を再取得。通信結果が不明な場合、実際には保存済みの可能性があるため件数と該当曲を確認。
- 通常は「未確認・保留」から選曲するので、他の人の確定済み曲は表示されません。「すべて」などに切り替えると確定済みの曲も修正できます。全参加者が同じ権限を持ちます。取り消しは自分の直前の更新に限定し、その後の他人の変更を上書きしません。
- 参加者名・個人別件数・管理者専用権限は未実装（全体進捗を優先）。

## 旧版から移行
旧Pages版の「完了・保存」で進捗JSONを出力してから、新しい共有版の「進捗 JSON 復元・統合」で読み込む。既存の共有判断と予約中の曲は上書きせず、未保存の曲だけ追加します。複数の旧端末のJSONを取り込む際に判断が食い違う場合は最初の取り込みを優先するので、必要に応じ一覧から手動修正。旧版を削除する必要はありません。

## 最終出力
「完了・保存」で全体の未確認・保留を0にすると、採用曲が1曲以上ある場合に `FirstBeat_final.tsv` を出力できます。途中でも採用曲TSV、全曲CSV、全体バックアップJSONを出力可能。出力時に最新の共有状態を取り直します。確定後に誰かが変更した場合は再出力してください。TSVはFirstBeat取り込み用で、Apple Musicの実プレイリストを自動変更するものではありません。

## 更新・バックアップ
同じWorkerに `npx.cmd wrangler@latest deploy` で上書き更新。名前や保存先の設定を変更しないこと。定期的に全体の進捗JSONをダウンロード。アカウントやWorker／Durable Objectを削除しないこと。合言葉を変更する場合は `npx.cmd wrangler@latest secret put ROOM_KEY` を再実行し、全員に新しい合言葉を共有。ブラウザに合言葉を保存するため共有端末では「合言葉を変更／退出」を使う。

## テスト
`node --test tests/room.test.mjs`（Node.js 22以上、SQLiteテスト）: 16件成功。`node --check public/app.js` 等で構文確認済み。Cloudflareに実際にデプロイしていません。実機ブラウザのネットワーク試験は実行環境の制限により未完了。`tests/local-server.mjs` はローカル試験用で公開対象外。`tests/browser_smoke.py` はブラウザ試験用（PlaywrightとChromiumが必要、ローカル接続制限のない環境で実行）。
