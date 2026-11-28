import pandas as pd, networkx as nx, json, sys, math, datetime as dt
from collections import defaultdict, Counter
P = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/eaiq_dataset_v2'
rd = lambda k, t: pd.read_csv(f'{P}/{k}/{t}.csv', keep_default_na=False, na_values=[''])
N = lambda t: rd('nodes', t); Ed = lambda t: rd('edges', t); T = lambda t: rd('tables', t)
asset = N('Asset').set_index('id'); rack = N('Rack').set_index('id'); ten = N('Tenant').set_index('id'); ctr = N('Contract').set_index(['tenant_id', 'site_id'])
feeds = Ed('FEEDS'); pr = Ed('POWERS_RACK'); model = N('AssetModel').set_index('id'); site = N('Site').set_index('id'); al = N('Alert'); bk = N('Booking')
app = N('Application').set_index('id'); comp = N('Component').set_index('id'); ent = N('Enterprise').set_index('id'); cap = N('Capability').set_index('id')
R = {}
def out(q, **kw): R[q] = kw
def sid(x): return x.split('-')[0]
# ---- graphs
elec = defaultdict(list)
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
def rack_state(failed):
    up = powered(set(failed)); return {rid: sum(1 for s in g.src_id if s in up) for rid, g in pr.groupby('dst_id')}
base_state = rack_state([])
ds = nx.DiGraph()
for r in feeds.itertuples():
    if not r.normally_open and r.kind != 'backup': ds.add_edge(r.src_id, r.dst_id)
    if r.kind == 'backup' and '-BATT-' in r.src_id: ds.add_edge(r.src_id, r.dst_id)
for r in pr.itertuples(): ds.add_edge(r.src_id, r.dst_id)
for r in Ed('COOLS_ROW').itertuples(): ds.add_edge(r.src_id, r.dst_id)
for r in Ed('ROW_HAS_RACK').itertuples(): ds.add_edge(r.src_id, r.dst_id)
def penalties(lost, hours):
    rows = []
    for tid, n in rack.loc[lost].tenant_id.dropna().value_counts().items():
        s = sid(lost[0]); c = ctr.loc[(tid, s)]; pen = max(0, hours - c.penalty_threshold_hours) * (c.penalty_inr_per_hour if pd.notna(c.penalty_inr_per_hour) else 0)
        rows.append(dict(tenant=ten.loc[tid, 'name'], racks_lost=int(n), notify_min=int(c.notification_minutes), penalty_inr=float(pen)))
    return rows
# Q1
sc = {}
for name, fl in [('MUM1 whole A side (feed + 3 gens)', ['MUM1-FEED-A', 'MUM1-GEN-1', 'MUM1-GEN-2', 'MUM1-GEN-3']), ('NOI1 (bank DR) feed and generators', ['NOI1-FEED-A', 'NOI1-GEN-1', 'NOI1-GEN-2', 'NOI1-GEN-3']),
                 ('MUM1 PDU H1-A2 and H1-B2', ['MUM1-PDU-H1-A2', 'MUM1-PDU-H1-B2'])]:
    st = rack_state(fl); lost = [r for r, n in st.items() if n == 0]; newly = [r for r, n in st.items() if n == 1 and base_state[r] == 2]
    sc[name] = dict(racks_lost=len(lost), racks_newly_single_path=len(newly), tenants=penalties(lost, 4) if lost else [])
out(1, scenarios=sc, rule='penalty = rate x max(0, 4 h - threshold); captive sites carry an internal SLA with no penalty')
# Q2
cls_all = {}
def classify(site_code, root):
    desc = nx.descendants(ds, root) | {root}; anc = nx.ancestors(ds, root); cnt = Counter(); un = []
    for r in al[al.site_id == site_code].itertuples():
        c = 'cause' if r.target_id == root else 'symptom' if r.target_id in desc else 'upstream consequence' if (r.target_id in anc and r.alert_class == 'warning' and '-UPS-' in r.target_id) else 'unrelated'
        cnt[c] += 1
        if c == 'unrelated': un.append(r.id)
    return dict(total=int((al.site_id == site_code).sum()), root=root, classes=dict(cnt), unrelated=un)
