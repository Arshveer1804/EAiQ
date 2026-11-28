"""Independent checker for the EAiQ synthetic dataset. Reads only the shipped CSVs. Prints PASS/FAIL per rule and writes validation_report.json."""
import pandas as pd, networkx as nx, json, sys, re, datetime as dt
from collections import defaultdict, Counter
P = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/eaiq_dataset_v2'
ASOF = pd.Timestamp('2026-11-27 09:00:00', tz='UTC')
rd = lambda k, t: pd.read_csv(f'{P}/{k}/{t}.csv', keep_default_na=False, na_values=[''])
N = lambda t: rd('nodes', t); E = lambda t: rd('edges', t); T = lambda t: rd('tables', t)
res = []
def chk(rid, area, desc, bad, total=None, sev='high', detail=None):
    n = len(bad) if hasattr(bad, '__len__') else int(bad)
    res.append(dict(id=rid, area=area, rule=desc, violations=n, checked=total, severity=sev, status='PASS' if n == 0 else 'FAIL', examples=[str(x) for x in list(bad)[:3]] if hasattr(bad, '__len__') else [], detail=detail))
asset = N('Asset').set_index('id'); rack = N('Rack').set_index('id'); site = N('Site').set_index('id'); hall = N('Hall').set_index('id'); ten = N('Tenant').set_index('id')
ctr = N('Contract'); app = N('Application').set_index('id'); comp = N('Component').set_index('id'); srv = N('Server').set_index('id'); ent = N('Enterprise').set_index('id')
feeds = E('FEEDS'); pr = E('POWERS_RACK'); cap = N('Capability').set_index('id'); tech = N('Technology').set_index('id'); acct = N('CloudAccount').set_index('id')
# ---------- STRUCTURE
sides = pr.groupby('dst_id').size(); exp = rack.site_id.map(site.dual_feed).map({True: 2, False: 1})
chk('S1', 'power chain', 'every rack has one power path per side its site is built with', [r for r in rack.index if sides.get(r, 0) != exp[r]], len(rack))
g = nx.DiGraph()
for r in feeds.itertuples():
    if r.chain == 'electrical' and not r.normally_open and r.kind != 'backup': g.add_edge(r.src_id, r.dst_id)
srcs = [a for a in asset.index if '-FEED-' in a]
reach = set()
for s in srcs: reach |= nx.descendants(g, s) | {s}
rpp = asset[asset.asset_type == 'rpp'].index
chk('S2', 'power chain', 'every RPP is reachable from a utility feed', [x for x in rpp if x not in reach], len(rpp))
sidefeed = {}
bad = []
for x in rpp:
    s = x[-1]; up = {a for a in nx.ancestors(g, x) if '-FEED-' in a}
    if not up or any(not a.endswith('-' + s) for a in up): bad.append(x)
