"""Volume layer v2: fact tables DERIVED from the topology so roll-ups reconcile by construction.
rack kW = sum(server power); asset load = roll-up through FEEDS/POWERS_RACK (A/B side aware, incident outages shift load);
cooling heat = rack kW -> CRAH -> pump -> loop -> chiller -> tower; mech electrical draw -> MSB; alerts cascade down the chain;
cloud billing, calls, tickets follow deployments/incidents. numpy rng(2611); graph files are not modified."""
import sys, json, math
import numpy as np, pandas as pd
D = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/eaiq_dataset_v2'
T = f'{D}/tables'; rng = np.random.default_rng(2611); rd = lambda p: pd.read_csv(f'{D}/{p}')
counts = {}
def save(df, name):
    df.to_csv(f'{T}/{name}.csv.gz', index=False, compression='gzip'); counts[name] = len(df); print(f'{name:26s}{len(df):>10,}', flush=True)
iso = lambda ix: pd.DatetimeIndex(ix).strftime('%Y-%m-%dT%H:%M:%SZ')
asset, rack, srv, ten = rd('nodes/Asset.csv'), rd('nodes/Rack.csv'), rd('nodes/Server.csv'), rd('nodes/Tenant.csv')
site = rd('nodes/Site.csv'); inc = rd('nodes/Incident.csv'); feeds = rd('edges/FEEDS.csv'); pwr = rd('edges/POWERS_RACK.csv')
cools = rd('edges/COOLS_ROW.csv'); rhr = rd('edges/ROW_HAS_RACK.csv'); leases = rd('edges/LEASES.csv'); runs_on = rd('edges/RUNS_ON.csv')
comp = rd('nodes/Component.csv'); app = rd('nodes/Application.csv'); dep = rd('tables/deployments.csv'); mr = rd('nodes/MaintenanceRecord.csv')
for c in ('opened_at', 'resolved_at'): inc[c] = pd.to_datetime(inc[c], utc=True)
hrs = pd.date_range('2026-10-01T00:00:00Z', '2026-11-27T05:00:00Z', freq='h'); TT = len(hrs)
hod = np.asarray(hrs.hour); dow = np.asarray(hrs.dayofweek); ist = (hod + 5.5) % 24
ATYPE = asset.set_index('id').asset_type.to_dict(); RATED = asset.set_index('id').rated_kw.to_dict(); SITE = asset.set_index('id').site_id.to_dict()
HALL = asset.set_index('id').hall_id.to_dict()

# ===== servers -> racks =====
srv_run = set(runs_on.dst_id); comp_app = comp.set_index('id').app_id.to_dict()
srv_app = runs_on.groupby('dst_id').src_id.first().map(comp_app)
S = len(srv)
role = srv.role.values; idle = ~srv.id.isin(srv_run).values
day = 0.5 + 0.5 * np.sin((ist - 9) / 24 * 2 * np.pi)       # peaks ~15:00 IST
night = 0.5 + 0.5 * np.sin((ist - 21) / 24 * 2 * np.pi)    # peaks ~03:00 IST
prof = np.where((role == 'batch')[:, None], night[None, :], np.where((role == 'app')[:, None], day[None, :], 0.5 + 0.2 * day[None, :]))
lvl = np.where(idle, rng.uniform(2, 6, S), rng.uniform(22, 55, S))
cpu = np.clip(lvl[:, None] * (0.55 + 0.9 * prof) * (1 + 0.08 * (dow[None, :] < 5)) + rng.normal(0, 3, (S, TT)), 0.5, 98).astype(np.float32)
ratio = np.clip(cpu / cpu.mean(1, keepdims=True), 0.4, 1.6)
spow = srv.draw_kw.values[:, None] * (0.75 + 0.25 * ratio)      # mean ~ draw_kw
spow = spow / spow.mean(1, keepdims=True) * srv.draw_kw.values[:, None]
rid = rack.id.values; ridx = {r: i for i, r in enumerate(rid)}; R = len(rack)
rk = np.zeros((R, TT), np.float32); sidx = srv.rack_id.map(ridx).values
np.add.at(rk, sidx, spow.astype(np.float32))
# colo tenant racks (no servers): tenant-correlated profile
hasrv = np.zeros(R, bool); hasrv[np.unique(sidx)] = True
lease_t = leases.set_index('dst_id').src_id.to_dict(); tn = ten.id.tolist(); ph = {t: rng.uniform(8, 14) for t in tn}; amp = {t: rng.uniform(.03, .10) for t in tn}
tf = {t: 1 + amp[t] * np.sin((ist - ph[t]) / 24 * 2 * np.pi) + 0.015 * rng.normal(0, 1, TT) for t in tn}
cur = rack.current_load_kw.fillna(0).values
for i in range(R):
    if not hasrv[i] and rack.status.iat[i] == 'leased':
        t = lease_t.get(rid[i], tn[0]); rk[i] = cur[i] * tf[t] * (1 + rng.normal(0, 0.012, TT))
