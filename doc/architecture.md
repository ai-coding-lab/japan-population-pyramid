# アーキテクチャドキュメント

## ディレクトリ構成

```
japan-population-pyramid/
├── PROMPT.md              # プロジェクト要件
├── README.md              # プロジェクト説明
├── Dockerfile             # コンテナ定義
├── docker-compose.yml     # コンテナ構成
├── nginx.conf             # Webサーバー設定
├── .gitignore
├── doc/
│   └── architecture.md    # 本ドキュメント
└── src/
    ├── index.html         # メインページ
    ├── summary.html       # サマリーページ
    ├── data.js            # 人口データ（国連WPP準拠）
    └── app.js             # アプリケーションロジック
```

## 使用ライブラリ

| ライブラリ | バージョン | 用途 |
|-----------|----------|------|
| Vanilla JS | ES6+ | アプリケーションロジック |
| Canvas API | Native | パーティクル描画 |
| nginx | Alpine | 静的ファイル配信 |

## コンテナレベルのデータフロー

```mermaid
graph LR
    subgraph Docker
        nginx[nginx:alpine]
    end

    Browser[ブラウザ] -->|HTTP :8888| nginx
    nginx -->|静的ファイル| Browser
```

## モジュールレベルのデータフロー

```mermaid
graph TD
    subgraph src/
        data[data.js<br/>人口データ]
        app[app.js<br/>アプリケーション]
        html[index.html<br/>UI/HUD]
    end

    data -->|POPULATION_DATA| app
    app -->|DOM更新| html
    app -->|Canvas描画| html

    subgraph app.js
        PE[ParticleEngine]
        PV[PopulationVisualization]
    end

    PV -->|updateTargets| PE
    PE -->|draw| Canvas
```

## クラス構成

```mermaid
classDiagram
    class ParticleEngine {
        -canvas: HTMLCanvasElement
        -ctx: CanvasRenderingContext2D
        -particles: Particle[]
        -maxParticles: number
        +resize()
        +initParticles()
        +updateTargets(data, year)
        +update(deltaTime)
        +draw(cameraShake, warningLevel)
    }

    class PopulationVisualization {
        -engine: ParticleEngine
        -currentYear: number
        -isPaused: boolean
        -cameraShake: Object
        -warningLevel: number
        +init()
        +togglePause()
        +updateVisualization()
        +updateCamera()
        +animate(timestamp)
    }

    class POPULATION_DATA {
        +ageGroups: string[]
        +years: Object
        +getMetrics(year)
        +calculateMedianAge(data)
        +getInterpolatedData(year)
    }

    PopulationVisualization --> ParticleEngine
    PopulationVisualization --> POPULATION_DATA
```

## パーティクル物理

```mermaid
stateDiagram-v2
    [*] --> Active: 初期化
    Active --> Moving: updateTargets
    Moving --> Moving: 目標位置へ追従
    Moving --> Decay: year > 2020 && ageGroup >= 13
    Decay --> Falling: 重力適用
    Falling --> Reset: 画面外
    Reset --> Active
```

## HUD表示要素

| 要素 | 位置 | 更新タイミング |
|------|------|---------------|
| 西暦 | 上部中央 | 毎年 |
| 人口 | 左上 | 毎年 |
| 高齢化率 | 右上 | 毎年 |
| 中央値年齢 | 左下 | 毎年 |
| 従属人口比率 | 右下 | 毎年 |
| 警告グリッド | 全面 | 高齢化率 > 28% |

## 警告レベル

```mermaid
graph LR
    A[高齢化率] -->|< 28%| B[通常表示]
    A -->|28% - 43%| C[警告グリッド<br/>opacity: 0-100%]
    C -->|カメラシェイク| D[画面揺れ]
```
