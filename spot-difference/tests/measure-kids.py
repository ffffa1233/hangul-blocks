#!/usr/bin/env python3
"""Rasterise the kids scenes and measure every difference's visibility.

Visibility = sqrt(changed area % of board) x mean absolute RGB distance
over the changed pixels / 4, from the real SVG rendered at 800x600
(original vs modified board, changed pixels assigned to the nearest
difference centre). Also simulates tapping exactly on each difference's
changed pixels (isolated renders) to check the tap centre/radius.

Writes tests/kids-perceptibility.json and refreshes the MEASURED table
in kids.js. Run after changing a scene, difficulty band or k value:

    pip install cairosvg pillow numpy scipy
    python3 tests/measure-kids.py
"""
import cairosvg, io, json, math, os, re, statistics, subprocess, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TARGET = [20 * (4.8 / 20) ** (i / 19) for i in range(20)]  # stage targets


def dump(tmp):
    js = f"""
const K=require({json.dumps(os.path.join(ROOT, 'kids.js'))});const fs=require('fs');
const meta=K.STAGES.map((s,i)=>({{no:i+1,id:s.id,title:s.title,band:K.difficulty(i),
  diffs:s.diffs.map(d=>({{...K.diffCenter(s,d),k:d.k||1}}))}}));
K.STAGES.forEach((s,i)=>{{
  fs.writeFileSync({json.dumps(tmp)}+'/'+i+'-orig.svg',K.render(s,false));
  fs.writeFileSync({json.dumps(tmp)}+'/'+i+'-mod.svg',K.render(s,true));
  s.diffs.forEach(d=>fs.writeFileSync(
    {json.dumps(tmp)}+'/'+i+'-'+d.op+'.svg',K.render(s,true,d.op)));
}});
fs.writeFileSync({json.dumps(tmp)}+'/meta.json',JSON.stringify(meta));
"""
    subprocess.run(['node', '-e', js], check=True)