rated = rack.rated_kw.values[:, None]
over = rk > 0.98 * rated; scale = np.where(over, 0.98 * rated / np.maximum(rk, 1e-6), 1.0)
rk = rk * scale; m = (scale < 1).any(0)
for i in np.where(hasrv)[0]:
    pass
# apply same scale to server power so server sum == rack (servers on racks that were clipped)
scl_rack = scale
spow = spow * scl_rack[sidx]
leased = (rack.status == 'leased').values
print('rack kw max/rated', (rk / rated).max().round(3))

# ===== power graph =====
ef = feeds[(feeds.chain == 'electrical') & (~feeds.normally_open)].copy()
ef = ef[~ef.src_id.map(ATYPE).isin(['generator', 'battery_string'])]
echild, epar = {}, {}
for s_, d_ in zip(ef.src_id, ef.dst_id): echild.setdefault(s_, []).append(d_); epar.setdefault(d_, []).append(s_)
def subtree(x):
    seen, st = {x}, [x]
    while st:
        for c in echild.get(st.pop(), []):
            if c not in seen: seen.add(c); st.append(c)
    return seen
# side weights per rack-row of POWERS_RACK; time-varying parent shares for failover
pw = pwr.copy(); pw['ri'] = pw.dst_id.map(ridx)
Wmat = np.full((len(pw), TT), .5, np.float32); EW = {}
def ew(p, c):
    if (p, c) not in EW: EW[(p, c)] = np.full(TT, 1 / len(epar[c]))
    return EW[(p, c)]
def lostset(x):
    lost = {x}; ch = True
    while ch:
        ch = False
        for c, ps in epar.items():
            if c not in lost and all(p in lost for p in ps): lost.add(c); ch = True
    return lost
dci = inc[(inc.domain == 'dc') & inc.root_cause_asset_id.notna()]
outage = []
for r in dci.itertuples():
    t = ATYPE.get(r.root_cause_asset_id)
    if t not in ('ups', 'pdu', 'rpp', 'msb', 'transformer'): continue
    if (r.resolved_at if pd.notna(r.resolved_at) else r.opened_at) < hrs[0]: continue
    a = hrs.searchsorted(r.opened_at.ceil('h')); b = hrs.searchsorted((r.resolved_at if pd.notna(r.resolved_at) else r.opened_at).ceil('h'))
    if b <= a: b = a + 1
    if a >= TT: continue
    b = min(b, TT); lost = lostset(r.root_cause_asset_id)
    for c, ps in epar.items():
        if c in lost: 
            for p in ps: ew(p, c)[a:b] = 0
            continue
        surv = [p for p in ps if p not in lost]
        if len(surv) < len(ps):
            for p in ps: ew(p, c)[a:b] = 0 if p in lost else 1 / len(surv)
    Wmat[pw.src_id.isin(lost).values, a:b] = 0
    outage.append((r.id, r.root_cause_asset_id, hrs[a], hrs[b - 1]))
rowsum = np.zeros((R, TT), np.float32); np.add.at(rowsum, pw.ri.values, Wmat)
Wmat = Wmat / np.maximum(rowsum[pw.ri.values], 1e-6)
rpp_leaf = {}
for rp, g in pw.groupby('src_id'):
    rpp_leaf[rp] = (rk[g.ri.values] * Wmat[g.index.values]).sum(0)

# ambient + cooling
AMB = {'MUM1': 29, 'MUM2': 29, 'CHN1': 29.5, 'HYD1': 26, 'PUN1': 25, 'NOI1': 22}
amb = {s: AMB[s] - 0.1 * np.arange(TT) / 24 * (1 if s == 'NOI1' else .2) + 4 * np.sin((ist - 9.5) / 24 * 2 * np.pi) + rng.normal(0, .5, TT) for s in AMB}
rhum = {s: np.clip(65 - 1.5 * (amb[s] - AMB[s]) + rng.normal(0, 4, TT), 25, 98) for s in AMB}
cf = feeds[feeds.chain == 'cooling']; cchild, cpar = {}, {}
for s_, d_ in zip(cf.src_id, cf.dst_id): cchild.setdefault(s_, []).append(d_); cpar.setdefault(d_, []).append(s_)
rowheat = {}; rr_ = rhr.copy(); rr_['i'] = rr_.dst_id.map(ridx)
for rw, g in rr_.groupby('src_id'): rowheat[rw] = rk[g.i.values].sum(0)
ncr = cools.groupby('dst_id').src_id.nunique().to_dict(); cr_rows = cools.groupby('src_id').dst_id.agg(list).to_dict()
heat, memo_h = {}, {}
def COP(s): return np.clip(6.2 - 0.14 * (amb[s] - 20), 3.5, 7.0)
def H(n):
    if n in heat: return heat[n]
    t = ATYPE[n]
    if t == 'crah': v = sum(rowheat[r] / ncr[r] for r in cr_rows.get(n, []) if r in rowheat) if n in cr_rows else np.zeros(TT)
    else:
        v = np.zeros(TT)
        for c in cchild.get(n, []):
            hc = H(c)
            if t == 'cooling_tower': hc = hc * (1 + 1 / COP(SITE[c]))
            v = v + hc / len(cpar[c])
    heat[n] = np.asarray(v, np.float64); return heat[n]
