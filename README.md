# 北3条東13丁目　豊畑方面

このディレクトリで以下を実行し、[通常版](http://127.0.0.1:8765/) または [軽量版](http://127.0.0.1:8765/?lite) を開く。外部配信やビルドは不要。軽量版は簡易雲を使用し、雲の移動とSSAOを無効化する。

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

ドラッグで回転、ホイールで拡縮。「全景」で交差点を含む区間を表示。「走行ルート」で水色の経路とオレンジの停止位置を表示。「バス停」で初期視点に戻る。日付と時刻は日本時間。

## ファイル

- index.html と main.js が画面、地区の読込、カメラ、描画ループを担当。
- data/roads.json は地区の道路グラフ、data/fgd.json は道路縁、歩道、分離帯、建物の抽出データ。data/environment.json は元の junction.json から環境と縁石の設定を抜粋。
- src/geo.js は停留所付近を原点にした平面変換。src/generators/ の roads.js、fgd.js、ground.js、meadow.js と model.js、alignment.js および関連モジュールは sapporocity-map から流用。地区読込は src/area.js の get を抜粋し、拓北の編集・接続処理は除外。
- atmosphere.js、materials.js、surface.js、ssao.js、assets/ は既存の環境・舗装表現。Three.js、Sky、SunCalc、Poly Haven Asphalt 01/02 を同梱。
- stop.js は仮の標柱・上屋・ベンチ。route.js は位置と走行計画。check.mjs は配置検証。

## バスを追加する場合

1単位は1m。Xは東、Zは南、Yは高さ。route.js の pole は標柱の [X,Z]。at(s,d) は標柱から進行方向に s m、車道側に d m 移動した位置。stop は前扉の真横にある車体中心線上の点を at(0,2.45) に合わせ、12秒停車する仮設定。車両原点が車体中央なら前扉までの距離を進行方向と逆にずらす。

route 配列に waypoint([x,z]) を進行順で追加する。main.js の frame で早期 return より前に dt を使って移動距離を更新し、移動中は dirty を true にする。停止点までの残距離に応じて減速し、到着時に距離を固定して dwellSeconds 経過後に再加速する。今回の実装は経路表示まで。

変更後は Node.js 24 で `node check.mjs` を実行。標柱と上屋の柱、経路の中心と左右1.25mを約25cm間隔で検査する。車体の内輪差や旋回時の張り出しは未検証。

## 出典と精度

[ジョルダンの停留所情報](https://mb.jorudan.co.jp/os/bus/0102/stop/242377.html) の代表点（北緯43.06555722、東経141.38004444）と[東6の停留所順](https://mb.jorudan.co.jp/os/bus/0102/line/55234.html)を参考に、苗穂駅から東橋へ向かう側の歩道上に仮配置。標柱の現地測量値は未確認。路線名は東6を例示。道路軸・欠測部の幅・白線は推定。建物は一律9mで、地形、鉄道、立体交差は再現していない。

国土地理院の基盤地図情報を加工。既存の scraping/fgd_boundaries.geojson から再抽出する場合のみ、隣に sapporocity-map を置き、ijson を導入した Python で `python3 extract.py` を実行する。道路グラフや標柱は自動更新されない。