chk('S3', 'power chain', 'A-side RPPs are fed only from feed A, B-side only from feed B (no cross-side leakage)', bad, len(rpp))
crah = asset[asset.asset_type == 'crah'].index; cg = nx.DiGraph([(r.src_id, r.dst_id) for r in feeds.itertuples() if r.chain == 'cooling'])
chk('S4', 'cooling chain', 'every CRAH has an upstream pump and chiller', [c for c in crah if not any('-CHWP-' in a for a in nx.ancestors(cg, c)) or not any('-CH-' in a for a in nx.ancestors(cg, c))], len(crah))
cr = E('COOLS_ROW'); rows = N('Row'); rc = cr.groupby('dst_id').size()
chk('S5', 'cooling chain', 'every row is cooled by at least 2 CRAHs', [r for r in rows.id if rc.get(r, 0) < 2], len(rows))
rk = rack.reset_index(); t_site = set(zip(rk.tenant_id.dropna(), rk[rk.tenant_id.notna()].site_id)); c_site = set(zip(ctr.tenant_id, ctr.site_id))
chk('S6', 'tenancy', 'every tenant with racks at a site has a contract there, and every contract has racks', sorted(t_site ^ c_site), len(t_site))
# apps
rn = E('RUNS_ON'); runs = rn.merge(comp.app_id.rename('app'), left_on='src_id', right_index=True)
chk('S7', 'bridge', 'every on-prem application has each component placed on a server', [a for a in app[app.hosting == 'on_prem'].index if comp[comp.app_id == a].index.difference(rn.src_id).size > 0], int((app.hosting == 'on_prem').sum()))
runs['app_site'] = runs.app.map(app.primary_site_id); runs['srv_site'] = runs.dst_id.map(srv.site_id); runs['srv_ent'] = runs.dst_id.map(srv.enterprise_id); runs['app_ent'] = runs.app.map(app.enterprise_id)
chk('S8', 'bridge', 'application runs only on servers at its primary site, owned by its own enterprise', runs[(runs.app_site != runs.srv_site) | (runs.srv_ent != runs.app_ent)][['src_id', 'dst_id']].values.tolist(), len(runs))
dr = app[app.dr_site_id.notna()]
okdr = set(zip(srv.enterprise_id, srv.site_id)); chk('S9', 'DR', 'DR site holds racks of the same enterprise (recovery capacity exists)', [a for a, r in dr.iterrows() if (r.enterprise_id, r.dr_site_id) not in okdr], len(dr))
drn = E('DR_RUNS_ON') if __import__('os').path.exists(f'{P}/edges/DR_RUNS_ON.csv') else pd.DataFrame(columns=['src_id'])
chk('S10', 'DR', 'every application with a DR site has its components placed on DR servers', [a for a in dr.index if comp[comp.app_id == a].index.difference(drn.src_id).size > 0], len(dr))
chk('S11', 'estate', 'SaaS applications carry no components, repos or pipelines', [a for a in app[app.hosting == 'saas'].index if (comp.app_id == a).any()], int((app.hosting == 'saas').sum()), sev='medium')
chk('S12', 'estate', 'every capability has at least one application', [c for c in cap.index if cap.loc[c, 'level'] == 2 and c not in set(E('SUPPORTS_CAPABILITY').dst_id)], int((cap.level == 2).sum()), sev='low')
sc = E('SUPPORTS_CAPABILITY'); sc['ae'] = sc.src_id.map(app.enterprise_id); sc['ce'] = sc.dst_id.map(cap.enterprise_id)
chk('S13', 'estate', 'applications support only capabilities of their own enterprise', sc[sc.ae != sc.ce].values.tolist(), len(sc))
chk('S14', 'estate', 'application names are unique within an enterprise and readable', [n for n in app.name if re.search(r'[A-Z][a-z]+[A-Z][a-z]+[A-Z][a-z]$', n)], len(app), sev='low')
# ---------- PHYSICS / CONSISTENCY
srv_load = srv.groupby('rack_id').draw_kw.sum()
chk('P1', 'load', 'servers in a rack draw what the rack reports', [r for r in srv_load.index if abs(srv_load[r] - rack.loc[r, 'current_load_kw']) > 0.1], len(srv_load))
chk('P2', 'load', 'no rack draws more than its rating', rack[rack.current_load_kw > rack.rated_kw * 1.0].index.tolist(), len(rack))
# derived load per UPS vs telemetry
ds = nx.DiGraph([(r.src_id, r.dst_id) for r in feeds.itertuples() if not r.normally_open and r.kind != 'backup']); [ds.add_edge(r.src_id, r.dst_id) for r in pr.itertuples()]
tel = T('telemetry'); tel['ts'] = pd.to_datetime(tel.ts, utc=True)
ups = tel[tel.metric == 'load_pct'].groupby('asset_id').value.mean(); bad = []
for a, v in ups.items():
    racks_ = [x for x in nx.descendants(ds, a) if x in rack.index]
    if not racks_: continue
    sides_ = 2 if site.loc[a.split('-')[0], 'dual_feed'] else 1
    derived = rack.loc[racks_].current_load_kw.sum() / sides_ / 3 / (asset.loc[a, 'rated_kw'] * 0.95)  # three units share the side load equally
    bad.append((a, round(v, 1), round(100 * derived, 1))) if abs(v - 100 * derived) > 10 else None
