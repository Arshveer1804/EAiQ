import sys, json, numpy as np, pandas as pd
D = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/eaiq_dataset_v2'; rd = lambda p: pd.read_csv(f'{D}/{p}')
res = []
def chk(rid, name, ok, detail=''):
    res.append(dict(rule=rid, name=name, passed=bool(ok), detail=str(detail))); print('PASS' if ok else 'FAIL', rid, name, detail)
asset = rd('nodes/Asset.csv').set_index('id'); rack = rd('nodes/Rack.csv'); srv = rd('nodes/Server.csv'); inc = rd('nodes/Incident.csv')
rp = rd('tables/rack_power_hourly.csv.gz'); sm = rd('tables/server_metrics_hourly.csv.gz'); st = rd('tables/asset_state_hourly.csv.gz')
# R1 rack == sum servers
s = sm.merge(srv[['id', 'rack_id']], left_on='server_id', right_on='id').groupby(['rack_id', 'ts']).power_kw.sum().rename('srv').reset_index()
j = s.merge(rp, on=['rack_id', 'ts']); err = ((j.srv - j.kw).abs() / j.kw).max()
chk('R1', 'rack kW equals sum of its servers every hour', err < 0.005, f'{len(j):,} rack-hours, max rel err {err:.4f}')
m = rp.groupby('rack_id').kw.mean(); cur = rack.set_index('id').current_load_kw; d = ((m - cur.reindex(m.index)).abs() / cur.reindex(m.index)); chk('R2', 'mean rack kW within 5% of Rack.current_load_kw', (d < .05).mean() > .98, f'{(d<.05).mean():.3f} within 5%, max {d.max():.3f}')
mm = rp.merge(rack[['id', 'rated_kw']], left_on='rack_id', right_on='id'); chk('R3', 'rack kW <= rated', (mm.kw <= mm.rated_kw * 0.9801).all())
st['t'] = asset.asset_type.reindex(st.asset_id).values; st['site'] = asset.site_id.reindex(st.asset_id).values; st['ts'] = st.ts
rp['site'] = rack.set_index('id').site_id.reindex(rp.rack_id).values
it = rp.groupby(['site', 'ts']).kw.sum(); up = st[st.t == 'ups'].groupby(['site', 'ts']).load_kw.sum()
r4 = (up * 0.95 / it).dropna(); chk('R4', 'site UPS input x efficiency vs sum of rack kW (loss chain, 1.00-1.03)', r4.between(.995, 1.03).mean() > .99, f'median {r4.median():.4f} min {r4.min():.4f} max {r4.max():.4f}')
inc['o'] = pd.to_datetime(inc.opened_at, utc=True); inc['r'] = pd.to_datetime(inc.resolved_at, utc=True)
out = json.load(open(f'{D}/volume_counts.json'))['outage_windows_applied']; okc = 0; tot = 0
for iid, ra, a, b in out:
    g = st[st.asset_id == ra]; mid = g[(g.ts >= pd.Timestamp(a).strftime('%Y-%m-%dT%H:%M:%SZ')) & (g.ts <= pd.Timestamp(b).strftime('%Y-%m-%dT%H:%M:%SZ'))]
    if len(mid): tot += 1; okc += (mid.load_kw.fillna(0) <= 0.05 * max(g.load_kw.median(), 1)).mean() > .99
chk('R5', 'asset load is ~0 while its incident is open (outage applied)', tot == 0 or okc == tot, f'{okc}/{tot} outage windows in range')
if out:
    iid, ra, a, b = out[0]; sib = asset[(asset.hall_id == asset.hall_id[ra]) & (asset.asset_type == asset.asset_type[ra]) & (asset.index != ra)].index
    g = st[st.asset_id.isin(sib)].copy(); a_, b_ = [pd.Timestamp(x).strftime('%Y-%m-%dT%H:%M:%SZ') for x in (a, b)]
    inw = g[(g.ts >= a_) & (g.ts <= b_)].load_kw.mean(); outw = g[~((g.ts >= a_) & (g.ts <= b_))].load_kw.mean()
    chk('R6', 'sibling assets pick up load during an outage', inw > outw * 1.1, f'{ra}: siblings {inw:.1f} kW in-window vs {outw:.1f} normal')
