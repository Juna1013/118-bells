# 元素の鐘 🔔

元素の鐘は、水素からオガネソンまで118の元素でできた除夜の鐘を撞き、音と姿の違いを聞き比べる 3D 作品です。

![元素の鐘](./export/ogp.jpg)

そのまま鐘にしたら何が起きるか（砕ける、錆びる、燃える、散る）と、その対策を、重さや熱の計算をもとに見せます。

## Demo 🌐

ブラウザでそのまま遊べます。音が出ます。

- <https://118-bells.vercel.app/>

URL の末尾で、最初に表示する鐘を選べます。

- 元素: 原子番号、元素記号、元素名のどれでも指定できます (例: [`#79`](https://118-bells.vercel.app/#79)、[`#Au`](https://118-bells.vercel.app/#Au)、[`#金`](https://118-bells.vercel.app/#金))
- 青銅の鐘: [`#bronze`](https://118-bells.vercel.app/#bronze)

## Controls 🎮

| 操作 | 動き |
| --- | --- |
| 「撞く」ボタン、`Space`、`Enter` | 鐘を撞く (長押しで撞木を引き、離すと撞く) |
| `←` `→` | 前の元素、次の元素へ移る |
| ドラッグ | 視点を回す |
| ホイール、ピンチ | 拡大、縮小 |

## Setup locally 🖥️

元素の鐘をローカルで立ち上げる場合は以下の手順に従ってください。

### Attention

- ビルドや依存パッケージのインストールは不要です。
- 手順 2 では [Python 3](https://www.python.org) を使いますが、静的ファイルを配信できるサーバーなら何でも構いません。
- [Three.js](https://threejs.org) とフォントを CDN から読み込むため、インターネット接続が必要です。

### 1. clone git repository

```bash
git clone "https://github.com/Juna1013/118-bells" && cd "./118-bells"
```

### 2. start local server

```bash
python3 -m http.server 8000
```

ブラウザで <http://localhost:8000> を開くと鐘が表示されます。

## Lint 🔍

[Biome](https://biomejs.dev) でコードをチェックします。ファイルは書き換えません。事前に [Node.js](https://nodejs.org) をインストールしておく必要があります。

```bash
npm install
npm run lint
```

## Tools 🛠️

モデルのデータを作り直すときだけ使います。事前に [Node.js](https://nodejs.org) をインストールしておく必要があります。

### bake sculptures

竜頭と鬼瓦の彫刻を計算し、`./sculpt-data.js` に書き出します。

```bash
node tools/bake-sculpt.mjs
```

### export GLB

鐘だけの `bonsho.glb` と、鐘楼込みの `joya-no-kane.glb` を `./export/` に書き出します。[Google Chrome](https://www.google.com/chrome/) が必要です。ローカルサーバーを起動したまま、別のターミナルで実行してください。

```bash
npm install --no-save playwright-core
node tools/export-glb.mjs http://localhost:8000 ./export
```