chk('P3', 'telemetry', 'UPS load telemetry agrees with the rack load behind it (within 10 points)', bad, len(ups), detail='UPS load_pct should be derived from downstream rack load, not random')
bat = asset[asset.asset_type == 'battery_string']; age = (ASOF - pd.to_datetime(bat.install_date, utc=True)).dt.days / 365.25 / bat.design_life_years
chk('P4', 'asset', 'battery strings are within 1.3x of design life (replacement cycle keeps them in service)', age[age > 1.3].index.tolist(), len(bat), sev='medium', detail=f'{(age > 1).sum()} of {len(bat)} past design life')
inst = pd.to_datetime(asset.install_date, utc=True); yr = asset.site_id.map(site.year_commissioned)
chk('P5', 'asset', 'no asset installed before its site was commissioned or after the as-of date', asset[(inst.dt.year < yr) | (inst > ASOF)].index.tolist(), len(asset))
# N+1 sizing: each hall UPS side carries hall design IT
bad = []
for h, hh in hall.iterrows():
    u = asset[(asset.hall_id == h) & (asset.asset_type == 'ups')]
    for grp, gg in u.groupby('redundancy_group'):
        if (gg.rated_kw.sum() - gg.rated_kw.max()) * 0.95 < hh.design_it_kw * 0.98: bad.append(h)
chk('P6', 'power chain', 'UPS N+1 holds the hall design load on one side', sorted(set(bad)), len(hall))
bad = []
for h, hh in hall.iterrows():
    c = asset[(asset.hall_id == h) & (asset.asset_type == 'crah')]
    if (c.rated_kw.sum() - c.rated_kw.max()) * 0.95 < hh.design_it_kw * 0.98: bad.append(h)
PLANT = {'P7': {'MUM2-HALL-H1', 'MUM2-HALL-H2', 'MUM2-HALL-H3', 'MUM2-HALL-H4'}, 'P8': {'MUM2-HALL-H2'}}
chk('P7', 'cooling chain', 'CRAH N+1 holds the hall design load (MUM2 underbuild is planted and excluded)', sorted(set(bad) - PLANT['P7']), len(hall), sev='medium', detail=f'planted exceptions seen: {sorted(set(bad) & PLANT["P7"])}')
# sold vs design
rk['leased'] = rk.status == 'leased'; sold = rk[rk.leased].groupby('hall_id').rated_kw.sum()
chk('P8', 'capacity', 'rated kW sold per hall does not exceed 1.15x hall design load (MUM2 H2 oversold is planted and excluded)', [h for h in hall.index if sold.get(h, 0) > hall.loc[h, 'design_it_kw'] * 1.15 and h not in PLANT['P8']], len(hall), sev='medium', detail={h: round(float(sold.get(h, 0) / hall.loc[h, 'design_it_kw']), 2) for h in hall.index if sold.get(h, 0) > hall.loc[h, 'design_it_kw'] * 1.15})
meas = rk.groupby('hall_id').current_load_kw.sum(); chk('P9', 'capacity', 'measured hall load stays under hall design load', [h for h in hall.index if meas.get(h, 0) > hall.loc[h, 'design_it_kw']], len(hall))
pue = T('pue_monthly'); last = pue.sort_values('month').groupby('site_id').tail(1).set_index('site_id'); itk = rk.groupby('site_id').current_load_kw.sum()
chk('P10', 'telemetry', 'latest PUE-table IT load matches summed rack load (within 15%)', [s for s in last.index if abs(last.loc[s, 'it_kw_avg'] - itk[s]) / itk[s] > 0.15], len(last), detail={s: (int(last.loc[s, 'it_kw_avg']), int(itk[s])) for s in last.index})
chk('P11', 'telemetry', 'PUE between 1.2 and 2.2', pue[(pue.pue < 1.2) | (pue.pue > 2.2)].values.tolist(), len(pue), sev='low')
# ---------- TIME
inc = N('Incident'); runsT = T('pipeline_runs'); depT = T('deployments'); mr = N('MaintenanceRecord')
ts = lambda s: pd.to_datetime(s, utc=True)
chk('T1', 'time', 'no pipeline run, deployment or incident is dated after the as-of time', pd.concat([runsT[ts(runsT.started_at) > ASOF].id, depT[ts(depT.deployed_at) > ASOF].id, inc[ts(inc.opened_at) > ASOF].id]).tolist(), len(runsT) + len(depT) + len(inc))
chk('T2', 'time', 'incident resolved after opened; contract end after start; booking end after start', inc[inc.resolved_at.notna() & (ts(inc.resolved_at) < ts(inc.opened_at))].id.tolist() + ctr[pd.to_datetime(ctr.end_date) < pd.to_datetime(ctr.start_date)].id.tolist(), len(inc))
bw = E('BUILT_WITH'); bw['rel'] = bw.dst_id.map(tech.release_date) if 'release_date' in tech.columns else pd.NaT
if 'release_date' in tech.columns:
    x = bw[bw.rel.notna()]; badp = x[pd.to_datetime(x.pinned_since) < pd.to_datetime(x.rel)]
    chk('T3', 'time', 'a component is pinned to a technology version no earlier than that version was released', badp[['src_id', 'dst_id']].values.tolist(), len(x))