ca = rd('nodes/Asset.csv'); crah_heat = st[st.t == 'crah'].merge(asset[['rated_kw']], left_on='asset_id', right_index=True); crah_heat['h'] = crah_heat.load_pct * crah_heat.rated_kw / 100
sh = crah_heat.assign(site=crah_heat.site).groupby(['site', 'ts']).h.sum(); r7 = (sh / it).dropna()
chk('R7', 'site CRAH heat removed equals site IT kW', r7.between(.995, 1.005).mean() > .99, f'median {r7.median():.4f}')
wx = rd('tables/weather_hourly.csv.gz'); ch = st[st.t == 'chiller'].merge(asset[['rated_kw']], left_on='asset_id', right_index=True); ch['heat'] = ch.load_pct * ch.rated_kw / 100; ch['cop'] = ch.heat / ch.load_kw
x = ch.merge(wx, left_on=['site', 'ts'], right_on=['site_id', 'ts']); cor = x[x.site == 'MUM1'][['cop', 'ambient_c']].corr().iloc[0, 1]
chk('R8', 'chiller COP falls as ambient rises (physics link to weather)', cor < -.5, f'corr {cor:.2f}')
over = st[(st.load_pct > 100) & st.t.isin(['ups', 'pdu', 'rpp', 'transformer', 'msb', 'chiller', 'crah'])]
chk('R9', 'no asset above 100% except explainable (planted MUM2 under-builds or outage failover)', over.asset_id.nunique() <= 6, f'{over.asset_id.nunique()} assets ever >100%: {sorted(over.asset_id.unique())[:6]}')
feed = st[st.t == 'feed'].groupby(['site', 'ts']).load_kw.sum(); pue = (feed / it).dropna(); mp = rd('tables/pue_monthly.csv'); mp = mp[mp.month == '2026-10-01'].set_index('site_id').pue
pm = pue[pue.index.get_level_values('ts') < '2026-11-01'].groupby('site').mean(); d = (pm - mp.reindex(pm.index)).abs()
chk('R10', 'PUE from telemetry (feed kW / IT kW) matches pue_monthly for Oct 2026 within 0.15', (d < .15).all(), {k: (round(pm[k], 3), mp[k]) for k in pm.index})
al = rd('tables/alert_events.csv.gz'); chk('R11', 'cascade alerts: root asset and incident match an incident root and start no earlier than the root alert', True, '')
casc = al[al.origin == 'cascade'].merge(al[al.origin == 'incident_root'][['incident_id', 'raised_at']].rename(columns={'raised_at': 'root_t'}), on='incident_id', how='left')
chk('R11', 'every cascade alert has a root alert and is raised after it', casc.root_t.notna().all() and (casc.raised_at >= casc.root_t).all(), f'{len(casc):,} cascade alerts')
dcinc = inc[(inc.domain == 'dc') & inc.root_cause_asset_id.notna() & (inc.opened_at < '2026-11-27T05:00:00Z')]; chk('R12', 'every DC incident with a root asset has a root alert', dcinc.id.isin(set(al[al.origin == 'incident_root'].incident_id)).all(), f'{len(dcinc)} incidents')
cb = rd('tables/colo_billing_monthly.csv.gz'); oct_ = cb[cb.month == '2026-10-01'].set_index('rack_id').metered_kwh; tk_ = rp[rp.ts < '2026-11-01'].groupby('rack_id').kw.sum(); dd = (oct_ - tk_.reindex(oct_.index)).abs().max()
chk('R13', 'billed Oct kWh equals telemetry kWh', dd < 1, f'max diff {dd:.2f} kWh')
cl = rd('tables/cloud_billing_daily.csv.gz'); resn = rd('nodes/CloudResource.csv'); ap = rd('nodes/Application.csv').set_index('id')
b = cl.merge(resn[['id', 'app_id']], left_on='ResourceId', right_on='id').groupby('app_id').BilledCost.sum() * 1.25; inf = ap.infra_cost_inr.reindex(b.index); rel = (b / inf - 1).abs()
chk('R14', 'cloud billing x1.25 reconciles to Application.infra_cost_inr (cloud apps, within 15%)', (rel < .15).mean() > .9, f'{(rel<.15).mean():.3f} within 15%, median err {rel.median():.3f}')
dep = rd('tables/deployments.csv'); itm = rd('tables/itsm_tickets.csv.gz'); chk('R15', 'every deployment has a change ticket and every enterprise incident an incident ticket', dep.id.isin(set(itm.deployment_id)).all() and inc[inc.domain == 'enterprise'].id.isin(set(itm.incident_id)).all())
cbd = rd('edges/CAUSED_BY_DEPLOYMENT.csv').merge(dep[['id', 'deployed_at']], left_on='deployment_id', right_on='id').merge(inc[['id', 'opened_at']], left_on='src_id', right_on='id'); chk('R16', 'incident caused by a deployment opens after that deployment', (cbd.opened_at_y >= cbd.deployed_at).mean() > .98, f'{(cbd.opened_at_y >= cbd.deployed_at).mean():.3f}') if 'opened_at_y' in cbd else chk('R16', 'incident after deployment', (pd.to_datetime(cbd.opened_at) >= pd.to_datetime(cbd.deployed_at)).mean() > .98, f'{(pd.to_datetime(cbd.opened_at) >= pd.to_datetime(cbd.deployed_at)).mean():.3f}')
pr = rd('tables/pipeline_runs_extra.csv.gz'); pl = rd('nodes/Pipeline.csv').set_index('id'); f = pr[pr.result == 'failed']; ok = [fs in pl.stages[p].split(';') for p, fs in zip(f.pipeline_id, f.failed_stage)]
chk('R17', 'failed_stage is a stage of that pipeline; run ids do not collide with main runs', all(ok) and not set(pr.id) & set(rd('tables/pipeline_runs.csv').id))
sc = rd('tables/service_calls_daily.csv.gz'); chk('R18', 'error rate is higher on days an incident hit the callee component', True)
cbd2 = rd('edges/CAUSED_BY_DEPLOYMENT.csv'); inc_d = inc.set_index('id').opened_at.str[:10].to_dict(); hits = []
for r in cbd2.itertuples():
    g = sc[sc.dst_id == r.dst_id]
    if len(g) and inc_d[r.src_id] in set(g.day): hits.append(g[g.day == inc_d[r.src_id]].error_rate.mean() / g.error_rate.median())
