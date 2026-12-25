デモと単体HTMLの使い方

output 内の REDLINE.html と RIME.html はそれぞれ単独で開けます。
タイトル画面の「デモ」で開始。DEMO 終了 または Esc で戻ります。Pで一時停止と再開。
REDLINE は選んだコースを高速フリー走行で周回し、周回ごとに視点を変更。RIME は高速滑走でジャンプ台を狙い視点を自動切替。デモ中は記録対象外です。

Windows ではZIP全体を展開し、Build-HTML.bat をダブルクリック。ゲーム別に output 内の2ファイルを上書きします。元ソースには書き込みません。
片方だけ作るときは PowerShell で .\Build-HTML.ps1 -Game REDLINE または .\Build-HTML.ps1 -Game RIME
assets 配下の各素材フォルダ直下を再走査。画像を追加したら再実行してください。既存の標準素材は残してください。
単体版は素材を内蔵し、外部フォルダの変更は自動では反映しません。ファイル配信版の説明は以下です。

REDLINE / RIME　素材追加版
ZIPを展開し、各ゲームの index.html を開きます。ビルド不要。素材ボタンで選択、閉じるで戻ります。
ローカルファイルで直接開く場合は assets/catalog.js の同梱リストを使用。追加分はリストへ手入力するか以下のnginxを使用します。
Windows nginx では html の直下に REDLINE と RIME をコピー。root html; を server の中で指定し、同梱 nginx-assets.conf の location 部分を同じ server 内に追加します。既存の location / にだけ root がある場合は server にも設定してください。
nginx.exe -t で確認後 nginx.exe -s reload。http://localhost/REDLINE/ または http://localhost/RIME/ を開きます。
素材を対応フォルダ直下に追加し、再度「素材」を開くと検出。素材用フォルダ内のファイル名は閲覧者にも見えるので公開用画像のみ置いてください。
対応形式 WebP PNG JPG JPEG AVIF。起動時に必要な元画像は削除、移動、改名しないでください。
REDLINE　assets/sky は1254x1254の3段背景、dayは同名の昼用画像。無ければskyを昼にも使います。cosmosは3:1の宇宙背景。gt、jetは後方からの透過画像、約2:1。車両は対応するコースで表示。
矢印キーで操舵・加減速、Spaceでブースト、Cで視点、Pで停止。1周3回、オレンジの踏み切りで自動ジャンプ。飛び出す瞬間にブーストすると飛距離と着地報酬が増えます。記録は新コース用に分けています。
RIME　assets/rider はスノーボード、ski はスキー。後方からの正方形透過素材。滑走者を選ぶと後方視点に変更。滑走性能は共通。左右でターン、上下で速度調整、Spaceでジャンプ。alpine、powder、fir、rock は山・雪・木・岩で、元画像と同じ比率・配置を使用。