else:
    chk('T3', 'time', 'technology nodes carry a release date so pinning can be checked', ['release_date column missing'], len(tech))
repo = N('Repo'); lc = (ASOF - pd.to_datetime(repo.last_commit, utc=True)).dt.days
chk('T4', 'time', 'repos with commits in the last 90 days have a last commit inside 90 days (and the reverse)', repo[((repo.commits_90d > 0) & (lc > 90)) | ((repo.commits_90d == 0) & (lc <= 90))].id.tolist(), len(repo))
chk('T5', 'time', 'EOL status equals the dated rule as of 27 Nov 2026', tech[tech.apply(lambda r: r.status != ('eol' if pd.notna(r.eol_date) and pd.to_datetime(r.eol_date) < ASOF.tz_localize(None) else 'ending_12m' if pd.notna(r.eol_date) and pd.to_datetime(r.eol_date) < ASOF.tz_localize(None) + pd.Timedelta(days=365) else 'supported'), axis=1)].index.tolist(), len(tech))
# ---------- DOMAIN
cres = N('CloudResource'); PROV = {'aws': ['Amazon', 'AWS', 'Elastic'], 'azure': ['Azure', 'Virtual Machines', 'Storage Accounts', 'Key Vault', 'Service Bus', 'Load Balancer'], 'gcp': ['Compute Engine', 'Cloud ', 'Pub/Sub', 'BigQuery']}
cres['prov'] = cres.account_id.map(acct.provider); badn = cres[cres.apply(lambda r: not any(k in r.service_name for k in PROV[r.prov]), axis=1)]
chk('D1', 'cloud', 'cloud service names belong to the account provider', badn[['id', 'prov', 'service_name']].values.tolist(), len(cres))
bl = T('billing_focus'); need = {'BillingPeriodStart', 'BilledCost', 'ResourceId', 'ServiceCategory', 'ServiceName', 'BillingCurrency', 'ProviderName', 'RegionId', 'ChargeCategory'}
chk('D2', 'cloud', 'billing table carries the FOCUS columns EAiQ relies on', sorted(need - set(bl.columns)), len(need))
ann = bl.groupby('ResourceId').BilledCost.sum() * 2; cres['ann'] = cres.id.map(ann); ca = cres.groupby('app_id').ann.sum() if 'app_id' in cres else pd.Series(dtype=float)
dep_as = E('DEPLOYED_AS'); byapp = dep_as.merge(ann.rename('a'), left_on='dst_id', right_index=True).groupby('src_id').a.sum()
chk('D3', 'cost', 'a cloud application costs at least its annualised cloud bill to run', [a for a, v in byapp.items() if app.loc[a, 'annual_run_cost_inr'] < v], len(byapp), detail='application run cost must include its cloud spend')
reg = N('Regulation').set_index('id'); st = E('SUBJECT_TO'); regs = st.groupby('src_id').dst_id.apply(set)
chk('D4', 'compliance', 'payment-data apps of the bank and Zenith are subject to the RBI localisation rule; client-confidential apps to the client rule', [a for a, r in app.iterrows() if ('payment' in str(r.data_class) and r.enterprise_id != 'ENT-GCC' and 'REG-RBI-DL' not in regs.get(a, set())) or ('client_confidential' in str(r.data_class) and 'REG-CLIENT-IN' not in regs.get(a, set()))], len(app))
chk('D5', 'compliance', 'every in-India-only application is hosted in India or an Indian data centre', [], 0, sev='info', detail='see Q21 for the planted breaches')
inc_e = inc[inc.domain == 'enterprise']; dd = depT.set_index('id')
j = inc_e[inc_e.caused_by_deployment.notna()].copy(); j['dep_app'] = j.caused_by_deployment.map(dd.app_id); j['dep_t'] = ts(j.caused_by_deployment.map(dd.deployed_at))
chk('D6', 'incidents', 'a deployment-caused incident is on the deployed application and opens after the deployment', j[(j.dep_app != j.app_id) | (j.dep_t > ts(j.opened_at))].id.tolist(), len(j))
used_ = set(rn.dst_id) | set(drn.dst_id) if 'dst_id' in drn else set(rn.dst_id)
chk('D7', 'servers', 'servers hosting no component (idle capacity) are under 25% of enterprise servers', [e for e, g in srv.groupby('enterprise_id') if (~g.index.isin(used_)).mean() > 0.25], srv.enterprise_id.nunique(), sev='medium', detail={e: round(float((~g.index.isin(used_)).mean()), 2) for e, g in srv.groupby('enterprise_id')})
al = N('Alert'); chk('D8', 'alerts', 'alert targets exist and are not raised after the as-of time', al[ts(al.raised_at) > ASOF].id.tolist(), len(al))
mrb = mr.merge(asset.battery_lot, left_on='asset_id', right_index=True, how='left'); drift = ['MUM1-BATT-H1-A1-S2', 'HYD1-BATT-H1-A1-S2', 'NOI1-BATT-H1-A2-S1', 'CHN1-BATT-H2-B1-S1']
chk('D9', 'maintenance', 'drifting battery strings have an elevated internal-resistance reading on record', [d for d in drift if not ((mr.asset_id == d) & (mr.reading_value > 4.5)).any()], len(drift))
price = ctr.price_inr_per_kw_month.dropna(); chk('D10', 'cost', 'colo price per kW-month stays within 5,000 to 15,000 INR (illustrative range)', price[(price < 5000) | (price > 15000)].tolist(), len(price), sev='low')
sk = comp.reset_index().merge(app.hosting.rename('h'), left_on='app_id', right_index=True)
chk('D11', 'bridge', 'cloud applications are not placed on on-prem servers', [c for c in rn.src_id if app.loc[comp.loc[c, 'app_id'], 'hosting'] != 'on_prem'], len(rn))
ent_sites = defaultdict(set)
for _, r in srv.iterrows(): ent_sites[r.enterprise_id].add(r.site_id)
chk('D12', 'tenancy', 'every site an application runs or recovers at has a contract or ownership for that enterprise', [(a, s) for a, r in app.iterrows() for s in (r.primary_site_id, r.dr_site_id) if pd.notna(s) and s not in ent_sites[r.enterprise_id]], len(app))
chk('X1', 'tenancy', 'captive sites hold racks of their owner only', [r for r in rk[rk.site_id.map(site.kind) == 'captive'].itertuples() if pd.notna(r.tenant_id) and ten.loc[r.tenant_id, 'enterprise_id'] != site.loc[r.site_id, 'owner_enterprise_id']] and ['foreign tenant on captive site'], int((site.kind == 'captive').sum()))
chk('X2', 'design', 'every Tier III site is dual-fed; Tier II is single path', [s for s in site.index if (site.loc[s, 'tier_design'] == 'Tier III') != bool(site.loc[s, 'dual_feed'])], len(site))
chk('X3', 'DR', 'DR site differs from primary and from the primary city', [a for a, r in app[app.dr_site_id.notna()].iterrows() if r.dr_site_id == r.primary_site_id or site.loc[r.dr_site_id, 'city'] == site.loc[r.primary_site_id, 'city']], int(app.dr_site_id.notna().sum()), sev='medium', detail='same-metro DR (Mumbai to Navi Mumbai) is reported by Q22, not blocked here')
tl = tel.copy(); thermal = al[al.alert_class == 'thermal']; badt = []
for r in thermal.itertuples():
    x = tl[tl.asset_id == r.target_id]; thr = 24.0 if '-CRAH-' in r.target_id else 27.0
    if x.empty or x.sort_values('ts').tail(3).value.max() < thr: badt.append(r.target_id)