out(2, MUM1=classify('MUM1', 'MUM1-PDU-H1-B2'), CHN1=classify('CHN1', 'CHN1-CHWP-H1-2'))
# Q3 & Q13
bk['s'] = pd.to_datetime(bk.starts_at); bk['e'] = pd.to_datetime(bk.ends_at)
def exposure(iso, extra=()):
    st = rack_state(list(iso) + list(extra)); return [r for r, n in st.items() if n == 0], [r for r, n in st.items() if n == 1 and base_state[r] == 2]
failed_now = list(al[(al.severity == 'critical') & (al.site_id == 'MUM1')].target_id)
chg = 'MUM1-PDU-H1-A2'; l0, s0 = exposure([chg]); l1, _ = exposure([chg], failed_now)
rep = bk[bk.asset_id == 'MUM1-PDU-H1-B2'].e.max(); cand = rep; found = None
h1 = set(asset.index[(asset.site_id == 'MUM1') & (asset.hall_id == 'MUM1-HALL-H1')]) - {chg}
while cand < pd.Timestamp('2026-12-12', tz='UTC'):
    end = cand + pd.Timedelta(hours=4)
    if bk[(bk.s < end) & (bk.e > cand) & bk.asset_id.isin(h1)].empty and 1 <= cand.hour <= 5: found = cand; break
    cand += pd.Timedelta(hours=1)
out(3, change=chg, newly_single_path=len(s0), racks_lost_if_alone=len(l0), blocking_alert=failed_now, racks_lost_with_alert=len(l1), tenants=penalties(l1, 4) if l1 else [], safe_window_start=str(found), repair_ends=str(rep))
q13 = {}
for c in ['MUM1-PDU-H1-A2', 'MUM1-ATS-A', 'MUM1-UPS-H1-A1', 'NOI1-UPS-H1-A1']:
    l, s = exposure([c]); l2, _ = exposure([c], failed_now)
    q13[c] = dict(newly_single_path=len(s), lost_if_alone=len(l), one_failure_from_outage_given_open_alerts=len(l2))
single_struct = {s_: int(sum(1 for r in base_state if sid(r) == s_ and base_state[r] == 1)) for s_ in site.index}
out(13, changes=q13, structurally_single_path_racks_by_site={k: v for k, v in single_struct.items() if v})
# Q4 stranded, Q5 headroom
rk = rack.reset_index(); rows = []
for h, hall in N('Hall').set_index('id').iterrows():
    a = asset[asset.hall_id == h]; s_ = hall.site_id; leased = rk[(rk.hall_id == h) & (rk.status == 'leased')]
    sold = leased.rated_kw.sum()
    ups = a[a.asset_type == 'ups']; sides = [g.rated_kw.sum() - g.rated_kw.max() for _, g in ups.groupby(ups.redundancy_group)]
    ups_lim = min(sides) * 0.95 if sides else 0
    cr = a[a.asset_type == 'crah']; cool = (cr.rated_kw.sum() - cr.rated_kw.max()) * 0.95
    rp = a[(a.asset_type == 'rpp') & a.id.str.endswith('-A')] if False else a[(a.asset_type == 'rpp') & (a.index.str.endswith('-A'))]
    rl = 0
    for row, g in rk[rk.hall_id == h].groupby('row_id'):
        rr = rp[rp.index.str.contains('-R%s-' % row[-2:])]
        rl += min(g.rated_kw.sum(), (rr.rated_kw * rr.derate_factor).sum()) if len(rr) else 0
    lim = dict(ups=ups_lim, cooling=cool, rpp=rl); b = min(lim, key=lim.get)
    vac = rk[(rk.hall_id == h) & (rk.status == 'vacant')]; cur = rk[rk.hall_id == h].current_load_kw.sum()
    rows.append(dict(hall=h, site=s_, rack_kw=hall.rack_kw, sold_rated_kw=round(sold), limit_kw=round(lim[b]), binding=b, stranded_kw=round(max(0, sold - lim[b])), headroom_rated=round(lim[b] - sold), headroom_measured=round(lim[b] - cur), vacant=len(vac)))
