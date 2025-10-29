// IndexedDB設定
const DB_NAME = 'PWAStorageTestDB';
const DB_VERSION = 1;
const STORE_NAME = 'testStore';

let db = null;
let deferredPrompt = null; // PWAインストールプロンプト用

// IndexedDBの初期化
function initIndexedDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'key' });
            }
        };
    });
}

// IndexedDB: データ保存
function saveToIndexedDB(key, value) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const data = {
            key: key,
            value: value,
            timestamp: new Date().toISOString()
        };
        const request = store.put(data);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// IndexedDB: データ読み込み
function loadFromIndexedDB(key) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(key);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// IndexedDB: 全データ取得
function getAllFromIndexedDB() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// IndexedDB: 全削除
function clearIndexedDB() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// LocalStorage: 全データ表示
function displayLocalStorageData() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        data[key] = localStorage.getItem(key);
    }
    document.getElementById('ls-data').textContent = JSON.stringify(data, null, 2) || '(データなし)';
}

// IndexedDB: 全データ表示
async function displayIndexedDBData() {
    try {
        const data = await getAllFromIndexedDB();
        document.getElementById('idb-data').textContent = JSON.stringify(data, null, 2) || '(データなし)';
    } catch (error) {
        console.error('IndexedDB data display error:', error);
        document.getElementById('idb-data').textContent = 'エラー: ' + error.message;
    }
}

// StorageManagerの情報を表示
async function updateStorageInfo() {
    if (navigator.storage && navigator.storage.estimate) {
        try {
            const estimate = await navigator.storage.estimate();
            const usage = (estimate.usage / 1024 / 1024).toFixed(2);
            const quota = (estimate.quota / 1024 / 1024).toFixed(2);
            document.getElementById('storage-usage').textContent = `${usage} MB`;
            document.getElementById('storage-quota').textContent = `${quota} MB`;
        } catch (error) {
            console.error('Storage estimate error:', error);
            document.getElementById('storage-usage').textContent = 'エラー';
            document.getElementById('storage-quota').textContent = 'エラー';
        }
    } else {
        document.getElementById('storage-usage').textContent = '非対応';
        document.getElementById('storage-quota').textContent = '非対応';
    }

    if (navigator.storage && navigator.storage.persisted) {
        try {
            const isPersisted = await navigator.storage.persisted();
            document.getElementById('persistent-status').textContent = isPersisted ? '有効' : '無効';
            document.getElementById('persistent-status').style.color = isPersisted ? '#4CAF50' : '#FF9800';
        } catch (error) {
            console.error('Persistence check error:', error);
            document.getElementById('persistent-status').textContent = 'エラー';
        }
    } else {
        document.getElementById('persistent-status').textContent = '非対応';
    }
}

// 永続化ストレージをリクエスト
async function requestPersistentStorage() {
    if (navigator.storage && navigator.storage.persist) {
        try {
            const isPersisted = await navigator.storage.persist();
            alert(isPersisted ? '永続化ストレージが有効になりました' : '永続化ストレージのリクエストが拒否されました');
            await updateStorageInfo();
        } catch (error) {
            console.error('Persist request error:', error);
            alert('エラー: ' + error.message);
        }
    } else {
        alert('このブラウザはStorageManager.persist()をサポートしていません');
    }
}

// トラッキング開始
function initializeTracking() {
    const now = new Date().toISOString();

    if (!localStorage.getItem('firstSaveDate')) {
        localStorage.setItem('firstSaveDate', now);
    }
    localStorage.setItem('lastUpdateDate', now);

    updateTrackingDisplay();
    alert('トラッキングを開始しました。定期的にこのページを訪問して経過日数を確認してください。');
}

// トラッキング情報の表示
function updateTrackingDisplay() {
    const firstSaveDate = localStorage.getItem('firstSaveDate');
    const lastUpdateDate = localStorage.getItem('lastUpdateDate');

    if (firstSaveDate) {
        const firstDate = new Date(firstSaveDate);
        const lastDate = new Date(lastUpdateDate);
        const now = new Date();

        document.getElementById('first-save-date').textContent = firstDate.toLocaleString('ja-JP');
        document.getElementById('last-update-date').textContent = lastDate.toLocaleString('ja-JP');

        const daysElapsed = Math.floor((now - firstDate) / (1000 * 60 * 60 * 24));
        const hoursElapsed = Math.floor((now - firstDate) / (1000 * 60 * 60));

        let elapsedText = `${daysElapsed}日 (${hoursElapsed}時間)`;
        if (daysElapsed >= 7) {
            elapsedText += ' ✓ 7日以上経過';
            document.getElementById('days-elapsed').style.color = '#4CAF50';
            document.getElementById('days-elapsed').style.fontWeight = 'bold';
        }

        document.getElementById('days-elapsed').textContent = elapsedText;
    } else {
        document.getElementById('first-save-date').textContent = '-';
        document.getElementById('last-update-date').textContent = '-';
        document.getElementById('days-elapsed').textContent = '-';
    }
}

