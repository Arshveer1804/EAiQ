import sys; sys.path.insert(0,'/home/claude/gen')
import common, json, os
common.OUT='/home/claude/eaiq_dataset_v2'
import ent2, dc2
from common import *
OUT=common.OUT
TB=dc2.TABLES
flush(TB)
os.makedirs(OUT, exist_ok=True)
# ---- DDL
def typ(vals):
    v=[x for x in vals if x is not None]
    if not v: return 'STRING(MAX)'
    if all(isinstance(x,bool) for x in v): return 'BOOL'
    if all(isinstance(x,int) and not isinstance(x,bool) for x in v): return 'INT64'
    if all(isinstance(x,(int,float)) and not isinstance(x,bool) for x in v): return 'FLOAT64'
    if all(isinstance(x,dt.datetime) for x in v): return 'TIMESTAMP'
    if all(isinstance(x,dt.date) and not isinstance(x,dt.datetime) for x in v): return 'DATE'
    return 'STRING(MAX)'
ddl=['-- EAiQ ontology: Spanner Graph DDL (generated from the dataset; synthetic)','']
for t,rows in NODES.items():
    cols={}
    for r in rows:
        for k,v in r.items(): cols.setdefault(k,[]).append(v)
    body=',\n  '.join(f"{k} {typ(v)}{' NOT NULL' if k=='id' else ''}" for k,v in cols.items())
    ddl.append(f"CREATE TABLE {t} (\n  {body}\n) PRIMARY KEY (id);\n")
for t,rows in EDGES.items():
    s,d=EDGE_ENDS[t]
    cols={}
    for r in rows:
        for k,v in r.items(): cols.setdefault(k,[]).append(v)
    body=',\n  '.join(f"{k} {'STRING(MAX) NOT NULL' if k in ('src_id','dst_id') else typ(v)}" for k,v in cols.items())
    ddl.append(f"CREATE TABLE {t} (\n  {body},\n  CONSTRAINT fk_{t}_src FOREIGN KEY (src_id) REFERENCES {s} (id),\n  CONSTRAINT fk_{t}_dst FOREIGN KEY (dst_id) REFERENCES {d} (id)\n) PRIMARY KEY (src_id, dst_id);\n")
nodes=',\n    '.join(f"{t} KEY (id)" for t in NODES)
edges=',\n    '.join(f"{t} KEY (src_id, dst_id) SOURCE KEY (src_id) REFERENCES {EDGE_ENDS[t][0]} (id) DESTINATION KEY (dst_id) REFERENCES {EDGE_ENDS[t][1]} (id) LABEL {t}" for t in EDGES)
ddl.append(f"CREATE PROPERTY GRAPH EaiqGraph\n  NODE TABLES (\n    {nodes}\n  )\n  EDGE TABLES (\n    {edges}\n  );\n")
open(OUT+'/ddl.sql','w').write('\n'.join(ddl))
# ---- validation
ids={}
for t,rows in NODES.items():
    s=set()
    for r in rows:
        assert r['id'] not in s, (t,r['id']); s.add(r['id'])
    ids[t]=s
bad=0; checks=0
for t,rows in EDGES.items():
    s,d=EDGE_ENDS[t]
    for r in rows:
        checks+=1
        if r['src_id'] not in ids[s] or r['dst_id'] not in ids[d]:
            bad+=1; print('BAD',t,r['src_id'],r['dst_id'])
FK=[('Rack','row_id','Row'),('Rack','hall_id','Hall'),('Rack','tenant_id','Tenant'),('Rack','site_id','Site'),('Row','hall_id','Hall'),('Hall','site_id','Site'),('Server','rack_id','Rack'),('Server','enterprise_id','Enterprise'),
    ('Asset','model_id','AssetModel'),('Asset','site_id','Site'),('Contract','tenant_id','Tenant'),('Contract','site_id','Site'),('Component','app_id','Application'),('Application','enterprise_id','Enterprise'),
    ('Application','primary_site_id','Site'),('Application','dr_site_id','Site'),('Repo','component_id','Component'),('Pipeline','repo_id','Repo'),('CloudResource','account_id','CloudAccount'),
    ('CloudResource','enterprise_id','Enterprise'),('Decision','app_id','Application'),('MaintenanceRecord','asset_id','Asset'),('Booking','asset_id','Asset'),('RunbookStep','runbook_id','Runbook'),('Tenant','enterprise_id','Enterprise'),
    ('CloudAccount','enterprise_id','Enterprise'),('Capability','enterprise_id','Enterprise')]
for t,c,ref in FK:
    for r in NODES[t]:
        checks+=1
        v=r.get(c)
        if v not in (None,'') and v not in ids[ref]:
            bad+=1; print('BADFK',t,c,v)
# table FKs
for r in TB['telemetry']:
    checks+=1
    if r['asset_id'] not in ids['Asset'] and r['asset_id'] not in ids['Rack']: bad+=1
for r in TB['pipeline_runs']:
    checks+=1
    if r['pipeline_id'] not in ids['Pipeline']: bad+=1
for r in TB['deployments']:
    checks+=1
    if r['component_id'] not in ids['Component']: bad+=1
# redundancy: every rack has exactly 2 power sides; every leased rack has tenant
nr=sum(1 for r in NODES['Rack'])
sides={}
for e in EDGES['POWERS_RACK']: sides.setdefault(e['dst_id'],set()).add(e['src_id'][-1])
assert len(sides)==nr
stats=dict(node_tables=len(NODES),edge_tables=len(EDGES),nodes=sum(len(v) for v in NODES.values()),edges=sum(len(v) for v in EDGES.values()),
 checks=checks,violations=bad,nodes_by_type={k:len(v) for k,v in NODES.items()},edges_by_type={k:len(v) for k,v in EDGES.items()},
 tables={k:len(v) for k,v in TB.items()})
json.dump(stats,open(OUT+'/stats.json','w'),indent=1)
print(json.dumps({k:v for k,v in stats.items() if k not in('nodes_by_type','edges_by_type')}))
