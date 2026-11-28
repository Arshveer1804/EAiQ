"""Volume layer: large fact tables generated from the validated topology.
Additive only: reads nodes/edges, writes new tables/*.csv.gz. Uses numpy rng(2611) so the graph is untouched."""
import sys, os, json
import numpy as np, pandas as pd
D = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/eaiq_dataset_v2'
T = f'{D}/tables'; rng = np.random.default_rng(2611)
rd = lambda p: pd.read_csv(f'{D}/{p}')
def save(df, name):
    df.to_csv(f'{T}/{name}.csv.gz', index=False, compression='gzip'); print(f'{name:28s}{len(df):>10,}', flush=True); return len(df)
counts = {}
asset, rack, srv = rd('nodes/Asset.csv'), rd('nodes/Rack.csv'), rd('nodes/Server.csv')
tel = rd('tables/telemetry.csv')
tenant, contract = rd('nodes/Tenant.csv'), rd('nodes/Contract.csv')
leases = rd('edges/LEASES.csv'); inc = rd('nodes/Incident.csv')

# ---------- 1. asset telemetry, hourly, 60 days ending where the detailed 14-day window starts
end = pd.Timestamp('2026-11-13T08:00:00Z'); hrs = pd.date_range(end=end, periods=60 * 24, freq='h')
hall_util = (rack.groupby('hall_id').current_load_kw.sum() / rack.groupby('hall_id').rated_kw.sum()).to_dict()
base = tel.groupby(['asset_id', 'metric']).value.mean()
rows = []
for a in asset.itertuples():
    if a.asset_type in ('battery_string',): metric, b = 'battery_temp_c', base.get((a.id, 'battery_temp_c'), 25.0)
    elif a.asset_type == 'crah': metric, b = 'supply_temp_c', base.get((a.id, 'supply_temp_c'), 18.0)
    elif a.asset_type in ('chiller', 'pump', 'cooling_tower', 'chw_loop'): metric, b = 'load_pct', 55 + 10 * rng.random()
    elif a.asset_type in ('generator', 'tie'): continue
    else:
        metric = 'load_pct'; b = base.get((a.id, 'load_pct'), 100 * hall_util.get(a.hall_id, 0.55) * (0.9 + 0.2 * rng.random()))
    rows.append((a.id, metric, float(b), a.asset_type))
am = pd.DataFrame(rows, columns=['asset_id', 'metric', 'b', 'type'])
n, H = len(am), len(hrs)
hod = np.asarray(hrs.hour); dow = np.asarray(hrs.dayofweek); amm = am.metric.to_numpy(dtype=object)
diur = np.where(amm[:, None] == 'load_pct', 0.06 * np.sin((hod[None, :] - 8) / 24 * 2 * np.pi) + 0.02 * (dow[None, :] < 5), 0.004 * np.sin((hod[None, :] - 8) / 24 * 2 * np.pi))
sig = np.where(amm == 'battery_temp_c', 0.25, np.where(amm == 'supply_temp_c', 0.3, 0.8))[:, None]
val = am.b.values[:, None] * (1 + diur) + rng.normal(0, 1, (n, H)) * sig
df = pd.DataFrame({'asset_id': np.repeat(am.asset_id.values, H), 'ts': np.tile(hrs.strftime('%Y-%m-%dT%H:%M:%SZ'), n), 'metric': np.repeat(amm, H), 'value': val.ravel().round(2)})
counts['asset_telemetry_hourly'] = save(df, 'asset_telemetry_hourly')

# ---------- 2. rack power, hourly, 30 days
hr2 = pd.date_range(end=pd.Timestamp('2026-11-27T05:00:00Z'), periods=30 * 24, freq='h'); H2 = len(hr2)
occ = rack[rack.status != 'empty'].reset_index(drop=True) if 'empty' in rack.status.unique() else rack
b = occ.current_load_kw.values[:, None]
h2, d2 = np.asarray(hr2.hour), np.asarray(hr2.dayofweek)
shape = 1 + 0.07 * np.sin((h2 - 9) / 24 * 2 * np.pi) + 0.03 * (d2 < 5)
kw = np.clip(b * shape[None, :] * (1 + rng.normal(0, 0.025, (len(occ), H2))), 0, occ.rated_kw.values[:, None] * 0.98)
df = pd.DataFrame({'rack_id': np.repeat(occ.id.values, H2), 'ts': np.tile(hr2.strftime('%Y-%m-%dT%H:%M:%SZ'), len(occ)), 'kw': kw.ravel().round(3)})
counts['rack_power_hourly'] = save(df, 'rack_power_hourly')