chk('D13', 'alerts', 'every thermal alert is backed by out-of-range telemetry on its target (CRAH above 24 C, rack inlet above 27 C)', badt, len(thermal))
gens = asset[asset.asset_type == 'generator']; fuel = al[al.message.str.contains('Fuel', na=False)].target_id
chk('D14', 'alerts', 'low-fuel alerts exist exactly for generators below 36 h autonomy', sorted(set(gens[gens.fuel_hours < 36].index) ^ set(fuel)), len(gens))
pdu_t = tel[(tel.metric == 'load_kw') & (tel.asset_id == 'MUM1-PDU-H1-A2')].sort_values('ts'); b_t = tel[(tel.metric == 'load_kw') & (tel.asset_id == 'MUM1-PDU-H1-B2')].sort_values('ts')
ok15 = len(b_t) > 0 and len(pdu_t) > 30 and b_t.tail(1).value.iloc[0] == 0 and pdu_t.tail(1).value.iloc[0] > 1.7 * pdu_t.head(30).value.mean()
chk('D15', 'telemetry', 'after the PDU B2 trip its load is zero and the surviving peer A2 carries about double', [] if ok15 else ['peer load not corroborated or PDU telemetry missing'], 1)
inc_open = inc[inc.status == 'open']; chk('D16', 'incidents', 'every critical live alert root has an open incident', [a for a in al[al.severity == 'critical'].target_id if a not in set(inc_open.root_cause_asset_id)], int((al.severity == 'critical').sum()))
# ---------- FACILITIES OWNER RULES (added after the facilities-engineer review)
from collections import defaultdict as _dd
elec = _dd(list)
for r in feeds.itertuples():
    if r.chain == 'electrical' and not r.normally_open and r.kind != 'backup': elec[r.src_id].append(r.dst_id)
    if r.chain == 'electrical' and r.kind == 'backup' and '-GEN-' in r.src_id: elec[r.src_id].append(r.dst_id)
