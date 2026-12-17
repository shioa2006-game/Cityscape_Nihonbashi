# 使用素材と制作方法

## 公開都市モデル

国土交通省 [Project PLATEAU 配信サービス](https://docs.plateauview.mlit.go.jp/datasets/3d-tiles/) の「3D都市モデル（Project PLATEAU）中央区（2025年度）」および「3D都市モデル（Project PLATEAU）千代田区（2025年度）」の建築物 LOD1 を加工して作成しました。[オープンデータの利用案内](https://www.mlit.go.jp/plateau/start-guide/)も参照してください。

- [中央区の元タイル](https://assets.cms.plateau.reearth.io/assets/cf/ccca91-acfc-4e01-b114-a56f63c2cd6b/13102_chuo-ku_pref_2025_citygml_1_op_bldg_3dtiles_13102_chuo-ku_lod1/tileset.json)
- [千代田区の元タイル](https://assets.cms.plateau.reearth.io/assets/3f/e07412-5455-40c0-9f64-2ac43086a209/13101_chiyoda-ku_pref_2025_citygml_1_op_bldg_3dtiles_13101_chiyoda-ku_lod1/tileset.json)

地球中心の座標を日本橋付近の局所座標に変換し、外周と高さを抽出して 0.1 m 刻みに丸めました。橋と中央通り沿いの再制作範囲を除き、[plateau.json](./assets/plateau.json) に収録しました。壁面、窓の配置や色、屋根は簡略化して生成しています。

## 形状の参考資料

- [道路行政セミナー「日本橋架橋100年」](https://www.hido.or.jp/14gyousei_backnumber/2011data/1110/1110nihombashi_100th.pdf) の橋長 49.091 m、幅員 27.273 m と、[ガスミュージアムの橋灯の解説](https://www.gasmuseum.jp/blog/20230512/) を参照しました。
- 歴史的建築の意匠は [日本橋三越本店](https://www.mistore.jp/store/nihombashi/shops.html)、[三井本館の装飾](https://www.mitsuitower.jp/mitsuimainbuilding90th/fragments/)、[日本橋髙島屋](https://www.takashimaya.co.jp/column/post/2633443/) を参考にしました。
- 駅の案内は東京メトロ [三越前駅](https://www.tokyometro.jp/station/mitsukoshimae/index.html) と [日本橋駅](https://www.tokyometro.jp/station/nihombashi/index.html) を参照しました。出口の配置や店舗の表示はモデル向けに調整しています。

## テクスチャと実行環境

- 路面には Poly Haven の [Asphalt 02](https://polyhaven.com/a/asphalt_02)、歩道には Charlotte Baglioni の [Concrete Pavement 02](https://polyhaven.com/a/concrete_pavement_02) のカラー、法線、粗さのマップを使用しています。アスファルトの色むらやタイヤ跡、補修の境界、標示のかすれ、点字ブロックはプログラムで追加しました。
- 石材と金属は [Scuffed Cement](https://polyhaven.com/a/scuffed_cement) を色調補正し、壁面の目地や金属の汚れを追加しています。高架のコンクリートには [Concrete Wall 009](https://polyhaven.com/a/concrete_wall_009) を使用しています。
- 屋外の光と空には [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) の HDRI を使用しています。上記の Poly Haven の素材はすべて [CC0](https://polyhaven.com/license) です。
- 車体、車輪、ナンバープレート、車内、歩行者の頭部や衣服、持ち物、歩行動作はこのプロジェクト用にコードで制作しました。車番と人物は架空です。
- [Three.js](https://threejs.org/) r180 を使用しています。MIT ライセンスと著作権表示は `index.html` に同梱しています。
- 場所選択のサムネイルはこの3Dモデルをブラウザで描画して撮影したものです。
- [店舗テクスチャ stores.png](./assets/stores.png) は内蔵の image_gen で生成した架空の店舗6種類です。

### 店舗テクスチャ生成時のプロンプト

```text
Use case: photorealistic environment textures for a high-end 3D city model. Generate a SQUARE 2048x2048 architectural texture atlas. Fill the entire frame with exactly SIX equal-height horizontal strips stacked vertically with zero gap, no border. Each horizontal strip is one complete DIFFERENT 6:1 aspect-ratio street-level Japanese shop window, seen perfectly straight on, a flat orthographic rectified photograph of the ground floor glazings ONLY of various prestigious Japanese downtown Nihonbashi stores. Strips touch each other and every edge. Each storefront extends full width of the image, brilliantly detailed with warm backlit interiors and realistic glass in a neutral shaded daytime exterior. Full bleed, no pavement, no street, no sky, no trees, no people, no cars, no columns or foreground obstructions, absolutely no angles or corners. No tall fascias, a very narrow header and threshold at edges of each strip. TOP to BOTTOM: first traditional dark wood and glass Tokyo wagashi sweets boutique, display cases full of colourful neatly boxed gifts, lanterns, sparse Japanese writing on noren. Second elegant luxury fashion department windows displaying bags mannequins and clothes on illuminated podiums, in cream and brass. Third modern upmarket glass Japanese cafe with dark windows and warm pendant lights, tables and menu. Fourth large upscale stylish urban bookstore with richly detailed shelves under spot lighting. Fifth traditional Japanese restaurant with timber wood grille, indigo blue noren, small hand painted Japanese menu slips, creamy paper lanterns. Sixth upscale glass-fronted light modern convenience store, densely stocked shelves and drink fridges visible. Six flat seamless photo-real texture strips, identical height each. Straight horizontals and verticals, high micro detail, deep shadows, sharp textures for 3d game engine.
```

### 百貨店と歩行者の追加テクスチャ

内蔵の image_gen で次の画像をそれぞれ新規生成しました。比較ページとプレビューには散策版をブラウザで描画した画像を使っています。

- [showcases.png](./assets/showcases.png) は陳列8種類とロビー1種類の画像です。3行3列に並んだ各区画を、ショーウィンドウ奥の面に割り当てています。
- [personFace.png](./assets/personFace.png) は架空の成人4人の顔を2行2列に並べた画像です。各区画を立体の顔の形に合わせてマッピングしています。

#### 陳列画像のプロンプト

```text
Use case: photographic textures for use on the back walls of realistic 3D Japanese department store vitrines. Create a large square 2048x2048 image divided into EXACTLY 3 columns and 3 rows of edge-to-edge SQUARE photographs of NINE different luxury window display interiors, nine perfectly equal squares touching with NO spacing, no borders. Straight on rectified orthographic view looking into each window. Each cell must be a whole scene of its own, filling the frame. High-end fashion retail visual merchandising in sophisticated historic Tokyo department stores in Nihonbashi. Full height vitrines, with low raised podiums and several recessed warm ceiling track spotlights. Realistic photographed materials. Indirect lighting with dark shadows, glossy surfaces and gentle highlights, subtle reflections. Natural elegant subtle hues. No glass panes or window frames, no signage, no lettering, no logos, no outside walls, no street, no pedestrians, no text, no watermarks.
Top row from left: 1) full length headless mannequins dressed in sumptuous deep red and gold floral Japanese silk kimonos on wooden platforms with rich taupe folding screens and a single branch of pink blossoms; 2) a contemporary sculptural window display with leather handbags in burgundy, camel and cream on podiums against a cream backdrop, warm brass and artistic paper florals; 3) dark walnut vintage Japanese luxury watch interior with display cases, small watches under spotlights and an elegant large analog wristwatch on a dark blue ad.
Middle row: 4) three faceless mannequins wearing designer trench coats and elegant neutral tailoring, green and ochre plants, luminous travertine background; 5) a luxury perfume maison's collection of many small beautiful detailed perfume bottles, lit glass cabinets and mirrors, giant pink tulip backdrop; 6) minimal Japanese gallery of fine silver decorated deep blue porcelain vases and thin stem ikebana, dramatically backlit with a copper leaf wall and dramatic shadow.
Bottom row: 7) warm, brightly illuminated grand Japanese department store ground floor lobby with cream marble, glass display counters, brass trim, reflected ceiling lights, a view deep into the store, no people; 8) richly lit traditional Japanese lacquerware display on dark wooden shelves, craft objects, red lacquer bowls and gold fans on an indigo background; 9) elegant women's outfit window with three faceless mannequins in light ivory and burgundy dresses framed by a single autumn Japanese maple branch and a pale softly lit tan backdrop. Consistent refined professional photographic style, sharp, ample detail, realistic. 3 x 3 equal grid NO gaps.
```

#### 顔画像のプロンプト

```text
Use case: original video game character facial texture maps. One square image, 2x2 montage of exactly FOUR different photorealistic close-up front-facing faces of ordinary fictional Japanese adult pedestrians. Each cell completely fills one quarter with no borders or spacing, square tightly cropped at chin and forehead, each pair of eyes centered around 34% and 66% across its own cell, at 50% of cell height. Forehead ends at top crop, chin ends at bottom, face fills frame. Both women have hair pulled completely back behind the ears with a bare forehead, men have neat very short black hair brushed back. No glasses, no mustaches, no facial hair, no bangs, no jewelry. Mouths closed, expressions neutral relaxed. Looking directly into lens in each square, perfectly symmetrical straight-on view, level camera. TOP LEFT a 26-year old Japanese woman with round chin. TOP RIGHT a 46-year old Japanese woman with a longer face and delicate smile lines. BOTTOM LEFT a clean shaven 31-year old Japanese man, youthful and athletic with dark eyebrows. BOTTOM RIGHT a middle-aged Japanese man aged 52 with broad chin and soft wrinkles. Diffuse white balanced evenly lit softbox, no directional light, no highlights, zero harsh shadows, realistic unretouched pores, subtle skin color variation, no makeup, anatomically accurate facial features. Light midtone skin-colored neutral background visible in tiny corners only. No neck or shoulders, no typography, no captions. All 4 equally sized square face crops in a strict 2x2 grid.
```
