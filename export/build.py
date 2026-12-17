"""Run python export/build.py from any directory. Requires Chrome and Python Playwright."""
import json
import pathlib
import struct
import subprocess

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
TARGET = ROOT / "Nihonbashi.glb"
BUNDLE = """
  const result = require('esbuild').buildSync({
    entryPoints: ['export/scene.js'], bundle: true, write: false, minify: true,
    format: 'iife', target: 'es2021', charset: 'utf8',
    loader: {'.jpg':'dataurl','.png':'dataurl'}
  });
  process.stdout.write(result.outputFiles[0].contents);
"""


def validate(path):
    size = path.stat().st_size
    with path.open('rb') as f:
        if struct.unpack('<4sII', f.read(12)) != (b'glTF', 2, size):
            raise ValueError('Invalid GLB 2.0 header')
        length, tag = struct.unpack('<I4s', f.read(8))
        if tag != b'JSON' or length % 4:
            raise ValueError('Invalid JSON chunk')
        data = json.loads(f.read(length))
        length, tag = struct.unpack('<I4s', f.read(8))
        if tag != b'BIN\0' or length % 4 or f.tell() + length != size:
            raise ValueError('Invalid binary chunk')
        if len(data['buffers']) != 1 or not 0 <= length - data['buffers'][0]['byteLength'] <= 3:
            raise ValueError('Invalid glTF buffer size')
        if 'uri' in data['buffers'][0] or not all('bufferView' in i for i in data['images']):
            raise ValueError('External resource in GLB')
        for view in data['bufferViews']:
            if view.get('byteOffset', 0) + view['byteLength'] > length:
                raise ValueError('Buffer view exceeds binary chunk')
        roots = [data['nodes'][n] for n in data['scenes'][data['scene']]['nodes']]
        sizes = {node.get('name'):len(node.get('children', [])) for node in roots}
        if sizes.get('中央通り・車両') != 32 or sizes.get('通行人') != 20:
            raise ValueError('Missing vehicles or pedestrians')
        for m in data['materials']:
            pbr = m.get('pbrMetallicRoughness', {})
            factors = pbr.get('baseColorFactor', []) + [pbr.get('metallicFactor', 1),pbr.get('roughnessFactor', 1)]
            if any(not 0 <= n <= 1 for n in factors):
                raise ValueError('Invalid PBR parameters for ' + m.get('name','material'))
        print(f"{len(data['meshes'])} distinct meshes, {len(data['images'])} embedded images, {size:,} bytes")


def main():
    script = subprocess.check_output(['node', '-e', BUNDLE], cwd=ROOT).decode('utf-8')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=True)
        page = browser.new_page(accept_downloads=True)
        page.on('console', lambda msg: print(msg.text[:350], flush=True))
        page.add_script_tag(content=script)
        with page.expect_download(timeout=180000) as event:
            counts = page.evaluate('window.makeModel()')
        print('Verified via GLTFLoader', counts, flush=True)
        output = event.value
        validate(output.path())
        output.save_as(TARGET)
        browser.close()
    print(TARGET)


if __name__ == '__main__':
    main()