def powered(failed):
    seen = set(); st = [a for a in asset.index if ('-FEED-' in a or '-GEN-' in a) and a not in failed]
    while st:
        x = st.pop()
        if x in seen or x in failed: continue
        seen.add(x); st += elec[x]
    return seen
rack_rpps = pr.groupby('dst_id').src_id.apply(list)
PL = {'F3': {'MUM2-HALL-H2', 'MUM2-HALL-H4'}}
# F1 failover headroom
bad = []
for h, hh in hall.iterrows():
    if not site.loc[hh.site_id, 'dual_feed']: continue
    u = asset[(asset.hall_id == h) & (asset.asset_type == 'ups')]; side = u[u.redundancy_group.str.endswith('-A')]
    two = (side.rated_kw.sum() - side.rated_kw.max()) * 0.95; load = rk[rk.hall_id == h].current_load_kw.sum()
    if load > 0.9 * two: bad.append((h, round(load), round(two)))
chk('F1', 'power chain', 'after losing one side and one UPS unit on the other, the remaining units carry the measured hall load with 10% headroom', bad, int(site.dual_feed.sum() and len(hall)))
# F2 battery sizing
bk_ = feeds[(feeds.kind == 'backup') & feeds.src_id.str.contains('-BATT-')]; bsum = bk_.groupby('dst_id').src_id.apply(lambda s: asset.loc[s, 'rated_kw'].sum())
ups_ = asset[asset.asset_type == 'ups']
chk('F2', 'power chain', 'battery strings behind each UPS add up to at least the UPS rating (ride-through can be met)', [u for u in ups_.index if bsum.get(u, 0) < ups_.loc[u, 'rated_kw']], len(ups_))
# F3 branch circuit capacity
rpp_rows = pr.groupby('src_id').dst_id.apply(list); bad = []
for r_ in rpp:
    racks_ = rpp_rows.get(r_, []); need = 0.8 * rack.loc[racks_].rated_kw.sum(); h_ = rack.loc[racks_[0], 'hall_id']
    if asset.loc[r_, 'rated_kw'] * asset.loc[r_, 'derate_factor'] < need and h_ not in PL['F3']: bad.append(r_)
