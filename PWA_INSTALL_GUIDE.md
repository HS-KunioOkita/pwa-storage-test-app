# PWAインストールガイド

## PWAインストールプロンプトが表示される条件

PWAのインストールプロンプト（「アプリをインストール」ボタン）が表示されるには、以下の条件を満たす必要があります。

### 必須条件

1. **HTTPSで配信されている**
   - localhostまたはHTTPSプロトコル経由でアクセスしていること
   - S3の静的ウェブサイトホスティングはHTTPのため、CloudFrontを使用してHTTPS化が必要

2. **有効なmanifest.jsonファイルがある**
   - `name`または`short_name`が設定されている
   - `start_url`が設定されている
   - `display`が設定されている（`standalone`、`fullscreen`、`minimal-ui`のいずれか）
   - 192x192px以上のアイコンが設定されている
   - 512x512pxのアイコンが設定されている（推奨）

3. **Service Workerが登録されている**
   - `fetch`イベントを処理するService Workerが登録されていること

4. **ユーザーエンゲージメント要件（ブラウザによる）**
   - Chromeの場合：ユーザーがサイトに30秒以上滞在している
   - または、ユーザーがサイトと何らかのやり取り（クリック、スクロールなど）をしている

5. **アプリが既にインストールされていない**
   - 同じドメインのPWAが既にインストールされていないこと

## ブラウザ別の動作

### Chrome/Edge (Chromium系)
- `beforeinstallprompt`イベントをサポート
- アドレスバーにインストールアイコンが表示される
- カスタムインストールボタンを実装可能

### Safari (iOS/iPadOS)
- `beforeinstallprompt`イベントは**サポートされていない**
- ユーザーが手動で「ホーム画面に追加」を選択する必要がある
- 手順：共有ボタン → ホーム画面に追加

### Firefox
- デスクトップ版：限定的なサポート
- Android版：`beforeinstallprompt`をサポート

## トラブルシューティング

### インストールボタンが表示されない場合

#### 1. HTTPSで配信されているか確認
```bash
# URLがhttps://で始まっているか確認
# または localhost であること
```

#### 2. ブラウザのデベロッパーツールで確認

**Chrome/Edge:**
1. F12キーでデベロッパーツールを開く
2. 「Application」タブを選択
3. 左側の「Manifest」をクリック
4. エラーがないか確認

**Service Workerの確認:**
1. 「Application」タブ → 「Service Workers」
2. Service Workerが「activated and is running」になっているか確認

**コンソールの確認:**
1. 「Console」タブを開く
2. `beforeinstallprompt event was fired.` が表示されているか確認
3. エラーメッセージがないか確認

#### 3. キャッシュをクリア
```
1. ブラウザのキャッシュをクリア
2. Service Workerをアンレジスター
   - デベロッパーツール → Application → Service Workers → Unregister
3. ページをリロード
```

#### 4. シークレットモードで試す
```
新しいシークレットウィンドウを開いてアクセス
```

#### 5. ユーザーエンゲージメントを満たす
```
ページを30秒以上開いたままにする
または、ページ内をクリックやスクロールする
```

### よくある問題と解決方法

#### 問題1: "Failed to register a ServiceWorker"
**原因**: Service Workerのパスが正しくない、またはHTTPSでない

**解決方法**:
- HTTPSまたはlocalhostでアクセス
- `service-worker.js`のパスを確認

#### 問題2: Manifestファイルが読み込まれない
**原因**: Content-Typeが正しくない、またはJSONエラー

**解決方法**:
- Content-Typeを`application/manifest+json`に設定
- manifest.jsonの文法エラーを確認（JSONLintなどで検証）

#### 問題3: アイコンが表示されない
**原因**: アイコンファイルのパスが正しくない、またはファイルが存在しない

**解決方法**:
- アイコンファイルが正しくアップロードされているか確認
- manifest.json内のパスが正しいか確認（相対パスを使用）

#### 問題4: 既にインストール済み
**原因**: PWAが既にインストールされている

**解決方法**:
```
Chrome/Edge:
chrome://apps/ にアクセスして、アプリをアンインストール
```

## ローカル環境でのテスト

### 方法1: ローカルサーバー（HTTP）

localhostではHTTPでもPWAが動作します：

```bash
cd ./pwa調査/test_app
python3 -m http.server 8000

# ブラウザで http://localhost:8000 にアクセス
```

### 方法2: HTTPS対応のローカルサーバー

```bash
# http-serverをインストール
npm install -g http-server

# HTTPS対応で起動（自己署名証明書）
http-server -S -p 8443

# ブラウザで https://localhost:8443 にアクセス
# 証明書警告が表示されたら「詳細設定」→「続行」
```

### 方法3: ngrokを使用

```bash
# ngrokをインストール（https://ngrok.com/）

# ローカルサーバーを起動
python3 -m http.server 8000

# 別のターミナルでngrokを起動
ngrok http 8000

# 表示されたHTTPS URLにアクセス
```

## 本番環境（S3 + CloudFront）でのテスト

### 1. CloudFrontでHTTPS化

S3の静的ウェブサイトホスティングはHTTPのみなので、CloudFrontが必須です。

詳細は [S3_DEPLOYMENT.md](S3_DEPLOYMENT.md) の「HTTPS対応」セクションを参照。

### 2. デプロイ後の確認

```bash
# CloudFrontのURLにアクセス
https://d1234567890.cloudfront.net

# デベロッパーツールで確認
# 1. Application → Manifest
# 2. Application → Service Workers
# 3. Console → beforeinstallprompt
```

### 3. インストールテスト

1. ページを開いて30秒待つ
2. 「アプリをインストール」ボタンが表示されることを確認
3. ボタンをクリックしてインストール
4. インストール後、ホーム画面やアプリ一覧にアイコンが表示されることを確認

## モバイルデバイスでのテスト

### Android + Chrome

1. ChromeでHTTPS URLにアクセス
2. メニュー（⋮）→「アプリをインストール」または「ホーム画面に追加」
3. インストール後、アプリ一覧に表示される

### iOS/iPadOS + Safari

1. SafariでHTTPS URLにアクセス
2. 共有ボタン（□↑）をタップ
3. 「ホーム画面に追加」をタップ
4. 「追加」をタップ
5. ホーム画面にアイコンが表示される

**注意**: iOSでは`beforeinstallprompt`イベントが発火しないため、カスタムインストールボタンは表示されません。

## デバッグコマンド

### Service Workerの状態確認

ブラウザのコンソールで以下を実行：

```javascript
// Service Workerの登録状態を確認
navigator.serviceWorker.getRegistrations().then(registrations => {
    console.log('Service Workers:', registrations);
});

// PWAインストール可否を確認（Chromiumのみ）
navigator.getInstalledRelatedApps().then(apps => {
    console.log('Installed apps:', apps);
});
```

### Manifestの検証

Chrome DevTools:
```
Application → Manifest → エラーメッセージを確認
```

オンラインツール:
- [Manifest Validator](https://manifest-validator.appspot.com/)

## 参考リンク

- [MDN: Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- [web.dev: Install prompt](https://web.dev/customize-install/)
- [Chrome: Add to Home screen criteria](https://web.dev/install-criteria/)
