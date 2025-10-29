# PWA Storage Test Application

LocalStorageとIndexedDBを使用したデータ保存が7日以上持続するかをテストするためのPWAアプリケーションです。

## 機能

### 1. LocalStorage
- キーと値のペアでデータを保存
- 保存されている全データの表示
- データの読み込み・削除機能

### 2. IndexedDB
- 構造化されたデータの保存（キー、値、タイムスタンプ）
- 保存されている全データの表示
- データの読み込み・全削除機能

### 3. StorageManager API
- 永続化ストレージのリクエスト機能
- ストレージの使用容量・利用可能容量の表示
- 永続化ステータスの確認

### 4. データ保存履歴トラッキング
- 初回保存日時の記録
- 最終更新日時の記録
- 経過日数の自動計算
- 7日以上経過の判定表示

### 5. PWA機能
- Service Workerによるオフライン対応
- インストール可能なアプリケーション
- レスポンシブデザイン

## ファイル構成

```
test_app/
├── index.html              # メインHTMLファイル
├── styles.css              # スタイルシート
├── app.js                  # メインJavaScriptファイル
├── service-worker.js       # Service Worker
├── manifest.json           # PWAマニフェストファイル
├── icon-192.png           # アプリアイコン（192x192）
├── icon-512.png           # アプリアイコン（512x512）
├── README.md              # このファイル
└── S3_DEPLOYMENT.md       # AWS S3へのデプロイ手順
```

## ローカル開発環境での実行

PWAはHTTPSまたはlocalhostで動作する必要があります。

### 方法1: Python3の簡易サーバー

```bash
cd ./pwa調査/test_app
python3 -m http.server 8000
```

ブラウザで `http://localhost:8000` にアクセス

### 方法2: Node.jsのhttp-server

```bash
# http-serverをインストール（初回のみ）
npm install -g http-server

# サーバーを起動
cd ./pwa調査/test_app
http-server -p 8000
```

ブラウザで `http://localhost:8000` にアクセス

### 方法3: VSCodeのLive Server拡張機能

1. VSCodeで「Live Server」拡張機能をインストール
2. `index.html`を右クリック → "Open with Live Server"

## AWS S3へのデプロイ

詳細な手順は [S3_DEPLOYMENT.md](S3_DEPLOYMENT.md) を参照してください。

### クイックスタート（デプロイスクリプト使用）

```bash
# デプロイスクリプトを実行（推奨）
./deploy-to-s3.sh pwa-storage-test-demo ap-northeast-1
```

または、手動でデプロイする場合：

```bash
# 1. S3バケットを作成
aws s3 mb s3://pwa-storage-test-demo --region ap-northeast-1

# 2. 静的ウェブサイトホスティングを有効化
aws s3 website s3://pwa-storage-test-demo \
    --index-document index.html \
    --error-document index.html

# 3. ファイルをアップロード（ACLオプションは不要）
aws s3 sync . s3://pwa-storage-test-demo \
    --exclude "*.md" \
    --exclude ".git/*" \
    --exclude ".DS_Store" \
    --exclude "icon.svg" \
    --exclude "*.sh"

# 4. バケットポリシーを設定（S3_DEPLOYMENT.mdを参照）
```

**重要**: 最近のS3バケットではACLが無効化されているため、`--acl public-read`オプションは使用しないでください。バケットポリシーでアクセス制御を行います。

### HTTPS対応（推奨）

PWAの多くの機能（Service Worker、位置情報、カメラアクセスなど）はHTTPSが必須です。
CloudFrontを使用してHTTPS化することを強く推奨します。

詳細は [S3_DEPLOYMENT.md](S3_DEPLOYMENT.md) の「HTTPS対応」セクションを参照してください。

## 使い方

### 1. 初期設定

1. アプリを開く
2. 「トラッキング開始」ボタンをクリックして、データ保存の追跡を開始
3. 「永続化ストレージをリクエスト」をクリックして、ブラウザに永続化を要求

### 2. データの保存