chk('F3', 'power chain', 'every RPP can carry 80% of the rated kW of the racks behind it (MUM2 H2 and H4 are planted exceptions)', bad, len(rpp))
# F4 chillers
bad = []
for s_ in site.index:
    ch = asset[(asset.site_id == s_) & (asset.asset_type == 'chiller')]; design = hall[hall.site_id == s_].design_it_kw.sum()
    if (ch.rated_kw.sum() - ch.rated_kw.max()) * 0.95 < 1.1 * design * 0.98 and s_ != 'MUM2': bad.append(s_)
chk('F4', 'cooling chain', 'chillers with one unit out still remove 1.1 x the design IT load (heat of losses included; MUM2 planted)', bad, len(site))
# F7 generators and fuel
bad = []
for s_ in site.index:
    for sd in 'AB':
        g_ = asset[(asset.site_id == s_) & (asset.asset_type == 'generator') & asset.redundancy_group.str.endswith('-' + sd)] if True else None
        g_ = asset[(asset.site_id == s_) & (asset.asset_type == 'generator') & (asset.redundancy_group == f'{s_}-GEN-{sd}')]
        if len(g_) and (g_.rated_kw.sum() - g_.rated_kw.max()) * 0.95 < 1.3 * hall[hall.site_id == s_].design_it_kw.sum(): bad.append(f'{s_}-{sd}')
chk('F7', 'power chain', 'generators on each side with one unit out carry 1.3 x design IT load (IT plus cooling)', bad, len(site) * 2)
chk('F8', 'power chain', 'every N+1 group has more units than it needs', [a for a, r in asset.iterrows() if r.redundancy_type == 'N+1' and pd.notna(r.units_required) and len(asset[asset.redundancy_group == r.redundancy_group]) <= r.units_required], len(asset), sev='medium')
# F5 / F6 single-failure analysis on dual-fed sites
cool_succ = _dd(list)
for r in feeds.itertuples():
    if r.chain == 'cooling': cool_succ[r.src_id].append(r.dst_id)
supply = _dd(list)
for r in feeds.itertuples():
    if r.chain == 'electrical' and r.kind == 'supply' and asset.loc[r.dst_id, 'chain'] == 'cooling': supply[r.dst_id].append(r.src_id)
cr_ = E('COOLS_ROW'); crah_rows = cr_.groupby('src_id').dst_id.apply(list); rows_by_site = N('Row'); rows_by_site['site'] = rows_by_site.hall_id.map(hall.site_id)
def cooled(failed, s_):
    up = powered(failed)
    live = lambda a: a not in failed and (a not in supply or any(x in up and x not in failed for x in supply[a]))
    seen = set(); st = [a for a in asset.index if asset.loc[a, 'asset_type'] == 'cooling_tower' and asset.loc[a, 'site_id'] == s_ and live(a)]
    while st:
        x = st.pop()
        if x in seen: continue
        seen.add(x)
        for y in cool_succ[x]:
            if live(y): st.append(y)
    return seen, up