dfh = pd.DataFrame(rows)
out(4, halls_with_stranded_capacity=dfh[dfh.stranded_kw > 0].sort_values('stranded_kw', ascending=False).head(8).to_dict('records'), total_stranded_kw=int(dfh.stranded_kw.sum()), halls_checked=len(dfh))
need = 200; c5 = dfh[(dfh.vacant >= 20) & (dfh.rack_kw >= 10)].sort_values('headroom_rated', ascending=False)
crah_cost = float(model.loc['MODEL-CRAH', 'replacement_cost_inr'])
out(5, ask='20 racks at 10 kW (200 kW) in a hall rated 10 kW or more', candidates=c5.head(5).to_dict('records'), fits_on_rated_basis=int((c5.headroom_rated >= need).sum()), fits_on_measured_basis=int((c5.headroom_measured >= need).sum()),
    crah_unit_cost_inr=crah_cost)
# Q6
tel = T('telemetry'); tel['ts'] = pd.to_datetime(tel.ts); b = tel[tel.metric == 'battery_temp_c']
last = b[b.ts >= b.ts.max() - pd.Timedelta(hours=72)].groupby('asset_id').value.mean(); first = b[b.ts <= b.ts.min() + pd.Timedelta(hours=72)].groupby('asset_id').value.mean()
rise = last - first; z = (last - last.mean()) / last.std(); drift = []
et = ten.enterprise_id
for a_ in z.sort_values(ascending=False).head(4).index:
    racks_ = [x for x in nx.descendants(ds, a_) if x in rack.index]; tt = set(rack.loc[racks_].tenant_id.dropna())
    drift.append(dict(asset=a_, rise_c=round(rise[a_], 1), z=round(z[a_], 1), lot=asset.loc[a_, 'battery_lot'], racks=len(racks_), tenants=len(tt), enterprises=sorted(set(et.loc[list(tt)].dropna()))))
out(6, top=drift, batteries_checked=len(last))
# Q7
srv = N('Server'); runs_on = Ed('RUNS_ON')
def apps_on(racks_):
    s_ = srv[srv.rack_id.isin(racks_)].id; c_ = runs_on[runs_on.dst_id.isin(s_)].src_id; return sorted(set(comp.loc[c_].app_id))
lost40 = exposure(['MUM1-PDU-H1-A2', 'MUM1-PDU-H1-B2'])[0]; a40 = apps_on(lost40); a6 = apps_on(list(al[(al.site_id == 'MUM1') & (al.target_type == 'Rack')].target_id))
out(7, racks=len(lost40), applications=len(a40), by_enterprise=dict(Counter(app.loc[a40, 'enterprise_id'])), tier1=[app.loc[a, 'name'] for a in a40 if app.loc[a, 'criticality'] == 'tier1'], storm_racks_apps=[app.loc[a, 'name'] for a in a6])
# Q8 blast radius per enterprise
calls = Ed('CALLS'); gd = nx.DiGraph(); [gd.add_edge(r.src_id, r.dst_id) for r in calls.itertuples()]; cm = calls.set_index(['src_id', 'dst_id']).confidence
q8 = {}
for e_, nm in (('ENT-BANK', 'IdentityGate'), ('ENT-GCC', 'IAMCore'), ('ENT-ZEN', 'CheckoutSvc')):
    aid = app[(app.enterprise_id == e_) & (app.name == nm)].index[0]; cs = [c for c in comp.index if comp.loc[c, 'app_id'] == aid and c in gd]
    if not cs: continue
    hc = cs[0]; anc = nx.ancestors(gd, hc); dire = list(gd.predecessors(hc)); apps_ = set(comp.loc[list(anc)].app_id) - {aid}
    q8[nm] = dict(direct_callers=len(dire), all_callers=len(anc), applications=len(apps_), tier1=int((app.loc[list(apps_)].criticality == 'tier1').sum()), weak_links=int(sum(1 for u in dire if cm.get((u, hc), 1) < 0.7)))
out(8, **q8)
# Q9
inc = N('Incident'); ei = inc[inc.domain == 'enterprise']; q9 = {}
for e_, g in ei.groupby('enterprise_id'): q9[e_] = dict(incidents=len(g), traced=int(g.caused_by_deployment.notna().sum()), share=round(g.caused_by_deployment.notna().mean(), 2))
out(9, **q9)
# Q10
cr = N('CloudResource'); bl = T('billing_focus'); bl['tags_app'] = bl.Tags.apply(lambda s: json.loads(s).get('application')); dep_as = Ed('DEPLOYED_AS'); mon = bl.groupby('ResourceId').BilledCost.sum()
cr['cost'] = cr.id.map(mon); q10 = {}
for e_, g in cr.groupby('enterprise_id'):
    q10[e_] = dict(billed_6m_inr=round(g.cost.sum()), tag_attributable_pct=round(100 * g[g.tag_application.notna()].cost.sum() / g.cost.sum(), 1), graph_attributable_pct=100.0)