# ---------- 3. server metrics, hourly, 14 days
hr3 = hr2[-14 * 24:]; H3 = len(hr3); h3 = np.asarray(hr3.hour)
role = srv.role.fillna('app').values
rb = {r: (rng.uniform(25, 55)) for r in set(role)}
cb = np.array([rb[r] for r in role]) * (1 + rng.normal(0, 0.15, len(srv)))
cpu = np.clip(cb[:, None] * (1 + 0.25 * np.sin((h3[None, :] - 10) / 24 * 2 * np.pi)) + rng.normal(0, 4, (len(srv), H3)), 1, 99)
mem = np.clip(55 + 0.25 * (cb[:, None] - 40) + rng.normal(0, 2, (len(srv), H3)), 10, 97)
pw = srv.draw_kw.values[:, None] * (0.55 + 0.45 * cpu / 100)
df = pd.DataFrame({'server_id': np.repeat(srv.id.values, H3), 'ts': np.tile(hr3.strftime('%Y-%m-%dT%H:%M:%SZ'), len(srv)),
                   'cpu_pct': cpu.ravel().round(1), 'mem_pct': mem.ravel().round(1), 'power_kw': pw.ravel().round(3)})
counts['server_metrics_hourly'] = save(df, 'server_metrics_hourly')

# ---------- 4. alert events (monitoring noise), 12 months
N = 120_000; days = 365
ts = pd.Timestamp('2026-11-27') - pd.to_timedelta(rng.random(N) * days * 86400, unit='s')
w = asset.asset_type.map({'rpp': 3, 'pdu': 3, 'crah': 3, 'ups': 2, 'battery_string': 4, 'pump': 2}).fillna(1).values; w = w / w.sum()
ai = rng.choice(len(asset), N, p=w); A = asset.iloc[ai]
cls = {'battery_string': ['high_temp', 'resistance_trend', 'comm_loss'], 'crah': ['fan_fault', 'filter_dp', 'supply_temp_high'], 'ups': ['bypass', 'load_high', 'comm_loss'],
       'pdu': ['load_high', 'comm_loss', 'breaker_warn'], 'rpp': ['load_high', 'breaker_warn', 'comm_loss']}
ac = [rng.choice(cls.get(t, ['comm_loss', 'threshold', 'status_change'])) for t in A.asset_type.values]
sev = rng.choice(['info', 'warning', 'minor', 'major', 'critical'], N, p=[.35, .40, .15, .08, .02])
dur = rng.exponential(35, N).round(0).astype(int) + 1
ev = pd.DataFrame({'id': [f'AE-{i:06d}' for i in range(N)], 'site_id': A.site_id.values, 'asset_id': A.id.values, 'alert_class': ac, 'severity': sev,
                   'raised_at': ts.strftime('%Y-%m-%dT%H:%M:%SZ'), 'cleared_after_min': dur, 'acknowledged': rng.random(N) < .6, 'source': rng.choice(['bms', 'dcim', 'snmp'], N, p=[.4, .4, .2])})
ev = ev.sort_values('raised_at').reset_index(drop=True); ev['id'] = [f'AE-{i:06d}' for i in range(N)]
dci = inc[inc.domain == 'dc']; m = (ev.severity.isin(['major', 'critical'])) & (rng.random(N) < .12)
ev['incident_id'] = ''; ev.loc[m, 'incident_id'] = rng.choice(dci.id.values, m.sum())
counts['alert_events'] = save(ev, 'alert_events')

# ---------- 5. badge / access log
N = 200_000; lk = leases.merge(rack[['id', 'site_id', 'hall_id']], left_on='dst_id', right_on='id')
tp = lk.groupby('src_id').hall_id.agg(list).to_dict(); tsite = lk.groupby('src_id').site_id.first().to_dict()
tn = rng.choice(list(tp), N, p=np.array([len(tp[k]) for k in tp], float) / sum(len(tp[k]) for k in tp))
tsx = pd.Timestamp('2026-11-27') - pd.to_timedelta(rng.random(N) * 180 * 86400, unit='s')
acc = pd.DataFrame({'ts': tsx.strftime('%Y-%m-%dT%H:%M:%SZ'), 'site_id': [tsite[t] for t in tn], 'tenant_id': tn,
                    'hall_id': [rng.choice(tp[t]) for t in tn], 'person_ref': [f'P{int(x):05d}' for x in rng.integers(0, 3000, N)],
                    'event': rng.choice(['entry', 'exit', 'cage_open', 'denied'], N, p=[.42, .42, .14, .02]), 'escorted': rng.random(N) < .2}).sort_values('ts')