for n in asset.id:
    if ATYPE[n] in ('crah', 'pump', 'chw_loop', 'chiller', 'cooling_tower'): H(n)
# electrical draw of mechanical assets, scaled per site by a cooling-efficiency factor calibrated to pue_monthly (Oct 2026)
LOSS = {'ups': 1 / 0.95, 'transformer': 1 / 0.985, 'pdu': 1 / 0.99, 'rpp': 1 / 0.995, 'msb': 1 / 0.995}
def build(K):
    global elec, load
    elec = {}
    for n, t in ATYPE.items():
        k = K[SITE[n]]
        if t == 'crah': elec[n] = k * RATED[n] * 0.045 * (0.35 + 0.65 * np.clip(heat[n] / RATED[n], 0, 1.2))
        elif t == 'chiller': elec[n] = k * heat[n] / COP(SITE[n])
        elif t == 'cooling_tower': elec[n] = k * 0.03 * heat[n]
        elif t == 'pump':
            par = cpar.get(n, [None])[0]; u = np.clip(heat[par] / RATED[par], 0, 1.2) if par else 0.5
            elec[n] = k * RATED[n] * (0.35 + 0.65 * u)
    load = {}
    def L(n):
        if n in load: return load[n]
        t = ATYPE[n]
        if t == 'rpp': v = rpp_leaf.get(n, np.zeros(TT)).astype(np.float64)
        elif n in elec: v = elec[n]
        else:
            v = np.zeros(TT)
            for c in echild.get(n, []): v = v + L(c) * ew(n, c)
        v = v * LOSS.get(t, 1.0); load[n] = v; return v
    for n in asset.id:
        if ATYPE[n] not in ('generator', 'battery_string', 'tie', 'chw_loop') and n not in load: L(n)
    return L
pm_ = rd('tables/pue_monthly.csv'); target = pm_[pm_.month == '2026-10-01'].set_index('site_id').pue.to_dict()
oct_n = 31 * 24; sites = list(AMB); ITs = {s_: rk[[i for i in range(R) if rack.site_id.iat[i] == s_]][:, :oct_n].sum(0).mean() for s_ in sites}
def pue_of(K):
    build(K); return {s_: np.mean(sum(load[n][:oct_n] for n in asset.id if ATYPE[n] == 'feed' and SITE[n] == s_)) / ITs[s_] for s_ in sites}
p1 = pue_of({s_: 1.0 for s_ in sites}); p0 = pue_of({s_: 0.5 for s_ in sites}); Kc = {}
for s_ in sites:
    b_ = 2 * (p1[s_] - p0[s_]); a_ = p1[s_] - b_; Kc[s_] = max(0.05, (target[s_] - a_) / b_)
build(Kc); print('cooling efficiency factor per site', {k: round(v, 2) for k, v in Kc.items()})

# ===== asset state table =====
temp_over = {}
tel = rd('tables/telemetry.csv'); tel['ts'] = pd.to_datetime(tel.ts, utc=True)
bt = tel[tel.metric == 'battery_temp_c']
for a_, g in bt.groupby('asset_id'):
    xs = (g.ts - hrs[0]).dt.total_seconds().values / 3600; temp_over[a_] = (xs, g.value.values)
rows = []
tl = np.arange(TT)
for n, t in ATYPE.items():
    if t in ('generator', 'tie'): continue
    s_ = SITE[n]; rt = RATED[n] if pd.notna(RATED[n]) else np.nan
    if t == 'battery_string':
        if n in temp_over:
            xs, ys = temp_over[n]; base0 = ys[:6].mean(); v = np.where(tl < xs[0], base0, np.interp(tl, xs, ys)) + rng.normal(0, .12, TT)
        else: v = 25 + rng.normal(0, .25, TT) + 0.05 * (amb[s_] - AMB[s_])
        rows.append((n, np.full(TT, np.nan), np.full(TT, np.nan), v)); continue
    if t in ('crah', 'chiller', 'cooling_tower', 'chw_loop'):
        pct = 100 * heat[n] / rt; lk = elec.get(n, np.full(TT, np.nan)); 
        tmp = (18 + 0.03 * (pct - 50) + rng.normal(0, .3, TT)) if t == 'crah' else ((7 + 0.025 * (pct - 60) + rng.normal(0, .15, TT)) if t == 'chiller' else np.full(TT, np.nan))
        rows.append((n, lk, pct, tmp)); continue
    lk = load[n]; df_ = asset.set_index('id').derate_factor.get(n, 1.0)
    rows.append((n, lk, 100 * lk / (rt * (df_ if pd.notna(df_) else 1)), np.full(TT, np.nan)))
