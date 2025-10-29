const QRCode = require('qrcode');
const fs = require('fs');

// QRコードを生成するURL
const url = 'http://pwa-storage-test-demo.s3-website-ap-northeast-1.amazonaws.com';

// PNG画像として保存
QRCode.toFile('qrcode.png', url, {
    errorCorrectionLevel: 'H',
    type: 'png',
    quality: 0.95,
    margin: 2,
    width: 512,
    color: {
        dark: '#000000',
        light: '#FFFFFF'
    }
}, function (err) {
    if (err) throw err;
    console.log('✓ QRコードを生成しました: qrcode.png');
    console.log('URL:', url);
});

// SVG形式でも保存
QRCode.toString(url, {
    errorCorrectionLevel: 'H',
    type: 'svg',
    margin: 2
}, function (err, svg) {
    if (err) throw err;
    fs.writeFileSync('qrcode.svg', svg);
    console.log('✓ QRコードを生成しました: qrcode.svg');
});

// ターミナルにも表示
QRCode.toString(url, {
    type: 'terminal',
    errorCorrectionLevel: 'L',
    small: true
}, function (err, string) {
    if (err) throw err;
    console.log('\nターミナル表示:');
    console.log(string);
});