out(10, **q10, note='graph coverage is 100% because the dataset assumes application-to-resource links exist')
# Q16 EOL
tech = N('Technology').set_index('id'); bw = Ed('BUILT_WITH'); bw['st'] = bw.dst_id.map(tech.status); bw['prod'] = bw.dst_id.map(tech['product']); bw['app'] = bw.src_id.map(comp.app_id); bw['ent'] = bw.app.map(app.enterprise_id); bw['crit'] = bw.app.map(app.criticality)
q16 = {}
for e_, g in bw[bw.st == 'eol'].groupby('ent'):
    q16[e_] = dict(components=g.src_id.nunique(), applications=g.app.nunique(), tier1_apps=int(app.loc[g.app.unique()].criticality.eq('tier1').sum()), share_of_apps_pct=round(100 * g.app.nunique() / (app.enterprise_id == e_).sum(), 1))
out(16, **q16)
# Q17 retire order
capmap = dict(zip(Ed('SUPPORTS_CAPABILITY').src_id, Ed('SUPPORTS_CAPABILITY').dst_id)); dep_in = defaultdict(set)
for u, v in zip(calls.src_id, calls.dst_id):
    a1, a2 = comp.loc[u, 'app_id'], comp.loc[v, 'app_id']
    if a1 != a2: dep_in[a2].add(a1)
q17 = {}
for e_, g in app[app.lifecycle == 'retire_decided'].groupby('enterprise_id'):
    q17[e_] = sorted([(r['name'], len(dep_in[i]), int(r.annual_run_cost_inr)) for i, r in g.iterrows()], key=lambda x: x[1])
out(17, **q17)
# Q18
runs = T('pipeline_runs'); deps = T('deployments'); pl = N('Pipeline').set_index('id'); repo = N('Repo').set_index('id'); q18 = {}
for e_, g in runs.groupby('enterprise_id'):
    d_ = deps[deps.enterprise_id == e_]; dm = g.groupby('pipeline_id').result.apply(lambda s: (s == 'failed').mean()); inc_c = d_.groupby('component_id').caused_incident.mean()
    pc = pd.DataFrame(dict(f=dm)); pc['c'] = [repo.loc[pl.loc[i, 'repo_id'], 'component_id'] for i in pc.index]; pc['i'] = pc.c.map(inc_c)
    q18[e_] = dict(runs=len(g), fail_rate=round((g.result == 'failed').mean(), 3), test_gate_failures=int((g.failed_stage == 'test').sum()), flaky_pipelines=int((dm > 0.25).sum()), corr_with_prod_incident=round(float(pc[['f', 'i']].dropna().corr().iloc[0, 1]), 2))
out(18, **q18, note='correlation reflects planted flaky pipelines')
# Q19
q19 = {}
for e_, g in cr.groupby('enterprise_id'):
    idle = g[(g.avg_cpu_pct < 5) & (g.environment != 'prod')]; q19[e_] = dict(resources=len(g), idle_nonprod=len(idle), idle_inr_month=int(idle.monthly_base_inr.sum()), no_owner_tag=int(g.tag_owner.isna().sum()), no_app_tag=int(g.tag_application.isna().sum()))
out(19, **q19)
# Q20
std = N('Standard'); q20 = {}
for e_, g in std.groupby('enterprise_id'):
    n_ = {}
    for r in g.itertuples():
        x = bw[(bw.ent == e_)]
        if r.mandates_product in ('eclipse-temurin', 'nodejs', 'rhel', 'kubernetes'): n_[r.name] = int(((x['prod'] == r.mandates_product) & (x.st != 'supported')).sum())
        else: n_[r.name + ' (apps not on it)'] = int(x[x.crit.notna()].app.nunique() - x[x['prod'] == r.mandates_product].app.nunique())
    q20[e_] = n_