asv = pd.DataFrame({'asset_id': np.repeat([r[0] for r in rows], TT), 'ts': np.tile(iso(hrs), len(rows)),
                    'load_kw': np.concatenate([r[1] for r in rows]).round(2), 'load_pct': np.concatenate([r[2] for r in rows]).round(2), 'temp_c': np.concatenate([r[3] for r in rows]).round(2)})
save(asv, 'asset_state_hourly')
pct_idx = {r[0]: r[2] for r in rows}
# ===== rack, server, weather tables =====
sel = leased
rp = pd.DataFrame({'rack_id': np.repeat(rid[sel], TT), 'ts': np.tile(iso(hrs), sel.sum()), 'kw': rk[sel].ravel().round(3)}); save(rp, 'rack_power_hourly')
sm = pd.DataFrame({'server_id': np.repeat(srv.id.values, TT), 'ts': np.tile(iso(hrs), S), 'cpu_pct': cpu.ravel().round(1), 'power_kw': spow.ravel().round(3)}); save(sm, 'server_metrics_hourly')
wx = pd.DataFrame({'site_id': np.repeat(list(AMB), TT), 'ts': np.tile(iso(hrs), len(AMB)), 'ambient_c': np.concatenate([amb[s] for s in AMB]).round(1), 'rh_pct': np.concatenate([rhum[s] for s in AMB]).round(0)}); save(wx, 'weather_hourly')

# ===== topology helpers for alerts / tickets =====
def desc_assets(x):
    seen, st = {x}, [x]
    ch = {}
    for dct in (echild, cchild):
        for k, v in dct.items(): ch.setdefault(k, []).extend(v)
    while st:
        for c in ch.get(st.pop(), []):
            if c not in seen: seen.add(c); st.append(c)
    return seen
rack_by_rpp = pwr.groupby('src_id').dst_id.agg(list).to_dict()
row_of_rack = rhr.set_index('dst_id').src_id.to_dict(); rows_of_crah = cr_rows
racks_by_row = rhr.groupby('src_id').dst_id.agg(list).to_dict()
def racks_of(x):
    ds = desc_assets(x); rs = set()
    for a_ in ds:
        t = ATYPE.get(a_)
        if t == 'rpp': rs.update(rack_by_rpp.get(a_, []))
        if t == 'crah':
            for r in rows_of_crah.get(a_, []): rs.update(racks_by_row.get(r, []))
    return sorted(rs)
tenant_of = leases.set_index('dst_id').src_id.to_dict()
SEVR = ['info', 'warning', 'minor', 'major', 'critical']

# ===== alert events =====
ev = []
def add(site_, tgt, ttype, cls, sev, t, dur, origin, root='', incid=''):
    ev.append((site_, tgt, ttype, cls, sev, t, t + pd.Timedelta(minutes=float(dur)), origin, root, incid))
ROOTCLS = {'ups': 'ups_fault', 'pdu': 'breaker_trip', 'rpp': 'breaker_trip', 'msb': 'breaker_trip', 'transformer': 'overtemp', 'battery_string': 'resistance_high', 'crah': 'fan_fault', 'pump': 'pump_fault', 'chiller': 'chiller_trip', 'cooling_tower': 'fan_fault'}
rootid = {}
for r in inc[inc.domain == 'dc'].itertuples():
    ra = r.root_cause_asset_id
    if pd.isna(ra) or r.opened_at > pd.Timestamp('2026-11-27T05:00:00Z'): continue
    t0 = r.opened_at; dur = (r.duration_min if pd.notna(r.duration_min) else 60); ty = ATYPE[ra]
    add(SITE[ra], ra, 'Asset', ROOTCLS.get(ty, 'fault'), 'critical' if r.severity <= 2 else 'major', t0, dur, 'incident_root', '', r.id); root = len(ev)
    ds = desc_assets(ra) - {ra}
    for a_ in list(ds)[:30]:
        dt = rng.uniform(.3, 4) if ty in ('ups', 'pdu', 'rpp', 'msb', 'transformer') else rng.uniform(4, 20)
        c = 'input_lost' if ATYPE[a_] in ('ups', 'pdu', 'rpp', 'msb') else ('supply_temp_high' if ATYPE[a_] == 'crah' else 'flow_low')
        add(SITE[ra], a_, 'Asset', c, 'major', t0 + pd.Timedelta(minutes=dt), dur - dt, 'cascade', ra, r.id)
    rs = racks_of(ra)
    for rk_ in rs[:40]:
        dt = rng.uniform(.5, 5) if ty in ('ups', 'pdu', 'rpp', 'msb', 'transformer') else rng.uniform(8, 30)
        add(SITE[ra], rk_, 'Rack', 'single_feed' if ty in ('ups', 'pdu', 'rpp', 'msb', 'transformer') else 'inlet_temp_high', 'warning', t0 + pd.Timedelta(minutes=dt), max(dur - dt, 5), 'cascade', ra, r.id)
