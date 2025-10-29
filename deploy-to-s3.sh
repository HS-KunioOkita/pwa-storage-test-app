#!/bin/bash

# PWAアプリをS3にデプロイするスクリプト
# 使い方: ./deploy-to-s3.sh <バケット名> [リージョン]

set -e

# 引数チェック
if [ $# -lt 1 ]; then
    echo "使い方: $0 <バケット名> [リージョン]"
    echo "例: $0 pwa-storage-test-demo ap-northeast-1"
    exit 1
fi

BUCKET_NAME=$1
REGION=${2:-ap-northeast-1}

echo "=========================================="
echo "PWA Storage Test - S3デプロイスクリプト"
echo "=========================================="
echo "バケット名: $BUCKET_NAME"
echo "リージョン: $REGION"
echo "=========================================="

# 1. バケットの存在確認
echo ""
echo "[1/6] バケットの存在確認..."
if aws s3 ls "s3://$BUCKET_NAME" 2>&1 | grep -q 'NoSuchBucket'; then
    echo "バケットが存在しません。作成しますか？ (y/n)"
    read -r answer
    if [ "$answer" = "y" ]; then
        echo "バケットを作成中..."
        aws s3 mb "s3://$BUCKET_NAME" --region "$REGION"
        echo "✓ バケットを作成しました"
    else
        echo "処理を中断しました"
        exit 1
    fi
else
    echo "✓ バケットが存在します"
fi

# 2. パブリックアクセスブロック設定
echo ""
echo "[2/6] パブリックアクセスブロック設定..."
aws s3api put-public-access-block \
    --bucket "$BUCKET_NAME" \
    --public-access-block-configuration "BlockPublicAcls=false,IgnorePublicAcls=false,BlockPublicPolicy=false,RestrictPublicBuckets=false"
echo "✓ パブリックアクセスブロック設定を更新しました"

# 3. 静的ウェブサイトホスティング有効化
echo ""
echo "[3/6] 静的ウェブサイトホスティング有効化..."
aws s3 website "s3://$BUCKET_NAME" \
    --index-document index.html \
    --error-document index.html
echo "✓ 静的ウェブサイトホスティングを有効化しました"

# 4. バケットポリシー設定
echo ""
echo "[4/6] バケットポリシー設定..."
cat > /tmp/s3-policy.json << EOF
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "PublicReadGetObject",
            "Effect": "Allow",
            "Principal": "*",
            "Action": "s3:GetObject",
            "Resource": "arn:aws:s3:::$BUCKET_NAME/*"
        }
    ]
}
EOF

aws s3api put-bucket-policy \
    --bucket "$BUCKET_NAME" \
    --policy file:///tmp/s3-policy.json
rm /tmp/s3-policy.json
echo "✓ バケットポリシーを設定しました"

# 5. CORS設定
echo ""
echo "[5/6] CORS設定..."
cat > /tmp/s3-cors.json << EOF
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

aws s3api put-bucket-cors \
    --bucket "$BUCKET_NAME" \
    --cors-configuration file:///tmp/s3-cors.json
rm /tmp/s3-cors.json
echo "✓ CORS設定を行いました"

# 6. ファイルのアップロード
echo ""
echo "[6/6] ファイルをアップロード中..."

# 通常のファイルをアップロード（ACLオプションなし）
aws s3 sync . "s3://$BUCKET_NAME" \
    --exclude "*.md" \
    --exclude ".git/*" \
    --exclude ".DS_Store" \
    --exclude "icon.svg" \
    --exclude "*.sh" \
    --exclude "policy.json" \
    --exclude "cors.json"

# manifest.jsonとservice-worker.jsのContent-Typeを明示的に設定
aws s3 cp manifest.json "s3://$BUCKET_NAME/manifest.json" \
    --content-type "application/manifest+json"

aws s3 cp service-worker.js "s3://$BUCKET_NAME/service-worker.js" \
    --content-type "application/javascript"

echo "✓ ファイルのアップロードが完了しました"

# 完了メッセージ
echo ""
echo "=========================================="
echo "デプロイが完了しました！"
echo "=========================================="
echo ""
echo "ウェブサイトURL:"
echo "http://$BUCKET_NAME.s3-website-$REGION.amazonaws.com"
echo ""
echo "注意: PWAの完全な動作にはHTTPSが必要です。"
echo "CloudFrontを使用してHTTPS化することを推奨します。"
echo "詳細は S3_DEPLOYMENT.md を参照してください。"
echo ""
echo "=========================================="