counts['access_log'] = save(acc, 'access_log')

# ---------- 6. colo metered billing, monthly 24 months, per rack
mo = pd.date_range('2024-12-01', '2026-10-01', freq='MS')
lk2 = lk.merge(rack[['id', 'current_load_kw']], left_on='dst_id', right_on='id_y' if 'id_y' in lk.columns else 'id').rename(columns={'src_id': 'tenant_id', 'dst_id': 'rack_id'}) if False else None
rk2 = rack.assign(current_load_kw=rack.current_load_kw.fillna(rack.rated_kw * 0.5))
r2 = leases.rename(columns={'src_id': 'tenant_id', 'dst_id': 'rack_id'}).merge(rk2[['id', 'site_id', 'current_load_kw']], left_on='rack_id', right_on='id')
pr = contract.dropna(subset=['price_inr_per_kw_month']).set_index(['tenant_id', 'site_id']).price_inr_per_kw_month.to_dict()
r2 = r2[[ (t, s) in pr for t, s in zip(r2.tenant_id, r2.site_id)]].reset_index(drop=True)  # captive enterprise racks are not invoiced
rows = []
for mth in mo:
    kwv = r2.current_load_kw.values * (1 - 0.012 * (len(mo) - 1 - list(mo).index(mth))) * (1 + rng.normal(0, .02, len(r2)))
    price = np.array([pr.get((t, s), 8500) for t, s in zip(r2.tenant_id, r2.site_id)])
    rows.append(pd.DataFrame({'month': mth.strftime('%Y-%m-%d'), 'tenant_id': r2.tenant_id, 'site_id': r2.site_id, 'rack_id': r2.rack_id, 'metered_kwh': (kwv * 730).round(0),
                              'committed_kw': r2.current_load_kw.round(2), 'billed_inr': (np.maximum(kwv, r2.current_load_kw * .8) * price).round(0)}))
counts['colo_billing_monthly'] = save(pd.concat(rows), 'colo_billing_monthly')

# ---------- 7. work orders and tenant tickets
N = 18_000; woa = asset.sample(N, replace=True, random_state=1).reset_index(drop=True)
t0 = pd.Timestamp('2026-11-27') - pd.to_timedelta(rng.random(N) * 730 * 86400, unit='s')
wo = pd.DataFrame({'id': [f'WO-{i:06d}' for i in range(N)], 'site_id': woa.site_id, 'asset_id': woa.id, 'kind': rng.choice(['PM', 'inspection', 'corrective', 'test', 'cleaning'], N, p=[.45, .25, .15, .1, .05]),
                   'opened_at': t0.strftime('%Y-%m-%dT%H:%M:%SZ'), 'hours_spent': rng.gamma(2, 1.5, N).round(1), 'team': rng.choice(['Electrical Ops', 'Mechanical Ops', 'Facility Mgmt', 'Vendor'], N)}).sort_values('opened_at')
counts['work_orders'] = save(wo, 'work_orders')
N = 45_000; tt = tenant.sample(N, replace=True, random_state=2).reset_index(drop=True)
t1 = pd.Timestamp('2026-11-27') - pd.to_timedelta(rng.random(N) * 730 * 86400, unit='s')
tk = pd.DataFrame({'id': [f'TKT-{i:06d}' for i in range(N)], 'tenant_id': tt.id, 'category': rng.choice(['remote hands', 'access request', 'cross-connect', 'power query', 'temperature query', 'billing', 'incident'], N, p=[.3, .25, .15, .08, .07, .1, .05]),
                   'opened_at': t1.strftime('%Y-%m-%dT%H:%M:%SZ'), 'resolution_hours': rng.exponential(6, N).round(1), 'priority': rng.choice(['P4', 'P3', 'P2', 'P1'], N, p=[.5, .35, .12, .03])}).sort_values('opened_at')
counts['tenant_tickets'] = save(tk, 'tenant_tickets')

