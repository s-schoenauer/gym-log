"""Apply source-verification results to the research files.

Usage: python3 scripts/apply-verification.py verify.json [...]
Each result {id: "<FILE_PREFIX>_<sid>", status, fixedFinding?, fixedCite?, fixedUrl?, fixedType?} is applied to the
matching source in research/<PREFIX>_*.json. NOT_FOUND sources are removed and unlinked from every variant.
"""
import json, sys, pathlib, glob

files = {pathlib.Path(p).stem.split('_')[0]: pathlib.Path(p) for p in glob.glob('research/[A-Z]_*.json')}
data = {k: json.loads(p.read_text()) for k, p in files.items()}
changed = []
for vf in sys.argv[1:]:
    for r in json.loads(pathlib.Path(vf).read_text())['results']:
        prefix, sid = r['id'].split('_', 1)
        d = data[prefix]
        src = next((s for s in d['sources'] if s['id'] == sid), None)
        if src is None:
            print('unknown', r['id']); continue
        if r['status'] == 'NOT_FOUND':
            d['sources'].remove(src)
            for e in d['exercises']:
                for v in e['variants']:
                    v['sourceIds'] = [i for i in v['sourceIds'] if i != sid]
            changed.append(f"{r['id']} removed")
            continue
        for k in ('Finding', 'Cite', 'Url', 'Type'):
            if r.get('fixed' + k):
                src[k.lower()] = r['fixed' + k]
                changed.append(f"{r['id']} {k.lower()}")
for k, p in files.items():
    p.write_text(json.dumps(data[k], ensure_ascii=False, indent=1))
print('\n'.join(changed) or 'nothing changed')