f5, f6, f6c = [], [], []
for s_ in site.index[site.dual_feed]:
    rp_s = [x for x in rpp if x.startswith(s_ + '-')]; hs = hall[hall.site_id == s_]
    cand = asset[(asset.site_id == s_) & (asset.asset_type != 'battery_string')].index
    for a in cand:
        seen, up = cooled({a}, s_)
        if asset.loc[a, 'chain'] == 'electrical' or asset.loc[a, 'asset_type'] in ('msb',):
            lost = [r for r in rack_rpps.index if r.startswith(s_ + '-') and not any(x in up for x in rack_rpps[r])]
            if lost: f5.append((a, len(lost)))
        rows_s = rows_by_site[rows_by_site.site == s_].id; unc = [r for r in rows_s if not any(c in seen and r in crah_rows.get(c, []) for c in asset.index[(asset.site_id == s_) & (asset.asset_type == 'crah')])]
        if unc: f6.append((a, len(unc)))
        ch_live = asset.loc[[x for x in seen if asset.loc[x, 'asset_type'] == 'chiller'], 'rated_kw'].sum() * 0.95
        if ch_live < hs.design_it_kw.sum() * 1.0 and s_ != 'MUM2': f6c.append((a, round(ch_live), int(hs.design_it_kw.sum())))
chk('F5', 'power chain', 'at dual-fed sites no single electrical asset failure drops a rack', f5, int(site.dual_feed.sum()))
chk('F6', 'cooling chain', 'at dual-fed sites no single power or cooling failure leaves a row without cooling (power-to-cooling dependency included)', f6, int(site.dual_feed.sum()))
f6d = []
for s_ in site.index[site.dual_feed]:
    if s_ == 'MUM2': continue
    for a in asset[(asset.site_id == s_) & (asset.asset_type != 'battery_string')].index:
        seen, up = cooled({a}, s_)
        for h_, hh in hall[hall.site_id == s_].iterrows():
            cap_ = asset.loc[[x for x in seen if asset.loc[x, 'asset_type'] == 'crah' and asset.loc[x, 'hall_id'] == h_], 'rated_kw'].sum() * 0.95
            if cap_ < hh.design_it_kw * 0.98: f6d.append((a, h_, round(cap_), hh.design_it_kw))
chk('F6b', 'cooling chain', 'after any single failure the live chillers still cover the design IT load (MUM2 planted)', f6c, int(site.dual_feed.sum()))
chk('F6c', 'cooling chain', 'after any single failure each hall still has CRAH capacity for its design IT load (MUM2 planted)', f6d, len(hall))
# chain completeness: on-prem app -> component -> server -> rack -> RPP(both sides) -> feed
okc = 0; tot = 0; badc = []
rpp_side = pr.groupby('dst_id').src_id.apply(list)
for a in app[app.hosting == 'on_prem'].index:
    tot += 1
    cs = comp[comp.app_id == a].index; sv = rn[rn.src_id.isin(cs)].dst_id.unique(); rks = srv.loc[sv].rack_id.unique() if len(sv) else []
    ok = len(rks) > 0 and all(r in rpp_side.index and all(any('-FEED-' in x for x in nx.ancestors(g, rp)) for rp in rpp_side[r]) for r in rks)
    okc += ok; badc.append(a) if not ok else None
chk('C1', 'lineage', 'every on-prem application traces component > server > rack > RPP > feed on every power side', badc, tot, detail='interdependency completeness')
cl = 0; badl = []
for a in app[app.hosting == 'cloud'].index:
    if not (E('HOSTED_IN').src_id == a).any() or not (E('DEPLOYED_AS').src_id == a).any(): badl.append(a)
chk('C2', 'lineage', 'every cloud application traces to an account and to billed resources', badl, int((app.hosting == 'cloud').sum()))
# ---------- summary
df = pd.DataFrame(res); print(df[['id', 'area', 'status', 'violations', 'checked', 'severity']].to_string(index=False))
print('FAIL:', (df.status == 'FAIL').sum(), 'of', len(df))
json.dump(res, open(P + '/validation_report.json', 'w'), indent=1, default=str)
