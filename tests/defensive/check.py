"""Offline regression checks. No network access or writes to live inputs."""
import json
import tempfile
import sys
import subprocess
from pathlib import Path
from uuid import UUID
import yaml
from sigma.collection import SigmaCollection
from sigma.backends.splunk import SplunkBackend

root = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(root / 'dashboard'))
import build_dashboard as dashboard

def check_rules():
    seen = set()
    files = sorted((root / 'detections/sigma').glob('*.yml'))
    assert len(files) == 7
    for path in files:
        text = path.read_text(encoding='utf8')
        for doc in yaml.safe_load_all(text):
            uid = UUID(doc['id'])
            assert uid not in seen and doc['status'] == 'test'
            seen.add(uid)
            assert doc['author'] == 'Ibrahim Alborno'
            if 'correlation' in doc:
                corr = doc['correlation']
                op, count = next(iter(corr['condition'].items()))
                field = corr['group-by'][0]
                def match(records):
                    n = sum(r[field] == 'fixture' for r in records)
                    return n >= count if op == 'gte' else n > count
                threshold = count + int(op == 'gt')
                logs = [{field:'fixture'} for _ in range(threshold-1)]
                assert not match(logs + [{field:'other'}])
                assert match(logs + [{field:'fixture'}])
        assert SplunkBackend().convert(SigmaCollection.from_yaml(text))
    subprocess.run([sys.executable,str(root/'scripts/sync-site.py'),'--check'],check=True)

def check_ingest():
    with tempfile.TemporaryDirectory() as tmp:
        dashboard.DATA = temp = Path(tmp)
        assert dashboard.EMPTY in dashboard.view([],[])
        event = dict(timestamp='2000-01-01T01:00:00+0100',event_type='alert',
                     alert=dict(signature='<synthetic>',signature_id=0,severity=1))
        (temp/'eve.json').write_text(json.dumps(event)+'\n{"event_type":"flow"}\n')
        (temp/'splunk.csv').write_text('_time,src,failed_attempts,alert_id\n1,test,10,\n2,test,12,a\n2,test,12,a\n')
        (temp/'tests.csv').write_text('test_id,outcome\na,caught\nb,missed\nc,pending\n')
        rows = list(dashboard.events())
        assert len(rows)==3 and sum(r[-1] for r in rows)==2
        assert rows[0][0].hour==0 and rows[0][-2]=='High'
        output = dashboard.view(rows,dashboard.outcomes())
        assert '&lt;synthetic&gt;' in output and '<synthetic>' not in output
        assert '<dt>Missed</dt><dd>1</dd>' in output
        assert '<dt>Tests run</dt><dd>3</dd>' in output

if __name__ == '__main__':
    check_rules()
    check_ingest()
    print('Offline checks complete. No sensor or SIEM contacted.')
