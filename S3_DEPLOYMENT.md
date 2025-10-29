# AWS S3へのPWAコンテンツ配信手順

## 概要
このドキュメントでは、作成したPWAアプリケーションをAWS S3にデプロイし、静的ウェブサイトとして公開する手順を説明します。

## 前提条件
- AWSアカウントを持っていること
- AWS CLIがインストールされていること（推奨）
- 適切なIAM権限があること（S3バケット作成・操作権限）

## 手順

### 1. S3バケットの作成

#### マネジメントコンソールから作成する場合

1. AWS Management Consoleにログイン
2. S3サービスを開く
3. 「バケットを作成」をクリック
4. バケット設定：
   - **バケット名**: 一意の名前を設定（例: `pwa-storage-test-demo`）
   - **リージョン**: 任意のリージョンを選択（例: `ap-northeast-1`）
   - **パブリックアクセス設定**: 「パブリックアクセスをすべてブロック」のチェックを**外す**
   - 確認画面で設定を確認し、「バケットを作成」

#### AWS CLIから作成する場合

```bash
# バケットを作成
aws s3 mb s3://pwa-storage-test-demo --region ap-northeast-1

# パブリックアクセスブロック設定を無効化
aws s3api put-public-access-block \
    --bucket pwa-storage-test-demo \
    --public-access-block-configuration "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"
```

### 2. 静的ウェブサイトホスティングの有効化

#### マネジメントコンソールから設定する場合

1. 作成したバケットを選択
2. 「プロパティ」タブを開く
3. 「静的ウェブサイトホスティング」セクションで「編集」をクリック
4. 設定：
   - **静的ウェブサイトホスティング**: 有効化
   - **ホスティングタイプ**: 静的ウェブサイトをホストする
   - **インデックスドキュメント**: `index.html`
   - **エラードキュメント**: `index.html` （PWAではSPAとして動作させるため）
5. 「変更を保存」

#### AWS CLIから設定する場合

```bash
aws s3 website s3://pwa-storage-test-demo \
    --index-document index.html \
    --error-document index.html
```

### 3. バケットポリシーの設定

バケットを公開アクセス可能にするため、バケットポリシーを設定します。

#### マネジメントコンソールから設定する場合