out(20, **q20)
# Q11 fix-first per enterprise
q11 = {}
for e_ in ent.index:
    ap_ = app[app.enterprise_id == e_]; ret = ap_[ap_.lifecycle == 'retire_decided'].annual_run_cost_inr.sum(); g = cr[cr.enterprise_id == e_]; idle = g[(g.avg_cpu_pct < 5) & (g.environment != 'prod')].monthly_base_inr.sum() * 12
    e1 = q16.get(e_, {}).get('tier1_apps', 0) * 4_000_000; fl = q18.get(e_, {}).get('flaky_pipelines', 0) * 1_500_000
    items = [('Retire decided apps', ret, 2), ('Idle non-prod cloud', idle, 1), ('End-of-life tech on tier-1 apps', e1, 4), ('Flaky pipelines', fl, 2)]
    q11[e_] = [dict(item=a_, value_inr=int(v_), effort=ef) for a_, v_, ef in sorted(items, key=lambda x: -x[1] / x[2])]
out(11, **q11, rule='value over effort; value weights are placeholders')
# Q12
dec = N('Decision'); dd = dec[dec.decision == 'retire'].iloc[0]; out(12, decision=dd.id, enterprise=dd.enterprise_id, app=app.loc[dd.app_id, 'name'], decided=str(dd.decided_on), status=dd.status, approver=dd.approver, evidence=dd.evidence_ref, still_costing_inr=int(app.loc[dd.app_id, 'annual_run_cost_inr']), dependents=len(dep_in[dd.app_id]))
# Q14 / Q26 ageing
rows = []
for a_, r in asset.iterrows():
    if r.asset_type in ('feed', 'tie', 'chw_loop'): continue
    age = (pd.Timestamp('2026-11-27') - pd.Timestamp(r.install_date)).days / 365.25; ar = age / r.design_life_years
    sc_ = ar + (0.5 if r.battery_lot == 'LOT-7731' else 0) + (0.6 if a_ in {d['asset'] for d in drift[:2]} else 0)
    racks_ = [x for x in nx.descendants(ds, a_) if x in rack.index] if a_ in ds else []; tt = set(rack.loc[racks_].tenant_id.dropna()) if racks_ else set()
    rows.append(dict(asset=a_, site=r.site_id, type=r.asset_type, age_ratio=round(ar, 2), score=sc_, tenants=len(tt), cost=float(model.loc[r.model_id, 'replacement_cost_inr'])))
df = pd.DataFrame(rows); df['priority'] = df.score * (1 + df.tenants.clip(upper=15) / 15) / (df.cost / 1e6 + 1)
out(14, age_only_top3=df.sort_values('age_ratio', ascending=False).head(3).asset.tolist(), top=df.sort_values('priority', ascending=False).head(6)[['asset', 'type', 'age_ratio', 'tenants', 'cost']].to_dict('records'))
old = df[df.age_ratio > 1]
out(26, assets_past_design_life_by_site=old.groupby('site').size().to_dict(), replacement_cost_inr_by_site={k: float(v) for k, v in old.groupby('site').cost.sum().items()}, worst=old.sort_values('age_ratio', ascending=False).head(3)[['asset', 'age_ratio']].to_dict('records'))
# Q15
lost = exposure(['MUM1-PDU-H1-A2', 'MUM1-PDU-H1-B2'])[0]; p = penalties(lost, 4)
out(15, event='MUM1 PDU H1-A2 and H1-B2 down 4 h', penalty_inr=sum(x['penalty_inr'] for x in p), tenants=[x['tenant'] for x in p], preventive_inr=float(model.loc['MODEL-PDU', 'replacement_cost_inr'] + 2 * model.loc['MODEL-RPP', 'replacement_cost_inr']))
# Q21 residency
regs = N('Regulation').set_index('id'); st_ = Ed('SUBJECT_TO'); hosted = Ed('HOSTED_IN'); acc = N('CloudAccount').set_index('id')
need_in = set(st_[st_.dst_id.map(regs.requires_india_residency) == True].src_id); hosted['country'] = hosted.dst_id.map(acc.country); hosted['region'] = hosted.dst_id.map(acc.region)
abroad = hosted[hosted.country != 'IN']; breach = abroad[abroad.src_id.isin(need_in)]
personal = abroad[abroad.src_id.map(app.data_class).str.contains('customer|employee', na=False) & ~abroad.src_id.isin(need_in)]
out(21, breaches=[dict(app=app.loc[r.src_id, 'name'], enterprise=r.src_id and app.loc[r.src_id, 'enterprise_id'], region=r.region, data=app.loc[r.src_id, 'data_class']) for r in breach.itertuples()],
    cross_border_personal_data_to_review=[dict(app=app.loc[r.src_id, 'name'], enterprise=app.loc[r.src_id, 'enterprise_id'], region=r.region) for r in personal.itertuples()])