# threshold alerts from state
P = asv.copy(); P['ts'] = pd.to_datetime(P.ts, utc=True)
hi = P[(P.load_pct > 85) & P.asset_id.map(ATYPE).isin(['ups', 'pdu', 'rpp', 'chiller', 'crah', 'transformer'])]
for a_, g in hi.groupby('asset_id'):
    tt = g.ts.sort_values().tolist(); st = tt[0]; prev = tt[0]
    for x in tt[1:] + [None]:
        if x is None or (x - prev) > pd.Timedelta(hours=1):
            add(SITE[a_], a_, 'Asset', 'load_high', 'warning', st, (prev - st).total_seconds() / 60 + 60, 'threshold'); 
            if x is not None: st = x
        if x is not None: prev = x
bh = P[(P.asset_id.map(ATYPE) == 'battery_string') & (P.temp_c > 29.5)]
for a_, g in bh.groupby('asset_id'):
    add(SITE[a_], a_, 'Asset', 'high_temp', 'warning', g.ts.min(), (g.ts.max() - g.ts.min()).total_seconds() / 60 + 60, 'threshold')
# transient noise (auto-clearing flaps), 12 months
NN = 80_000; w = pd.Series(asset.asset_type.map({'rpp': 3, 'pdu': 3, 'crah': 3, 'ups': 2, 'battery_string': 4, 'pump': 2}).fillna(1).values); w /= w.sum()
ai = rng.choice(len(asset), NN, p=w.values); ts_ = pd.Timestamp('2026-11-27', tz='UTC') - pd.to_timedelta(rng.random(NN) * 365 * 86400, unit='s')
CL = {'battery_string': ['comm_loss', 'resistance_trend'], 'crah': ['filter_dp', 'comm_loss'], 'ups': ['comm_loss', 'bypass_blip'], 'pdu': ['comm_loss', 'breaker_warn'], 'rpp': ['comm_loss', 'breaker_warn']}
for k in range(NN):
    a_ = asset.id.iat[ai[k]]; add(SITE[a_], a_, 'Asset', rng.choice(CL.get(ATYPE[a_], ['comm_loss', 'status_change'])), rng.choice(['info', 'warning', 'minor'], p=[.5, .4, .1]), ts_[k], rng.exponential(4) + .5, 'transient')
al = pd.DataFrame(ev, columns=['site_id', 'target_id', 'target_type', 'alert_class', 'severity', 'raised_at', 'cleared_at', 'origin', 'root_asset_id', 'incident_id']).sort_values('raised_at').reset_index(drop=True)
al.insert(0, 'id', [f'AE-{i:06d}' for i in range(len(al))]); al['raised_at'] = iso(al.raised_at); al['cleared_at'] = iso(al.cleared_at); save(al, 'alert_events')

# ===== work orders (PM schedule + corrective from incidents + maintenance records) =====
PM = {'ups': 180, 'pdu': 365, 'rpp': 365, 'transformer': 365, 'msb': 365, 'ats': 180, 'generator': 30, 'crah': 90, 'chiller': 90, 'pump': 90, 'cooling_tower': 90, 'battery_string': 90, 'cooling_tower ': 90}
wo = []; end = pd.Timestamp('2026-11-27', tz='UTC'); n_ = 0
for a_ in asset.itertuples():
    iv = PM.get(a_.asset_type)
    if not iv: continue
    t0 = end - pd.Timedelta(days=int(rng.integers(0, iv)))
    while t0 > end - pd.Timedelta(days=730):
        wo.append((a_.site_id, a_.id, 'PM', t0 + pd.Timedelta(hours=float(rng.uniform(3, 9))), rng.gamma(2, 1.2), rng.choice(['Electrical Ops', 'Mechanical Ops', 'Facility Mgmt', 'Vendor']), '', ''))
        t0 -= pd.Timedelta(days=iv * float(rng.uniform(.9, 1.1)))
for r in inc[(inc.domain == 'dc') & inc.root_cause_asset_id.notna()].itertuples():
    wo.append((r.site_id, r.root_cause_asset_id, 'corrective', r.opened_at + pd.Timedelta(minutes=30), rng.gamma(3, 2), 'Electrical Ops', r.id, ''))
for r in mr.itertuples():
    wo.append((SITE[r.asset_id], r.asset_id, r.kind if r.kind in ('test', 'corrective') else 'inspection', pd.Timestamp(r.performed_on, tz='UTC') + pd.Timedelta(hours=10), rng.gamma(2, 1.5), r.team, '', r.id))
