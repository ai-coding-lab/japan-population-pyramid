# Japan Population Dynamics 1950-2100

An interactive visualization of Japan's population pyramid transition over 150 years using particle simulation.

日本の人口ピラミッドの150年間の変遷をパーティクルシミュレーションで可視化するWebアプリケーション。

## Features

- **Particle Simulation**: 12,000+ particles representing population distribution
- **Real-time Interpolation**: Smooth transitions between 5-year data points
- **HUD Display**: Population, aging rate, median age, dependency ratio
- **Decay Effect**: Visual representation of population decline after 2020
- **Warning System**: Red grid overlay when aging rate exceeds threshold
- **Camera Work**: Subtle zoom, pan, and shake effects

## Quick Start

```bash
docker compose up -d
# Open http://localhost:8888
```

## Data Source

UN World Population Prospects 2024 (5-year age groups, male/female)

## Controls

- **Tap/Click**: Pause/Resume animation

## Tech Stack

- Vanilla JavaScript
- Canvas API
- Docker + nginx
