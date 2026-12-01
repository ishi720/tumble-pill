# tumble-pill

玉の入ったカプセルが転がるだけ

- 描画：Three.js
- 物理演算：Rapier（2D）
- 画面：Svelte 5 + Vite

## 動かし方

```sh
npm install
npm run dev
```

## ファイル構成

| ファイル | 内容 |
| --- | --- |
| `src/App.svelte` | 画面全体と、坂の角度・半透明／不透明の操作 |
| `src/lib/Stage.svelte` | 描画と物理演算のループ、カメラ |
| `src/lib/capsule.js` | カプセルと玉の物理演算（プリズマティックジョイントでつなぐ） |
| `src/lib/capsuleView.js` | カプセルと玉の見た目 |
| `src/lib/course.js` | 段差が続くコースの床 |