def raster(path):
    svg = open(path).read()
    # cairosvg renders 8-digit hex alpha as opaque; browsers blend it.
    svg = re.sub(r'(fill|stroke)="#([0-9a-fA-F]{6})([0-9a-fA-F]{2})"',
                 lambda m: f'{m.group(1)}="#{m.group(2)}" '
                           f'{m.group(1)}-opacity="{int(m.group(3), 16) / 255:.3f}"', svg)
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=800, output_height=600)
    return np.asarray(Image.open(io.BytesIO(png)).convert('RGB')).astype(np.int16)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        dump(tmp)
        meta = json.load(open(os.path.join(tmp, 'meta.json')))
        rows, stages = [], []
        yy, xx = np.mgrid[0:600, 0:800]
        for i, stg in enumerate(meta):
            orig = raster(f'{tmp}/{i}-orig.svg')
            mad = np.abs(raster(f'{tmp}/{i}-mod.svg') - orig).mean(axis=2)
            ys, xs = np.nonzero(mad > 8)
            xp, yp = xs / 8, ys / 6
            centres = [(d['x'], d['y']) for d in stg['diffs']]
            dist = np.stack([np.hypot(xp - cx, yp - cy) for cx, cy in centres])
            owner = dist.argmin(axis=0)
            # hit simulation on isolated renders: tap every changed pixel
            cover = np.zeros((600, 800), bool)
            for (cx, cy), d in zip(centres, stg['diffs']):
                cover |= np.hypot((xx / 8 - cx) / d['rx'],
                                  (yy / 6 - cy) / d['ry']) <= 1
            vis_list = []
            for j, d in enumerate(stg['diffs']):
                m = owner == j
                n = int(m.sum())
                area = n / 4800  # percent of 800x600
                mean_dist = float(mad[ys[m], xs[m]].mean()) if n else 0.0
                vis = math.sqrt(area) * mean_dist / 4
                vis_list.append(vis)
                iso = np.abs(raster(f'{tmp}/{i}-{d["op"]}.svg') - orig).mean(axis=2)
                iys, ixs = np.nonzero(iso > 8)
                idist = np.stack([np.hypot((ixs / 8 - cx) / d2['rx'],
                                           (iys / 6 - cy) / d2['ry'])
                                  for (cx, cy), d2 in zip(centres, stg['diffs'])])
                hit = np.where(idist.min(axis=0) <= 1, idist.argmin(axis=0), -1)
                rows.append({
                    'stage': i + 1, 'stageId': stg['id'], 'band': stg['band']['label'],
                    'op': d['op'], 'label': d['label'], 'k': d['k'],
                    'center': [d['x'], d['y']], 'radius': [d['rx'], d['ry']],
                    'areaPct': round(area, 3), 'colorDist': round(mean_dist, 1),
                    'visibility': round(vis, 2),
                    'tapMissPct': round(float((hit == -1).mean() * 100), 1),
                    'tapWrongPct': round(float(((hit >= 0) & (hit != j)).mean() * 100), 1),
                })
            dil = ndimage.binary_dilation(mad > 8, iterations=3)
            lab, ncomp = ndimage.label(dil)
            sizes = ndimage.sum(dil, lab, range(1, ncomp + 1)) if ncomp else []
            stages.append({
                'stage': i + 1, 'stageId': stg['id'], 'title': stg['title'],
                'band': stg['band']['label'], 'target': round(TARGET[i], 2),
                'median': round(statistics.median(vis_list), 2),
                'min': round(min(vis_list), 2), 'max': round(max(vis_list), 2),
                'hitDiscCoveragePct': round(float(cover.mean() * 100), 1),
                'changedComponents': int(sum(1 for s in sizes if s > 200)),
            })
    bands = []
    for b in range(5):
        vals = [r['visibility'] for r in rows if b * 4 < r['stage'] <= b * 4 + 4]
        bands.append({'band': b + 1, 'label': meta[b * 4]['band']['label'],
                      'stages': f'{b * 4 + 1}-{b * 4 + 4}',
                      'scale': meta[b * 4]['band']['scale'],
                      'mix': meta[b * 4]['band']['mix'],
                      'camo': meta[b * 4]['band']['camo'],
                      'median': round(statistics.median(vals), 2),
                      'min': min(vals), 'max': max(vals)})
    out = {
        'method': 'rasterised SVG (cairosvg, 800x600), original vs modified board; '
                   'visibility = sqrt(changed area % of board) x mean absolute RGB '
                   'distance over changed pixels / 4; changed pixels assigned to the '
                   'nearest difference centre; tapMiss/tapWrong from isolated '
                   'single-difference renders tapped on every changed pixel',
        'n': len(rows),
        'visibilityMin': min(r['visibility'] for r in rows),
        'visibilityMedian': round(statistics.median(
            [r['visibility'] for r in rows]), 2),
        'stageMediansStrictlyDecreasing': all(
            stages[i]['median'] > stages[i + 1]['median'] for i in range(19)),
        'bands': bands, 'stages': stages, 'rows': rows,
    }
    with open(os.path.join(HERE, 'kids-perceptibility.json'), 'w') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    table = 'const MEASURED=[\n' + ',\n'.join(
        " [%d,'%s',%s,%s,%s]" % (r['stage'], r['op'], r['areaPct'],
                                 r['colorDist'], r['visibility'])
        for r in rows) + '\n];'
    kids = open(os.path.join(ROOT, 'kids.js')).read()
    kids = re.sub(r'/\*MEASURED-BEGIN\*/.*?/\*MEASURED-END\*/',
                  '/*MEASURED-BEGIN*/\n' + table + '\n/*MEASURED-END*/',
                  kids, flags=re.S)
    open(os.path.join(ROOT, 'kids.js'), 'w').write(kids)
    for s in stages:
        print(f"{s['stage']:2d} {s['stageId']:11s} {s['band']:7s} "
              f"median {s['median']:6.2f} (target {s['target']:.1f}) "
              f"min {s['min']:.2f} max {s['max']:.2f} "
              f"coverage {s['hitDiscCoveragePct']}% components {s['changedComponents']}")
    print('stage medians strictly decreasing:', out['stageMediansStrictlyDecreasing'])
    print('visibility min', out['visibilityMin'], 'median', out['visibilityMedian'])
    print('worst tap miss %', max(r['tapMissPct'] for r in rows),
          'worst tap wrong %', max(r['tapWrongPct'] for r in rows))


if __name__ == '__main__':
    main()
