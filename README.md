# UUID衝突シミュレーター

貧弱なエントロピー源を用いたUUID生成で衝突が発生することを可視化するWebアプリ。

## 起動方法

```bash
# ローカル
npm start

# Docker
docker build -t uuid-sim .
docker run -p 3000:3000 uuid-sim
```

ブラウザで `http://localhost:3000` を開く。

## エントロピーパターン

| パターン | 仕組み | 1万件の衝突率 |
|---------|--------|-------------|
| Math.random() | 4096個のプールからランダム選択 | ~62% |
| 線形合同法(LCG) | 12bit LCG（周期4096） | ~80% |
| 時刻のみ | `Date.now()` のみ（同一msで全衝突） | ~99% |
| カウンタのみ | 10bitカウンタ（周期1024） | ~90% |
| crypto.randomUUID() | 暗号論的乱数 UUID v4（対照群） | 0% |
| UUID v7 | RFC 9562（タイムスタンプ+74bit乱数） | 0% |

## API

```bash
curl -X POST http://localhost:3000/api/generate \
  -H "Content-Type: application/json" \
  -d '{"pattern":"lcg","count":10000}'
```

## 技術スタック

- Node.js + Express
- プレーンHTML/CSS/JS
- Docker (node:20-alpine)