1. バケットの「アクセス許可」タブを開く
2. 「バケットポリシー」セクションで「編集」をクリック
3. 以下のJSONポリシーを貼り付け（`pwa-storage-test-demo`は実際のバケット名に置き換え）：

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::pwa-storage-test-demo/*"
        }
    ]
}
```

4. 「変更を保存」

#### AWS CLIから設定する場合

```bash
# policy.jsonファイルを作成
cat > policy.json << 'EOF'
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::pwa-storage-test-demo/*"
        }
    ]
}
EOF

# ポリシーを適用
aws s3api put-bucket-policy \
    --bucket pwa-storage-test-demo \
    --policy file://policy.json
```

### 4. ファイルのアップロード

#### マネジメントコンソールからアップロードする場合

1. バケットの「オブジェクト」タブを開く
2. 「アップロード」をクリック
3. 以下のファイルをドラッグ&ドロップまたは選択：
   - `index.html`
   - `styles.css`
   - `app.js`
   - `service-worker.js`
   - `manifest.json`
   - `icon-192.png`
   - `icon-512.png`
4. アクセス許可の設定はデフォルトのままでOK（バケットポリシーでアクセス制御）
5. 「アップロード」をクリック

**注意**: バケットでACLが無効化されている場合、個別のオブジェクトにACLを設定する必要はありません。手順3で設定したバケットポリシーにより、すべてのオブジェクトが公開アクセス可能になります。

#### AWS CLIからアップロードする場合

```bash
# プロジェクトディレクトリに移動
cd ./pwa調査/test_app

# ファイルを一括アップロード
# 注意: --acl オプションは使用しません（バケットポリシーでアクセス制御）
aws s3 sync . s3://pwa-storage-test-demo \
    --exclude "*.md" \
    --exclude ".git/*" \
    --exclude ".DS_Store" \
    --exclude "icon.svg" \
    --exclude "policy.json"

# Content-Typeの個別設定（必要に応じて）
aws s3 cp manifest.json s3://pwa-storage-test-demo/manifest.json \
    --content-type "application/manifest+json"

aws s3 cp service-worker.js s3://pwa-storage-test-demo/service-worker.js \
    --content-type "application/javascript"
```

**重要**: 最近のS3バケットではACLが無効化されているため、`--acl public-read`オプションは使用しません。代わりに、手順3で設定したバケットポリシーによってパブリックアクセスを制御します。

### 5. CORS設定（必要に応じて）

Service WorkerやManifestファイルが正しく動作するよう、CORS設定を行います。

#### マネジメントコンソールから設定する場合

1. バケットの「アクセス許可」タブを開く
2. 「クロスオリジンリソース共有 (CORS)」セクションで「編集」をクリック
3. 以下のJSON設定を貼り付け：

```json
[
    {
        "AllowedHeaders": [
            "*"
        ],
        "AllowedMethods": [
            "GET",
            "HEAD"
        ],
        "AllowedOrigins": [
            "*"
        ],
        "ExposeHeaders": [],
        "MaxAgeSeconds": 3000
    }
]
```

4. 「変更を保存」

#### AWS CLIから設定する場合

```bash
# cors.jsonファイルを作成
cat > cors.json << 'EOF'
{
    "CORSRules": [
        {
            "AllowedHeaders": ["*"],
            "AllowedMethods": ["GET", "HEAD"],
            "AllowedOrigins": ["*"],
            "ExposeHeaders": [],
            "MaxAgeSeconds": 3000
        }
    ]
}
EOF

# CORS設定を適用
aws s3api put-bucket-cors \
    --bucket pwa-storage-test-demo \
    --cors-configuration file://cors.json
```

### 6. アクセス確認

1. バケットの「プロパティ」タブを開く
2. 「静的ウェブサイトホスティング」セクションで**バケットウェブサイトエンドポイント**を確認
   - 例: `http://pwa-storage-test-demo.s3-website-ap-northeast-1.amazonaws.com`
3. ブラウザでエンドポイントURLにアクセス

### 7. HTTPS対応（推奨）

S3の静的ウェブサイトホスティングはHTTPのみです。PWAはHTTPSが必須のため、CloudFrontを使用してHTTPS化します。

#### CloudFrontディストリビューションの作成

1. CloudFrontコンソールを開く
2. 「ディストリビューションを作成」をクリック
3. 設定：
   - **オリジンドメイン**: S3バケットのウェブサイトエンドポイント（バケット自体ではなく）
     - 例: `pwa-storage-test-demo.s3-website-ap-northeast-1.amazonaws.com`
   - **プロトコル**: HTTP only
   - **ビューワープロトコルポリシー**: Redirect HTTP to HTTPS
   - **キャッシュポリシー**: CachingOptimized
   - **代替ドメイン名（CNAME）**: 独自ドメインを使用する場合は設定
   - **SSL証明書**: デフォルトのCloudFront証明書、または独自証明書
   - **デフォルトルートオブジェクト**: `index.html`
4. 「ディストリビューションを作成」

#### AWS CLIから作成する場合

```bash
# distribution-config.jsonを作成（簡略版）
aws cloudfront create-distribution \
    --origin-domain-name pwa-storage-test-demo.s3-website-ap-northeast-1.amazonaws.com \
    --default-root-object index.html
```

5. ディストリビューションのデプロイ完了を待つ（5〜10分程度）
6. CloudFrontのドメイン名（例: `d1234567890.cloudfront.net`）でHTTPSアクセス可能

### 8. カスタムドメインの設定（オプション）

1. Route 53で独自ドメインを管理
2. CloudFrontディストリビューションに代替ドメイン名を追加
3. ACM（AWS Certificate Manager）でSSL証明書を作成
4. Route 53でAレコード（エイリアス）を作成し、CloudFrontディストリビューションを指定

## ファイルの更新方法

### AWS CLIを使用する場合

```bash
# 変更したファイルをアップロード
aws s3 sync . s3://pwa-storage-test-demo \
    --exclude "*.md" \
    --exclude ".git/*" \
    --exclude ".DS_Store" \
    --exclude "icon.svg"

# CloudFrontのキャッシュをクリア（CloudFront使用時）
aws cloudfront create-invalidation \
    --distribution-id YOUR_DISTRIBUTION_ID \
    --paths "/*"
```

## トラブルシューティング

### ACLエラー: "The bucket does not allow ACLs"

このエラーは、S3バケットでACL（Access Control List）が無効化されている場合に発生します。

**解決方法**:
1. AWS CLIコマンドから`--acl public-read`オプションを削除する
2. バケットポリシー（手順3）を正しく設定して、パブリックアクセスを許可する
3. ファイルをアップロードする際、個別のACL設定は不要

```bash
# ❌ エラーが発生するコマンド
aws s3 sync . s3://bucket-name --acl public-read

# ✓ 正しいコマンド
aws s3 sync . s3://bucket-name
```

バケットポリシーで全オブジェクトへのパブリック読み取りアクセスが設定されていれば、個別のACL設定は不要です。

### Service Workerが登録されない
- HTTPSでアクセスしているか確認（localhost以外はHTTPS必須）
- ブラウザのデベロッパーツールでエラーを確認
- Service Workerのパスが正しいか確認

### Manifestが読み込まれない
- Content-Typeが`application/manifest+json`に設定されているか確認
- ブラウザのデベロッパーツール → Application → Manifestで確認

### アイコンが表示されない
- アイコンファイルが正しくアップロードされているか確認
- ブラウザのデベロッパーツールでネットワークエラーを確認

### ファイルにアクセスできない（403 Forbidden）
- バケットポリシー（手順3）が正しく設定されているか確認
- パブリックアクセスブロック設定が無効になっているか確認
- バケットポリシーのバケット名（ARN）が正しいか確認

### データが7日以内に削除される
- StorageManagerで永続化ストレージをリクエスト
- ブラウザの設定でサイトデータの削除が有効になっていないか確認
- 定期的にサイトにアクセスすることでデータ保持期間がリセットされる場合がある

## 7日間テストの実施方法

1. アプリにアクセスし、「トラッキング開始」ボタンをクリック
2. LocalStorageとIndexedDBにテストデータを保存
3. 「永続化ストレージをリクエスト」をクリック
4. 毎日アプリにアクセスして経過日数を確認
5. 7日経過後、データが保持されているか確認
6. ブラウザの種類（Chrome、Safari、Firefox等）で動作を比較

## 参考情報

- [AWS S3 静的ウェブサイトホスティング](https://docs.aws.amazon.com/ja_jp/AmazonS3/latest/userguide/WebsiteHosting.html)
- [PWA ベストプラクティス](https://web.dev/progressive-web-apps/)
- [Service Worker API](https://developer.mozilla.org/ja/docs/Web/API/Service_Worker_API)
- [Storage API](https://developer.mozilla.org/ja/docs/Web/API/Storage_API)
- [IndexedDB API](https://developer.mozilla.org/ja/docs/Web/API/IndexedDB_API)