# ---------- 8. enterprise: daily cloud billing lines (FOCUS), 365 days x 3 SKU lines per resource
res = rd('nodes/CloudResource.csv'); D365 = pd.date_range(end='2026-11-26', periods=365)
skus = [('Compute / Usage', .62), ('Network egress', .23), ('Storage / Operations', .15)]
parts = []
for nm, sh in skus:
    daily = res.monthly_base_inr.values[:, None] / 30 * sh
    g = 1 + 0.0007 * np.arange(365)[None, :]; wk = (1 - 0.18 * (D365.dayofweek.values >= 5))[None, :]
    c = (daily * g * wk * (1 + rng.normal(0, .06, (len(res), 365)))).clip(0)
    parts.append(pd.DataFrame({'ChargePeriodStart': np.tile(D365.strftime('%Y-%m-%d'), len(res)), 'ProviderName': np.repeat(res.provider.map({'gcp': 'Google Cloud', 'aws': 'AWS', 'azure': 'Microsoft'}).values, 365),
        'RegionId': np.repeat(res.region.values, 365), 'SubAccountId': np.repeat(res.account_id.values, 365), 'ResourceId': np.repeat(res.id.values, 365),
        'ServiceCategory': np.repeat(res.service_category.values, 365), 'ServiceName': np.repeat(res.service_name.values, 365), 'SkuDescription': nm,
        'BilledCost': c.ravel().round(2), 'BillingCurrency': 'INR', 'ChargeCategory': 'Usage',
        'x_tag_application': np.repeat(res.tag_application.fillna('').values, 365), 'x_tag_owner': np.repeat(res.tag_owner.fillna('').values, 365)}))
counts['cloud_billing_daily'] = save(pd.concat(parts).sort_values(['ChargePeriodStart', 'ResourceId']), 'cloud_billing_daily')

# ---------- 9. CI/CD runs: PR and nightly builds on top of the existing main-branch runs, 365 days
pl = rd('nodes/Pipeline.csv'); N = 360_000
pi = rng.integers(0, len(pl), N); t2 = pd.Timestamp('2026-11-27') - pd.to_timedelta(rng.random(N) * 365 * 86400, unit='s')
res_ = rng.choice(['passed', 'failed', 'cancelled'], N, p=[.82, .15, .03])
stg = np.array(['build', 'test', 'sast', 'sca']); fs = np.where(res_ == 'failed', rng.choice(stg, N, p=[.25, .5, .1, .15]), '')
pr_ = pd.DataFrame({'id': [f'RUN-X-{i:06d}' for i in range(N)], 'enterprise_id': pl.enterprise_id.values[pi], 'pipeline_id': pl.id.values[pi],
                    'started_at': t2.strftime('%Y-%m-%dT%H:%M:%SZ'), 'trigger': rng.choice(['pull_request', 'nightly', 'manual'], N, p=[.78, .18, .04]),
                    'duration_min': rng.gamma(3, 4, N).round(0).astype(int) + 2, 'result': res_, 'failed_stage': fs}).sort_values('started_at')
counts['pipeline_runs_extra'] = save(pr_, 'pipeline_runs_extra')

# ---------- 10. service-to-service traffic, daily per CALLS edge
cl = rd('edges/CALLS.csv'); E = len(cl); conf = cl.confidence.values
calls = (10 ** rng.uniform(3, 6.3, E))[:, None] * (1 + 0.1 * rng.normal(0, 1, (E, 365))) * (1 - .15 * (D365.dayofweek.values >= 5))[None, :]
p95 = (10 ** rng.uniform(1.3, 2.6, E))[:, None] * (1 + .08 * rng.normal(0, 1, (E, 365)))
er = (rng.beta(1, 300, E))[:, None] * (1 + .5 * rng.random((E, 365)))
df = pd.DataFrame({'day': np.tile(D365.strftime('%Y-%m-%d'), E), 'src_id': np.repeat(cl.src_id.values, 365), 'dst_id': np.repeat(cl.dst_id.values, 365),
                   'calls': calls.ravel().round(0).astype(np.int64), 'p95_ms': p95.ravel().round(1), 'error_rate': er.ravel().round(5)})
counts['service_calls_daily'] = save(df, 'service_calls_daily')

# ---------- 11. enterprise ITSM tickets
apps = rd('nodes/Application.csv'); N = 40_000; ap = apps.sample(N, replace=True, random_state=3).reset_index(drop=True)
t3 = pd.Timestamp('2026-11-27') - pd.to_timedelta(rng.random(N) * 365 * 86400, unit='s')
it = pd.DataFrame({'id': [f'ITSM-{i:06d}' for i in range(N)], 'enterprise_id': ap.enterprise_id, 'app_id': ap.id, 'type': rng.choice(['incident', 'service_request', 'change', 'problem'], N, p=[.3, .4, .27, .03]),
                   'opened_at': t3.strftime('%Y-%m-%dT%H:%M:%SZ'), 'priority': rng.choice(['P4', 'P3', 'P2', 'P1'], N, p=[.45, .38, .14, .03]), 'resolution_hours': rng.exponential(9, N).round(1)}).sort_values('opened_at')
counts['itsm_tickets'] = save(it, 'itsm_tickets')

json.dump(counts, open(f'{D}/volume_counts.json', 'w'), indent=1); print('TOTAL', sum(counts.values()))