woD = pd.DataFrame(wo, columns=['site_id', 'asset_id', 'kind', 'opened_at', 'hours_spent', 'team', 'incident_id', 'maintenance_record_id']).sort_values('opened_at').reset_index(drop=True)
woD.insert(0, 'id', [f'WO-{i:06d}' for i in range(len(woD))]); woD['hall_id'] = woD.asset_id.map(HALL); woD['hours_spent'] = woD.hours_spent.round(1)
woS = woD.copy(); woS['opened_at'] = iso(woS.opened_at); save(woS, 'work_orders')

# ===== tenant tickets (baseline + incident-driven) and access log (tickets + work orders + routine) =====
rackinfo = rack.set_index('id'); tsite = leases.merge(rack[['id', 'site_id', 'hall_id']], left_on='dst_id', right_on='id').groupby('src_id').agg(site=('site_id', 'first'), halls=('hall_id', list))
tk = []
for r in inc[inc.domain == 'dc'].itertuples():
    if pd.isna(r.root_cause_asset_id) or ATYPE.get(r.root_cause_asset_id) not in ATYPE.values(): continue
    ty = ATYPE[r.root_cause_asset_id]; rs = racks_of(r.root_cause_asset_id); ts__ = sorted({tenant_of[x] for x in rs if x in tenant_of})
    for t_ in ts__:
        tk.append((t_, 'incident notification' if ty not in ('crah', 'pump', 'chiller', 'cooling_tower') else 'temperature query', r.opened_at + pd.Timedelta(minutes=float(rng.uniform(5, 40))), 'P2' if r.severity <= 2 else 'P3', rng.exponential(4), r.id))
NB = 38_000; tt_ = ten[ten.kind != 'captive'] if 'kind' in ten else ten; ids = tt_.id.values
tb = rng.choice(ids, NB, p=None); 
cats = rng.choice(['remote hands', 'access request', 'cross-connect', 'power query', 'billing', 'temperature query'], NB, p=[.32, .28, .17, .1, .1, .03])
tb_t = end - pd.to_timedelta(rng.random(NB) * 730 * 86400, unit='s')
for i in range(NB): tk.append((tb[i], cats[i], tb_t[i], rng.choice(['P4', 'P3', 'P2'], p=[.55, .38, .07]), rng.exponential(6), ''))
tkD = pd.DataFrame(tk, columns=['tenant_id', 'category', 'opened_at', 'priority', 'resolution_hours', 'incident_id']).sort_values('opened_at').reset_index(drop=True)
tkD.insert(0, 'id', [f'TKT-{i:06d}' for i in range(len(tkD))]); tkD['resolution_hours'] = tkD.resolution_hours.round(1)
acc = []
for r in tkD[tkD.category.isin(['remote hands', 'access request'])].itertuples():
    if r.tenant_id not in tsite.index: continue
    h = rng.choice(tsite.halls[r.tenant_id]); s_ = tsite.site[r.tenant_id]; t0 = r.opened_at + pd.Timedelta(hours=float(rng.uniform(2, 30)))
    for ev_, dm in (('entry', 0), ('exit', float(rng.uniform(.5, 3)))): acc.append((t0 + pd.Timedelta(hours=dm), s_, r.tenant_id, h, 'tenant', ev_, r.id, ''))
for r in woD.itertuples():
    if pd.isna(r.hall_id) or r.hall_id == '': continue
    for ev_, dm in (('entry', 0), ('exit', r.hours_spent)): acc.append((r.opened_at + pd.Timedelta(hours=float(dm)), r.site_id, '', r.hall_id, 'engineer', ev_, '', r.id))
NR = 90_000; rt_ = rng.choice(list(tsite.index), NR)
for i in range(NR):
    t_ = rt_[i]; t0 = end - pd.Timedelta(seconds=float(rng.random() * 180 * 86400)); h = rng.choice(tsite.halls[t_])
    for ev_, dm in (('entry', 0), ('exit', float(rng.uniform(.3, 2)))): acc.append((t0 + pd.Timedelta(hours=dm), tsite.site[t_], t_, h, 'tenant', ev_, '', ''))
ac = pd.DataFrame(acc, columns=['ts', 'site_id', 'tenant_id', 'hall_id', 'person_type', 'event', 'ticket_id', 'work_order_id']).sort_values('ts').reset_index(drop=True)
ac['ts'] = iso(ac.ts); save(ac, 'access_log')
tkS = tkD.copy(); tkS['opened_at'] = iso(tkS.opened_at); save(tkS, 'tenant_tickets')