# Q22 DR gaps
sites_ = site; q22 = defaultdict(list)
for i, r in app[(app.hosting == 'on_prem') & (app.criticality.isin(['tier1']))].iterrows():
    if pd.isna(r.dr_site_id): q22['no_dr'].append(f"{r['name']} ({r.enterprise_id[4:]})")
    else:
        pg = sites_.loc[r.primary_site_id, 'utility_grid']; dg = sites_.loc[r.dr_site_id, 'utility_grid']
        if pg == dg: q22['dr_shares_utility_grid'].append(f"{r['name']} ({r.primary_site_id}>{r.dr_site_id})")
        elif not sites_.loc[r.dr_site_id, 'dual_feed']: q22['dr_site_single_path'].append(f"{r['name']} (DR {r.dr_site_id})")
out(22, **{k: dict(count=len(v), apps=v[:8]) for k, v in q22.items()}, tier1_on_prem_apps=int(((app.hosting == 'on_prem') & (app.criticality == 'tier1')).sum()))
# Q23 shared colo blast radius
fl = [f'MUM1-FEED-{s}' for s in 'AB'] + [f'MUM1-GEN-{g}' for g in range(1, 7)]; lostm = [r for r, n in rack_state(fl).items() if n == 0]
pen = penalties(lostm, 4); apps_m = app[(app.primary_site_id == 'MUM1')]; t1 = apps_m[apps_m.criticality == 'tier1']
t1_dr_ok = t1[t1.dr_site_id.notna() & (t1.dr_site_id.map(lambda s: sites_.loc[s, 'utility_grid'] if pd.notna(s) else '') != 'MH-WEST-1')]
out(23, racks_lost=len(lostm), tenants=len(pen), enterprises_hit=sorted(set(ten.loc[[t for t in rack.loc[lostm].tenant_id.dropna().unique()]].enterprise_id.dropna())), penalty_4h_inr=sum(x['penalty_inr'] for x in pen),
    tier1_apps_primary_here=len(t1), with_dr_on_other_grid=len(t1_dr_ok), by_enterprise=dict(Counter(t1.enterprise_id)))
# Q24 captive vs colo
rows = []
for s_ in ['PUN1', 'NOI1']:
    sp = site.loc[s_]; leased = rk[(rk.site_id == s_) & (rk.status == 'leased')]; cost = {'PUN1': 118_000_000 + 64_000_000, 'NOI1': 96_000_000 + 41_000_000}[s_]
    rows.append(dict(site=s_, leased_rated_kw=float(leased.rated_kw.sum()), measured_load_kw=round(float(leased.current_load_kw.sum())), annual_cost_inr=cost, cost_per_rated_kw_month=round(cost / 12 / leased.rated_kw.sum())))
cc = N('Contract'); colo = cc[(cc.price_inr_per_kw_month.notna())]
out(24, captive=rows, colo_price_inr_per_kw_month_median=float(colo.price_inr_per_kw_month.median()), colo_range=[float(colo.price_inr_per_kw_month.min()), float(colo.price_inr_per_kw_month.max())], note='captive cost is opex plus depreciation assumed in the generator; colo prices are invented')
# Q25 benchmark
q25 = {}
for e_, g in app.groupby('enterprise_id'):
    q25[e_] = dict(applications=len(g), on_prem_pct=round(100 * (g.hosting == 'on_prem').mean()), cloud_pct=round(100 * (g.hosting == 'cloud').mean()), median_run_cost_inr=int(g.annual_run_cost_inr.median()), tier1=int((g.criticality == 'tier1').sum()),
                    eol_app_pct=q16.get(e_, {}).get('share_of_apps_pct'), pipeline_fail_rate=q18[e_]['fail_rate'], incidents=q9[e_]['incidents'])
out(25, **q25)
json.dump(R, open(P + '/question_results.json', 'w'), indent=1, default=str)
for k in sorted(R, key=lambda x: float(str(x))): print(k, json.dumps(R[k], default=str)[:650])