// Service Workerの登録
async function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('service-worker.js');
            console.log('Service Worker registered:', registration);
            document.getElementById('sw-status').textContent = '登録済み';
            document.getElementById('sw-status').style.color = '#4CAF50';
        } catch (error) {
            console.error('Service Worker registration failed:', error);
            document.getElementById('sw-status').textContent = '登録失敗';
            document.getElementById('sw-status').style.color = '#f44336';
        }
    } else {
        document.getElementById('sw-status').textContent = '非対応';
        document.getElementById('sw-status').style.color = '#FF9800';
    }
}

// 初期化
async function init() {
    try {
        await initIndexedDB();
        await registerServiceWorker();
        await updateStorageInfo();
        displayLocalStorageData();
        await displayIndexedDBData();
        updateTrackingDisplay();
        checkPWAInstallability();
        checkIOSInstall();
    } catch (error) {
        console.error('Initialization error:', error);
        alert('初期化エラー: ' + error.message);
    }
}

// PWAインストール可能性をチェック
function checkPWAInstallability() {
    console.log('=== PWA Installability Check ===');
    console.log('HTTPS:', window.location.protocol === 'https:' || window.location.hostname === 'localhost');
    console.log('Service Worker support:', 'serviceWorker' in navigator);
    console.log('Manifest link:', document.querySelector('link[rel="manifest"]') !== null);
    console.log('Current URL:', window.location.href);
    console.log('Is iOS:', isIOS());
    console.log('Is in standalone mode:', isInStandaloneMode());

    // manifest.jsonを取得して確認
    fetch('manifest.json')
        .then(response => response.json())
        .then(manifest => {
            console.log('Manifest loaded:', manifest);
        })
        .catch(error => {
            console.error('Manifest load error:', error);
        });
}

// iOS判定
function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}

// スタンドアロンモード（インストール済み）判定
function isInStandaloneMode() {
    return ('standalone' in window.navigator) && (window.navigator.standalone);
}

// iOSインストールプロンプトの表示
function showIOSInstallPrompt() {
    const prompt = document.getElementById('ios-install-prompt');
    if (prompt) {
        prompt.style.display = 'block';

        // プロンプトの外側をクリックしたら閉じる
        prompt.addEventListener('click', (e) => {
            if (e.target === prompt) {
                hideIOSInstallPrompt();
            }
        });
    }
}

// iOSインストールプロンプトを非表示
function hideIOSInstallPrompt() {
    const prompt = document.getElementById('ios-install-prompt');
    if (prompt) {
        prompt.style.display = 'none';
    }
}

// iOSインストールチェック
function checkIOSInstall() {
    if (isIOS() && !isInStandaloneMode()) {
        console.log('iOS detected and not installed. Showing install prompt after 2 seconds...');
        // 2秒後にプロンプトを表示
        setTimeout(() => {
            showIOSInstallPrompt();
        }, 2000);
    }
}