# ===== colo billing: last full month metered from rack telemetry, back-cast earlier =====
oct_ = pd.Series(rk.sum(1)[: 31 * 24] , index=rid) if False else None
octk = pd.Series(rk[:, : 31 * 24].sum(1), index=rid)   # kWh in Oct (1h steps)
r2 = leases.rename(columns={'src_id': 'tenant_id', 'dst_id': 'rack_id'}).merge(rack[['id', 'site_id']], left_on='rack_id', right_on='id')
con = rd('nodes/Contract.csv'); pr = con.dropna(subset=['price_inr_per_kw_month']).set_index(['tenant_id', 'site_id']).price_inr_per_kw_month.to_dict()
r2 = r2[[(t, s) in pr for t, s in zip(r2.tenant_id, r2.site_id)]].reset_index(drop=True); price = np.array([pr[(t, s)] for t, s in zip(r2.tenant_id, r2.site_id)])
base_kwh = octk.reindex(r2.rack_id).values; mo = pd.date_range('2024-12-01', '2026-10-01', freq='MS'); parts = []
for k, mth in enumerate(mo):
    f = 1 - 0.012 * (len(mo) - 1 - k) + (rng.normal(0, .015, len(r2)) if k < len(mo) - 1 else 0); kwh = base_kwh * f * (mth.days_in_month * 24 / (31 * 24))
    kwv = kwh / (mth.days_in_month * 24)
    parts.append(pd.DataFrame({'month': mth.strftime('%Y-%m-%d'), 'tenant_id': r2.tenant_id, 'site_id': r2.site_id, 'rack_id': r2.rack_id, 'metered_kwh': kwh.round(0), 'avg_kw': kwv.round(3), 'billed_inr': (kwv * price).round(0)}))
save(pd.concat(parts), 'colo_billing_monthly')

# ===== enterprise: cloud billing (follows deployments + incidents) =====
res = rd('nodes/CloudResource.csv'); D365 = pd.date_range(end='2026-11-26', periods=365, tz='UTC'); n365 = 365
ai_ = inc[inc.domain == 'enterprise'].copy(); fac = {}
dep['deployed_at'] = pd.to_datetime(dep.deployed_at, utc=True)
for a_ in res.app_id.dropna().unique(): fac[a_] = np.ones(n365)
for r in dep.itertuples():
    if r.app_id in fac:
        k = D365.searchsorted(r.deployed_at.normalize())
        if 0 <= k < n365: fac[r.app_id][k:k + 3] *= 1.06
for r in ai_.itertuples():
    if r.app_id in fac:
        k = D365.searchsorted(r.opened_at.normalize()); 
        if 0 <= k < n365: fac[r.app_id][k:k + 2] *= 1.12
F = np.vstack([fac.get(a_, np.ones(n365)) for a_ in res.app_id]); parts = []
skus = [('Compute / Usage', .62), ('Network egress', .23), ('Storage / Operations', .15)]
wk = (1 - 0.18 * (D365.dayofweek.values >= 5))[None, :]; wk = wk / wk.mean()
for nm, sh in skus:
    c = (res.monthly_base_inr.values[:, None] * 12 / 365 * sh * F * wk * (1 + rng.normal(0, .05, (len(res), n365)))).clip(0)
    parts.append(pd.DataFrame({'ChargePeriodStart': np.tile(D365.strftime('%Y-%m-%d'), len(res)), 'ProviderName': np.repeat(res.provider.map({'gcp': 'Google Cloud', 'aws': 'AWS', 'azure': 'Microsoft'}).values, n365), 'RegionId': np.repeat(res.region.values, n365), 'SubAccountId': np.repeat(res.account_id.values, n365), 'ResourceId': np.repeat(res.id.values, n365), 'ServiceCategory': np.repeat(res.service_category.values, n365), 'ServiceName': np.repeat(res.service_name.values, n365), 'SkuDescription': nm, 'BilledCost': c.ravel().round(2), 'BillingCurrency': 'INR', 'ChargeCategory': 'Usage', 'x_tag_application': np.repeat(res.tag_application.fillna('').values, n365), 'x_tag_owner': np.repeat(res.tag_owner.fillna('').values, n365)}))
save(pd.concat(parts).sort_values(['ChargePeriodStart', 'ResourceId']), 'cloud_billing_daily')

# ===== CI/CD extra runs: stages from pipeline definition, failure rate by app lifecycle =====
pl = rd('nodes/Pipeline.csv'); hr_ = rd('edges/HAS_REPO.csv').set_index('dst_id').src_id.to_dict(); bl = rd('edges/BUILDS.csv').set_index('src_id').dst_id.to_dict()
lc = app.set_index('id').lifecycle.to_dict(); lcp = [lc.get(comp_app.get(hr_.get(bl.get(p)))) for p in pl.id]
SD = {'build': 5, 'test': 9, 'sast': 4, 'sca': 3, 'deploy_dev': 3, 'deploy_uat': 4, 'deploy_prod': 4}
N = 360_000; pi = rng.integers(0, len(pl), N); trig = rng.choice(['pull_request', 'nightly', 'manual'], N, p=[.78, .18, .04])
t2 = pd.Timestamp('2026-11-27', tz='UTC') - pd.to_timedelta(rng.random(N) * 365 * 86400, unit='s')
stg = [s.split(';') for s in pl.stages]; pf = np.array([0.20 if l == 'retire_decided' else 0.12 for l in lcp])
out_dur = np.zeros(N, int); out_res = np.empty(N, object); out_fs = np.empty(N, object)
for k in range(N):
    ss = stg[pi[k]]; ss = [s for s in ss if not s.startswith('deploy')] if trig[k] != 'manual' else ss
    failed = rng.random() < pf[pi[k]] and len(ss) > 0
    if failed:
        j = int(rng.choice(len(ss), p=np.array([SD.get(s, 3) for s in ss], float) / sum(SD.get(s, 3) for s in ss))); out_fs[k] = ss[j]; ss = ss[:j + 1]; out_res[k] = 'failed'
    else: out_fs[k] = ''; out_res[k] = 'passed' if rng.random() > .03 else 'cancelled'
    out_dur[k] = max(1, int(sum(SD.get(s, 3) * rng.uniform(.6, 1.5) for s in ss)))