#### LocalStorageの場合
1. 「LocalStorage」セクションでキーと値を入力
2. 「保存」ボタンをクリック
3. 保存されたデータが下部に表示されます

#### IndexedDBの場合
1. 「IndexedDB」セクションでキーと値を入力
2. 「保存」ボタンをクリック
3. 保存されたデータが下部に表示されます（タイムスタンプ付き）

### 3. データの確認

- 「保存されているデータ」セクションに現在のデータが表示されます
- 「読み込み」ボタンで特定のキーのデータを取得できます
- 「データ保存履歴」セクションで経過日数を確認できます

### 4. 7日間テストの実施

1. 初日にデータを保存し、トラッキングを開始
2. 毎日アプリにアクセスして経過日数を確認
3. 7日後、データが保持されているか確認
4. 結果を記録

## ブラウザ互換性

| ブラウザ | Service Worker | LocalStorage | IndexedDB | StorageManager |
|---------|----------------|--------------|-----------|----------------|
| Chrome  | ✓              | ✓            | ✓         | ✓              |
| Safari  | ✓              | ✓            | ✓         | ✓              |
| Firefox | ✓              | ✓            | ✓         | ✓              |
| Edge    | ✓              | ✓            | ✓         | ✓              |

## 技術スタック

- **HTML5**: セマンティックマークアップ
- **CSS3**: グラデーション、フレックスボックス、レスポンシブデザイン
- **JavaScript (ES6+)**: Promises、async/await、モジュラー設計
- **Service Worker API**: オフライン対応、キャッシュ管理
- **Storage API**: 永続化ストレージ管理
- **LocalStorage API**: 簡易データ保存
- **IndexedDB API**: 構造化データ保存

## 注意事項

### データ保持期間について

ブラウザによってストレージのデータ保持ポリシーが異なります：

#### Chrome/Edge (Chromium系)
- 永続化ストレージをリクエストすることで、ユーザーがクリアするまでデータを保持
- リクエストしない場合、ストレージ容量が逼迫するとLRU方式で削除される可能性

#### Safari
- 7日間アクセスがないと、LocalStorageやIndexedDBなどのクライアント側ストレージがクリアされる可能性（ITP: Intelligent Tracking Prevention）
- 頻繁にアクセスすることでデータ保持期間がリセットされる
- ホーム画面に追加（Add to Home Screen）することで、データ保持の優先度が上がる

#### Firefox
- 永続化ストレージをリクエストすることで、データを保持
- デフォルトではストレージ容量が逼迫すると削除される可能性

### テスト時の推奨事項

1. 複数のブラウザでテストする
2. ホーム画面に追加してPWAとしてインストールする
3. 定期的にアクセスしてデータの状態を確認する
4. ブラウザの設定で「終了時にデータを削除」が有効になっていないか確認
5. プライベートブラウジングモードは使用しない

## トラブルシューティング

### Service Workerが登録されない

- HTTPSでアクセスしているか確認（localhost以外）
- ブラウザのデベロッパーツール → Console でエラーを確認
- Application → Service Workers でステータスを確認

### データが保存されない

- ブラウザのストレージ容量を確認
- プライベートブラウジングモードでないことを確認
- ブラウザの設定でJavaScriptが有効になっているか確認

### 7日以内にデータが削除される

- 永続化ストレージをリクエストする
- 定期的にアプリにアクセスする
- ホーム画面に追加してインストール済みPWAとして使用する
- ブラウザの自動クリーニング設定を確認

## 参考リンク

- [MDN: Service Worker API](https://developer.mozilla.org/ja/docs/Web/API/Service_Worker_API)
- [MDN: IndexedDB API](https://developer.mozilla.org/ja/docs/Web/API/IndexedDB_API)
- [MDN: Storage API](https://developer.mozilla.org/ja/docs/Web/API/Storage_API)
- [Web.dev: Progressive Web Apps](https://web.dev/progressive-web-apps/)
- [WebKit: Intelligent Tracking Prevention](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)

## ライセンス

MIT License

## 作成者

