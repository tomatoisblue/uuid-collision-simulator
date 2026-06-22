# AGENTS.md

## プロジェクト概要
UUID衝突シミュレーター - 貧弱なエントロピー源を用いたUUID生成で、衝突が発生することを可視化するWebアプリ。

## 技術スタック
- バックエンド: Node.js + Express
- フロントエンド: プレーンHTML/CSS/JS
- コンテナ: Docker (node:20-alpine)

## プロジェクト構成
```
/
├── AGENTS.md          # 本ファイル
├── Dockerfile
├── package.json
├── .dockerignore
└── src/
    ├── server.js      # Expressサーバー
    ├── generators.js  # UUID生成器（5パターン）
    └── public/
        └── index.html # フロントエンドUI
```

## 開発ルール

### パッケージ管理
- `package.json` を手動編集する。`npm install` は使わない。
- 依存は `express` のみ。

### コードスタイル
- JavaScriptは素のNode.js機能のみ使用（TypeScript不使用）。
- コメントは日本語で必要最小限に。
- インデントはスペース2個。

### 起動・動作確認
```bash
# ローカル起動
npm start

# Docker起動
docker build -t uuid-sim .
docker run -p 3000:3000 uuid-sim
```

### Gitルール
- 意味のある単位でコミットする。
- コミットメッセージは日本語で簡潔に。
- `.gitignore` は `node_modules/` を必ず含める。

### 動作確認
- `curl -X POST http://localhost:3000/api/generate -H "Content-Type: application/json" -d '{"pattern":"math-random","count":10000}'` でAPIテスト。