// イベントリスナーの設定
document.addEventListener('DOMContentLoaded', () => {
    init();

    // LocalStorage
    document.getElementById('ls-save').addEventListener('click', () => {
        const key = document.getElementById('ls-key').value.trim();
        const value = document.getElementById('ls-value').value.trim();

        if (!key) {
            alert('キーを入力してください');
            return;
        }

        try {
            localStorage.setItem(key, value);
            localStorage.setItem('lastUpdateDate', new Date().toISOString());
            displayLocalStorageData();
            updateTrackingDisplay();
            alert('LocalStorageに保存しました');
        } catch (error) {
            alert('保存エラー: ' + error.message);
        }
    });

    document.getElementById('ls-load').addEventListener('click', () => {
        const key = document.getElementById('ls-key').value.trim();

        if (!key) {
            alert('キーを入力してください');
            return;
        }

        const value = localStorage.getItem(key);
        if (value !== null) {
            document.getElementById('ls-value').value = value;
            alert('データを読み込みました');
        } else {
            alert('指定されたキーのデータが見つかりません');
        }
    });

    document.getElementById('ls-clear').addEventListener('click', () => {
        if (confirm('LocalStorageの全データを削除しますか?')) {
            localStorage.clear();
            displayLocalStorageData();
            updateTrackingDisplay();
            alert('LocalStorageをクリアしました');
        }
    });

    // IndexedDB
    document.getElementById('idb-save').addEventListener('click', async () => {
        const key = document.getElementById('idb-key').value.trim();
        const value = document.getElementById('idb-value').value.trim();

        if (!key) {
            alert('キーを入力してください');
            return;
        }

        try {
            await saveToIndexedDB(key, value);
            await displayIndexedDBData();
            alert('IndexedDBに保存しました');
        } catch (error) {
            alert('保存エラー: ' + error.message);
        }
    });

    document.getElementById('idb-load').addEventListener('click', async () => {
        const key = document.getElementById('idb-key').value.trim();

        if (!key) {
            alert('キーを入力してください');
            return;
        }

        try {
            const data = await loadFromIndexedDB(key);
            if (data) {
                document.getElementById('idb-value').value = data.value;
                alert('データを読み込みました\n保存日時: ' + new Date(data.timestamp).toLocaleString('ja-JP'));
            } else {
                alert('指定されたキーのデータが見つかりません');
            }
        } catch (error) {
            alert('読み込みエラー: ' + error.message);
        }
    });

    document.getElementById('idb-clear').addEventListener('click', async () => {
        if (confirm('IndexedDBの全データを削除しますか?')) {
            try {
                await clearIndexedDB();
                await displayIndexedDBData();
                alert('IndexedDBをクリアしました');
            } catch (error) {
                alert('削除エラー: ' + error.message);
            }
        }
    });

    // StorageManager
    document.getElementById('request-persistent').addEventListener('click', requestPersistentStorage);

    // トラッキング
    document.getElementById('initialize-tracking').addEventListener('click', initializeTracking);

    // iOSインストールプロンプトの閉じるボタン
    const iosPromptClose = document.getElementById('ios-prompt-close');
    if (iosPromptClose) {
        iosPromptClose.addEventListener('click', hideIOSInstallPrompt);
    }

    // PWAインストールボタン
    const installButton = document.getElementById('install-button');
    if (installButton) {
        installButton.addEventListener('click', async () => {
            if (!deferredPrompt) {
                alert('このアプリは既にインストールされているか、インストールできません。');
                return;
            }

            // インストールプロンプトを表示
            deferredPrompt.prompt();

            // ユーザーの選択結果を待つ
            const { outcome } = await deferredPrompt.userChoice;
            console.log(`User response to the install prompt: ${outcome}`);

            if (outcome === 'accepted') {
                console.log('User accepted the install prompt');
            } else {
                console.log('User dismissed the install prompt');
            }

            // プロンプトは一度しか使えないのでクリア
            deferredPrompt = null;
            installButton.style.display = 'none';
        });
    }
});

// PWAインストールプロンプトをキャッチ
window.addEventListener('beforeinstallprompt', (e) => {
    console.log('✅ beforeinstallprompt event FIRED!');

    // デフォルトの動作を防ぐ
    e.preventDefault();

    // 後で使用するためにイベントを保存
    deferredPrompt = e;

    // インストールボタンを表示
    const installButton = document.getElementById('install-button');
    if (installButton) {
        installButton.style.display = 'inline-block';
        console.log('Install button is now visible');
    }

    console.log('beforeinstallprompt event was fired and saved.');
});

// beforeinstallpromptが発火しない場合の診断
setTimeout(() => {
    if (!deferredPrompt) {
        console.warn('⚠️ beforeinstallprompt has NOT been fired after 3 seconds.');
        console.warn('Possible reasons:');
        console.warn('1. App is already installed');
        console.warn('2. Not served over HTTPS (except localhost)');
        console.warn('3. Manifest.json has errors');
        console.warn('4. Service Worker registration failed');
        console.warn('5. Browser does not support PWA installation');
    }
}, 3000);

// PWAインストール完了時
window.addEventListener('appinstalled', (evt) => {
    console.log('PWA was installed');
    alert('アプリがインストールされました！ホーム画面から起動できます。');

    // インストールボタンを非表示
    const installButton = document.getElementById('install-button');
    if (installButton) {
        installButton.style.display = 'none';
    }
});
