"""Make an offline comparison using matched screenshots produced by views.py."""
from pathlib import Path
from base64 import b64encode
import json

shots = [
    (0, '三越前', '上階のガラスには、向かいの建物と空が映ります。'),
    (16, 'タクシー', 'ボンネットの曲面、透明な窓越しに見える運転席、前照灯とホイールの造形を見比べられます。'),
    (15, '歩行者', '従来は手前で消えていた歩行者が、すれ違う距離でも見えるようになりました。'),
    (9, '車道', '車輪がよく通る部分の色の差や、アスファルトの継ぎ目、白線のかすれを加えました。'),
    (2, '飾り窓', 'ガラスの奥には時計や陶器が並び、手前には車道と向かいの街並みが映ります。'),
    (3, '日本橋', '欄干の石材、青銅の街灯、高架のコンクリートにそれぞれ異なる表面の質感を付けました。'),
    (11, '髙島屋', '夕日が当たる外壁と、ガラスが反射する空の色を見比べられます。'),
]

def shot(stage, i):
    path = Path('work') / ('full'+stage) / f'{i}.jpg'
    return 'data:image/jpeg;base64,'+b64encode(path.read_bytes()).decode()

data=[[label,note,shot('before',i),shot('after',i)] for i,label,note in shots]
template=Path('tests/compare.html').read_text(encoding='utf-8-sig')
Path('comparison.html').write_text(template.replace('/*SHOTS*/',json.dumps(data,ensure_ascii=False)),encoding='utf-8')