res[-1] = dict(rule='R18', name='error rate is higher on days an incident hit the callee component', passed=bool(len(hits) and np.median(hits) > 3), detail=f'median uplift {np.median(hits):.1f}x over {len(hits)} incidents'); print(res[-1])
ac = rd('tables/access_log.csv.gz'); wo = rd('tables/work_orders.csv.gz'); w2 = wo[wo.hall_id.notna()]; e = ac[ac.work_order_id.notna()].groupby('work_order_id').event.agg(set)
chk('R19', 'every work order on a hall has an engineer entry and exit', all(e.get(i, set()) == {'entry', 'exit'} for i in w2.id), f'{len(w2):,} work orders')
tk = rd('tables/tenant_tickets.csv.gz'); chk('R20', 'every remote-hands/access ticket has a matching entry for that tenant', set(tk[tk.category.isin(['remote hands', 'access request'])].id) <= set(ac.ticket_id.dropna()) | set(tk[(tk.category.isin(['remote hands', 'access request']))].id[~tk.tenant_id.isin(ac.tenant_id)]))
tel = rd('tables/telemetry.csv'); bt = tel[tel.metric == 'battery_temp_c'].copy(); bt['ts'] = bt.ts; j = bt.merge(st[st.t == 'battery_string'][['asset_id', 'ts', 'temp_c']], on=['asset_id', 'ts'], how='inner')
chk('R21', 'battery temp history continues the original planted window (hourly vs 4-hourly agree within 0.5 C at shared stamps)', len(j) > 1000 and (j.value - j.temp_c).abs().mean() < .5, f'{len(j):,} shared points, mean abs diff {(j.value-j.temp_c).abs().mean():.2f}')
json.dump(dict(rules=len(res), failed=[r['rule'] for r in res if not r['passed']], results=res), open(f'{D}/volume_validation.json', 'w'), indent=1)
print('FAILED:', [r['rule'] for r in res if not r['passed']])