pr_ = pd.DataFrame({'id': [f'RUN-X-{i:06d}' for i in range(N)], 'enterprise_id': pl.enterprise_id.values[pi], 'pipeline_id': pl.id.values[pi], 'started_at': iso(t2), 'trigger': trig, 'duration_min': out_dur, 'result': out_res, 'failed_stage': out_fs}).sort_values('started_at')
save(pr_, 'pipeline_runs_extra')

# ===== service calls: errors/latency rise on incident days of the affected component =====
cl = rd('edges/CALLS.csv'); E = len(cl); Dd = pd.date_range(end='2026-11-26', periods=365, tz='UTC')
calls = (10 ** rng.uniform(3, 6.3, E))[:, None] * (1 + .1 * rng.normal(0, 1, (E, 365))) * (1 - .15 * (Dd.dayofweek.values >= 5))[None, :]
p95 = (10 ** rng.uniform(1.3, 2.6, E))[:, None] * (1 + .08 * rng.normal(0, 1, (E, 365))); er = rng.beta(1, 300, E)[:, None] * (1 + .5 * rng.random((E, 365)))
cbd = rd('edges/CAUSED_BY_DEPLOYMENT.csv'); inc_t = ai_.set_index('id').opened_at.to_dict(); dst_i = {}
for i, d_ in enumerate(cl.dst_id): dst_i.setdefault(d_, []).append(i)
for r in cbd.itertuples():
    k = Dd.searchsorted(inc_t[r.src_id].normalize())
    if 0 <= k < 365:
        for i in dst_i.get(r.dst_id, []): er[i, k:k + 2] *= 6; p95[i, k:k + 2] *= 1.5
sc = pd.DataFrame({'day': np.tile(Dd.strftime('%Y-%m-%d'), E), 'src_id': np.repeat(cl.src_id.values, 365), 'dst_id': np.repeat(cl.dst_id.values, 365), 'calls': calls.ravel().round(0).astype(np.int64), 'p95_ms': p95.ravel().round(1), 'error_rate': er.ravel().round(5)}); save(sc, 'service_calls_daily')

# ===== ITSM: one incident ticket per enterprise incident, one change per deployment, tail of requests =====
it = []
for r in ai_.itertuples(): it.append((r.enterprise_id, r.app_id, 'incident', r.opened_at + pd.Timedelta(minutes=float(rng.uniform(1, 10))), f'P{min(int(r.severity), 4)}', (r.duration_min or 60) / 60, r.id, ''))
rb = dict(zip(dep.id, dep.rolled_back))
for r in dep.itertuples(): it.append((r.enterprise_id, r.app_id, 'change', r.deployed_at - pd.Timedelta(hours=float(rng.uniform(2, 72))), 'P3', rng.exponential(2), '', r.id))
NT = 35_000; ap = app.sample(NT, replace=True, random_state=3, weights=np.log1p(app.users.fillna(1)) + 1).reset_index(drop=True); tt3 = end - pd.to_timedelta(rng.random(NT) * 365 * 86400, unit='s')
for i in range(NT): it.append((ap.enterprise_id[i], ap.id[i], rng.choice(['service_request', 'problem'], p=[.93, .07]), tt3[i], rng.choice(['P4', 'P3', 'P2'], p=[.55, .38, .07]), rng.exponential(9), '', ''))
itD = pd.DataFrame(it, columns=['enterprise_id', 'app_id', 'type', 'opened_at', 'priority', 'resolution_hours', 'incident_id', 'deployment_id']).sort_values('opened_at').reset_index(drop=True)
itD.insert(0, 'id', [f'ITSM-{i:06d}' for i in range(len(itD))]); itD['opened_at'] = iso(itD.opened_at); itD['resolution_hours'] = itD.resolution_hours.round(1); save(itD, 'itsm_tickets')
json.dump({'counts': counts, 'total': sum(counts.values()), 'outage_windows_applied': [(a, b, str(c), str(d)) for a, b, c, d in outage]}, open(f'{D}/volume_counts.json', 'w'), indent=1); print('TOTAL', sum(counts.values()))
