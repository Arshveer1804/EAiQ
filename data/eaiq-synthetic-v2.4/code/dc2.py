import sys
sys.path.insert(0, '/home/claude/gen')
import common
from common import *
import math
from collections import defaultdict

R = rnd
TABLES = {'telemetry': [], 'pue_monthly': []}
TRUTH = {}
D = dt.datetime

MODELS = {
    'ats': ('Arcflux', 'ATS-6000', 'ats', 25, 4200000, 120), 'gen': ('Kelvara', 'G2000-D', 'generator', 25, 38000000, 180),
    'tx': ('Arcflux', 'TX-3000', 'transformer', 30, 9500000, 150), 'ups': ('Voltaris', 'UPS-650', 'ups', 15, 6800000, 90),
    'batt': ('Voltaris', 'VB-325 VRLA', 'battery_string', 5, 1900000, 45), 'pdu': ('Arcflux', 'PDU-320', 'pdu', 20, 1200000, 60),
    'rpp': ('Arcflux', 'RPP-200', 'rpp', 20, 650000, 45), 'msb': ('Arcflux', 'MSB-2500', 'msb', 25, 3100000, 90),
    'chiller': ('Thermonix', 'CH-1200', 'chiller', 20, 21000000, 150), 'tower': ('Thermonix', 'CT-1500', 'cooling_tower', 20, 7800000, 120),
    'pump': ('Thermonix', 'P-90', 'pump', 15, 900000, 30), 'crah': ('Thermonix', 'CR-250', 'crah', 12, 2100000, 60),
    'feed': ('Utility', 'HT feed', 'feed', 40, 0, 0), 'tie': ('Arcflux', 'TIE-6000', 'tie', 20, 2600000, 90),
    'loop': ('Thermonix', 'CHW loop', 'chw_loop', 30, 0, 0),
}
for k, (mk, md, typ, life, cost, lead) in MODELS.items():
    N('AssetModel', id='MODEL-' + k.upper(), make=mk, model=md, asset_type=typ, design_life_years=life, replacement_cost_inr=cost, lead_time_days=lead)

SITES = [
    dict(code='MUM1', name='Nexus Mumbai-1', city='Mumbai', state='Maharashtra', kind='colo', operator='Nexus DC', tier='Tier III', halls=3, rows=8, rpr=20,
         kw=[6, 7.5, 8], dual=True, cool_f=1.0, year=2019, grid='MH-WEST-1', zone='III', occ=0.93, price=9800, bad_lot=True,
         tenants=[('T-AARAV', 20), ('T-BANK', 60), ('T-BRIGHT', 40), ('T-INDUS', 24), ('T-EVEREST', 20), ('T-COBALT', 28), ('T-FALCON', 16), ('T-NIMBUS', 20), ('T-DHRUV', 12), ('T-LOTUS', 6)]),
    dict(code='MUM2', name='Nexus Navi Mumbai-2', city='Navi Mumbai', state='Maharashtra', kind='colo', operator='Nexus DC', tier='Tier III', halls=4, rows=8, rpr=16,
         kw=[8, 10, 12, 15], dual=True, cool_f=0.86, df={'H2': 0.78}, year=2023, grid='MH-WEST-1', zone='III', occ=0.66, price=11200, bad_lot=False,
         tenants=[('T-GANDIVA', 48, 'dense'), ('T-AARAV', 40), ('T-BRIGHT', 24), ('T-ZEN', 16), ('T-BANK', 24), ('T-HELIX', 12), ('T-MANDALA', 20)]),
    dict(code='CHN1', name='SouthGrid Chennai-1', city='Chennai', state='Tamil Nadu', kind='colo', operator='SouthGrid DC', tier='Tier III', halls=2, rows=8, rpr=20,
         kw=[6, 8], dual=True, cool_f=1.0, year=2017, grid='TN-1', zone='III', occ=0.86, price=8600, bad_lot=False,
         tenants=[('T-BANK', 20), ('T-INDUS', 20), ('T-AARAV', 30), ('T-JALADHI', 20), ('T-KAVERI', 16), ('T-PRAGATI', 28), ('T-DHRUV', 16), ('T-ORBIT', 12)]),
    dict(code='HYD1', name='SouthGrid Hyderabad-1', city='Hyderabad', state='Telangana', kind='colo', operator='SouthGrid DC', tier='Tier III', halls=3, rows=6, rpr=16,
         kw=[8, 10, 15], dual=True, cool_f=1.0, year=2021, grid='TS-1', zone='II', occ=0.62, price=9100, bad_lot=True,
         tenants=[('T-GCC', 24), ('T-ZEN', 14), ('T-GANDIVA', 24, 'dense'), ('T-BRIGHT', 12), ('T-HELIX', 16), ('T-PRAGATI', 16), ('T-COBALT', 12)]),
    dict(code='PUN1', name='Halden GCC Pune Data Centre', city='Pune', state='Maharashtra', kind='captive', owner='ENT-GCC', operator='Halden GCC', tier='Tier III', halls=2, rows=8, rpr=16,
         kw=[7, 10], dual=True, cool_f=1.0, year=2014, grid='MH-PUNE-1', zone='III', occ=0.78, price=None, bad_lot=False,
         tenants=[('T-GCC', 200)], opex=118_000_000, dep=64_000_000),
    dict(code='NOI1', name='Bharat Mercantile Bank DR Centre Noida', city='Noida', state='Uttar Pradesh', kind='captive', owner='ENT-BANK', operator='Bharat Mercantile Bank', tier='Tier II', halls=2, rows=6, rpr=16,
         kw=[6, 8], dual=False, cool_f=1.0, year=2009, grid='UP-NCR-1', zone='IV', occ=0.55, price=None, bad_lot=False,
         tenants=[('T-BANK', 105)], opex=96_000_000, dep=41_000_000),
]

TENANTS = [  # id, name, kind, tier, util, enterprise
    ('T-BANK', 'Bharat Mercantile Bank', 'enterprise', 'gold', 0.62, 'ENT-BANK'), ('T-GCC', 'Halden Global Services India', 'enterprise', 'gold', 0.52, 'ENT-GCC'),
    ('T-ZEN', 'Zenith Commerce', 'enterprise', 'silver', 0.7, 'ENT-ZEN'), ('T-AARAV', 'Aarav Cloud Systems', 'cloud', 'gold', 0.74, None),
    ('T-BRIGHT', 'Brightpath Telecom', 'telco', 'gold', 0.66, None), ('T-INDUS', 'Indus Payments', 'fintech', 'gold', 0.6, None),
    ('T-EVEREST', 'Everest Insurance', 'insurance', 'gold', 0.5, None), ('T-COBALT', 'Cobalt Retail Group', 'retail', 'silver', 0.45, None),
    ('T-FALCON', 'Falcon Media Networks', 'media', 'silver', 0.55, None), ('T-NIMBUS', 'Nimbus Analytics', 'analytics', 'bronze', 0.48, None),
    ('T-DHRUV', 'Dhruv Logistics', 'logistics', 'bronze', 0.4, None), ('T-LOTUS', 'Lotus Hospitality', 'hospitality', 'bronze', 0.35, None),
    ('T-GANDIVA', 'Gandiva AI Labs', 'ai', 'silver', 0.86, None), ('T-HELIX', 'Helix Pharma IT', 'pharma', 'silver', 0.5, None),
    ('T-MANDALA', 'Mandala Gaming', 'gaming', 'bronze', 0.58, None), ('T-JALADHI', 'Jaladhi Energy', 'energy', 'silver', 0.5, None),
    ('T-KAVERI', 'Kaveri Education Trust', 'education', 'bronze', 0.3, None), ('T-PRAGATI', 'Pragati State e-Gov', 'government', 'gold', 0.55, None),
    ('T-ORBIT', 'Orbit Satellite Ground Services', 'telco', 'silver', 0.5, None),
]
SLA = {'gold': (99.982, 0.5, 250000, 15), 'silver': (99.95, 1.0, 100000, 30), 'bronze': (99.9, 2.0, 40000, 60)}
for tid, nm, kd, tier, util, ent in TENANTS:
    N('Tenant', id=tid, name=nm, kind=kd, tier=tier, base_util=util, enterprise_id=ent)

# runbook library (shared)
RB_DEFS = [('ups', ['UPS output overload', 'UPS on battery', 'UPS module fault', 'UPS bypass transfer', 'UPS fan failure', 'UPS maintenance bypass']),
           ('battery_string', ['Battery string overheating thermal alarm', 'Battery string low voltage', 'Battery string internal resistance high', 'Battery string replacement', 'Battery string ground fault']),
           ('pdu', ['PDU breaker trip', 'PDU overload warning', 'PDU maintenance isolation']), ('rpp', ['RPP loss of input', 'RPP branch breaker trip']),
           ('generator', ['Generator failed to start', 'Generator low fuel', 'Generator load test', 'Generator overheating', 'Generator paralleling fault']),
           ('ats', ['ATS failed to transfer', 'ATS manual bypass', 'ATS test transfer']), ('chiller', ['Chiller trip', 'Chiller high condenser pressure', 'Chiller vibration high', 'Chiller changeover']),
           ('crah', ['CRAH fan failure', 'CRAH filter differential pressure high', 'CRAH supply temperature high']), ('cooling_tower', ['Cooling tower fan VFD fault', 'Cooling tower basin level low']),
           ('pump', ['Chilled water pump trip', 'Pump changeover']), ('feed', ['Utility voltage sag', 'Utility feed loss', 'Planned feed transfer']),
           ('process', ['Tenant notification procedure', 'Change freeze and approval', 'Switchover pre-check list'])]
TEAMS = ['Electrical Ops', 'Mechanical Ops', 'NOC', 'Facility Mgmt']
KIND_STEPS = [('precheck', ['Confirm asset and peer status in DCIM', 'Check open alerts on peer and upstream components', 'Notify affected tenants per contract clause']),
              ('switching', ['Transfer load to peer path', 'Isolate the affected component', 'Apply corrective action under supervision']),
              ('hold_verify', ['Hold for stabilisation and verify load and temperature', 'Verify redundancy restored on all affected racks']),
              ('rollback', ['Restore original configuration', 'Re-verify tenant loads and close change'])]
RB = defaultdict(list); n = 0
for typ, titles in RB_DEFS:
    for t in titles:
        n += 1; rid = f'RB-{n:03d}'
        N('Runbook', id=rid, title=t, applies_to_asset_type=typ, owner_team=R.choice(TEAMS), time_limit_min=R.choice([15, 20, 30, 45, 60, 90]), keywords=(typ.replace('_', ' ') + ' ' + t.lower()))
        RB[typ].append(rid); sn = 0
        for kind, steps in KIND_STEPS:
            for st in steps[:R.randint(1, len(steps))]:
                sn += 1
                N('RunbookStep', id=f'{rid}-S{sn:02d}', runbook_id=rid, seq=sn, kind=kind, text=st, owner_team=R.choice(TEAMS), time_limit_min=R.choice([5, 10, 15, 20]))
                E('HAS_STEP', 'Runbook', 'RunbookStep', rid, f'{rid}-S{sn:02d}')

ASSETS = {}
RACKS = {}      # id -> dict
SERVERS = []    # dicts
TENANT_RACKS = defaultdict(list)  # (site,tid) -> rack ids
STORM = {}


def round_up(x, m):
    return int(math.ceil(x / m) * m)


def build_site(sp):
    c = sp['code']; P = c + '-'
    halls = [f'H{i}' for i in range(1, sp['halls'] + 1)]; rows = [f'R{i:02d}' for i in range(1, sp['rows'] + 1)]
    dual = sp['dual']; sides = 'AB' if dual else 'A'
    N('Site', id=c, name=sp['name'], city=sp['city'], state=sp['state'], country='IN', kind=sp['kind'], operator=sp['operator'], owner_enterprise_id=sp.get('owner'),
      tier_design=sp['tier'], year_commissioned=sp['year'], utility_grid=sp['grid'], seismic_zone=sp['zone'], dual_feed=dual)
    if sp.get('owner'):
        E('OWNED_BY', 'Site', 'Enterprise', c, sp['owner'])
    DF = {h: sp.get('df', {}).get(h, 0.9) for h in halls}
    Dh = {h: round(sp['rows'] * sp['rpr'] * sp['kw'][i] * DF[h]) for i, h in enumerate(halls)}
    totD = sum(Dh.values())

    def inst(key, force=None):
        if force: return force
        y0 = sp['year']
        life = MODELS[key][3]
        y = min(2025, y0 + R.randint(0, 3))
        return dt.date(y, R.randint(1, 12), R.randint(1, 28))

    def A(lid, key, hall, rated, chain, derate=0.95, red='', group='', n_req=None, unit='kW', install=None, **kw):
        aid = P + lid
        typ = MODELS[key][2]
        rec = dict(id=aid, site_id=c, asset_type=typ, hall_id=(f'{c}-HALL-{hall}' if hall != 'SITE' else None), chain=chain, rated_kw=rated, rated_unit=unit, derate_factor=derate,
                   redundancy_type=red, redundancy_group=(P + group if group else ''), units_required=n_req, install_date=inst(key, install), design_life_years=MODELS[key][3],
                   model_id='MODEL-' + key.upper(), status='in_service')
        rec.update(kw); N('Asset', **rec); ASSETS[aid] = rec
        E('OF_MODEL', 'Asset', 'AssetModel', aid, 'MODEL-' + key.upper())
        return aid

    def F(a, b, chain='electrical', normally_open=False, kind='supply'):
        E('FEEDS', 'Asset', 'Asset', P + a, P + b, chain=chain, normally_open=normally_open, kind=kind)

    gen_each = round_up(totD * 1.45 / 2, 100)
    for s in sides:
        A(f'FEED-{s}', 'feed', 'SITE', round_up(totD * 1.6, 100), 'electrical', 1.0, '2N' if dual else 'N', 'FEEDS', 1)
        gens = [1, 2, 3] if s == 'A' else [4, 5, 6]
        for g in gens:
            A(f'GEN-{g}', 'gen', 'SITE', gen_each, 'electrical', 0.95, 'N+1', f'GEN-{s}', 2, fuel_hours=(30 if (c == 'PUN1' and g == 2) else 48))
        A(f'ATS-{s}', 'ats', 'SITE', round_up(totD * 1.6, 100), 'electrical', 1.0, '2N' if dual else 'N', 'ATS', 1)
        F(f'FEED-{s}', f'ATS-{s}')
        for g in gens: F(f'GEN-{g}', f'ATS-{s}', kind='backup')
        A(f'MSB-{s}', 'msb', 'SITE', round_up(totD * 0.6, 100), 'electrical', 0.95, '2N' if dual else 'N', 'MSB', 1)
        F(f'ATS-{s}', f'MSB-{s}')
    if dual:
        A('TIE-AB', 'tie', 'SITE', round_up(totD * 1.6, 100), 'electrical', 1.0)
        for x, y in (('ATS-A', 'TIE-AB'), ('TIE-AB', 'ATS-B'), ('ATS-B', 'TIE-AB'), ('TIE-AB', 'ATS-A')): F(x, y, normally_open=True, kind='tie')
    bad_strings = set()
    for h in halls:
        d = Dh[h]; ups_kw = round_up(d / 2 / 0.95, 25)
        npdu = math.ceil(sp['rows'] / 2)
        kwh = sp['kw'][halls.index(h)]
        for s in sides:
            A(f'TX-{h}-{s}', 'tx', h, round_up(d * 1.25, 100), 'electrical', 0.95, 'N', f'TX-{h}-{s}', 1); F(f'ATS-{s}', f'TX-{h}-{s}')
            ups_ids = []
            for u in (1, 2, 3):
                uid = f'UPS-{h}-{s}{u}'; A(uid, 'ups', h, ups_kw, 'electrical', 0.95, 'N+1', f'UPSG-{h}-{s}', 2); F(f'TX-{h}-{s}', uid); ups_ids.append(uid)
                for b in (1, 2):
                    bid = f'BATT-{h}-{s}{u}-S{b}'
                    bad = sp['bad_lot'] and h == 'H1' and (s, u, b) in (('A', 1, 2), ('A', 2, 1), ('B', 3, 1)) or (sp['bad_lot'] and h == 'H2' and (s, u, b) in (('B', 1, 2),))
                    lot = 'LOT-7731' if bad else f'LOT-{R.choice([6102, 6288, 6410, 6555])}'
                    A(bid, 'batt', h, ups_kw / 2, 'electrical', 0.9, battery_lot=lot, install=(dt.date(2022, R.randint(1, 9), R.randint(1, 28)) if bad else (dt.date(2020, R.randint(8, 12), R.randint(1, 28)) if (c in ('PUN1', 'NOI1') and (h, s, u, b) in (('H1', 'A', 1, 1), ('H1', 'B', 1, 1), ('H2', 'A', 3, 2))) else AS_OF.replace(year=AS_OF.year - R.randint(0, 3), month=R.randint(1, 10), day=R.randint(1, 28)) - dt.timedelta(days=0))))
                    F(bid, uid, kind='backup')
            pdu_kw = round_up(2 * sp['rpr'] * kwh * DF[h], 20)
            for p in range(1, npdu + 1):
                pid = f'PDU-{h}-{s}{p}'; A(pid, 'pdu', h, pdu_kw, 'electrical', 0.9, 'N', pid, 1)
                for uid in ups_ids: F(uid, pid)
                for rr in (2 * p - 1, 2 * p):
                    if rr > sp['rows']: continue
                    rid = f'RPP-{h}-R{rr:02d}-{s}'; rpp_kw = round_up(sp['rpr'] * kwh * DF[h] / 0.9, 10)
                    if c == 'MUM2' and h == 'H4': rpp_kw = 160   # planted undersized branch capacity
                    A(rid, 'rpp', h, rpp_kw, 'electrical', 0.9, 'N', rid, 1); F(pid, rid)
    # cooling
    nch = math.ceil(totD * 1.15 / 1200) + 1; ch_kw = round_up(totD * 1.15 * sp['cool_f'] / (nch - 1) / 0.95, 50)
    ntw = max(2, nch - 1)
    for t in range(1, ntw + 1):
        A(f'CT-{t}', 'tower', 'SITE', round_up(ch_kw * 1.25, 50), 'cooling', 0.95, 'N+1', 'CT', ntw - 1, unit='kW_th'); [F(f'MSB-{sd}', f'CT-{t}') for sd in sides]
    for k in range(1, nch + 1):
        A(f'CH-{k}', 'chiller', 'SITE', ch_kw, 'cooling', 0.95, 'N+1', 'CH', nch - 1, unit='kW_th'); [F(f'MSB-{sd}', f'CH-{k}') for sd in sides]
        for t in range(1, ntw + 1): F(f'CT-{t}', f'CH-{k}', chain='cooling')
    for lp in 'AB':
        A(f'LOOP-CHW-{lp}', 'loop', 'SITE', round_up(totD * 1.2, 100), 'cooling', 1.0, 'N+1', 'LOOP', 1, unit='kW_th')
        for k in range(1, nch + 1): F(f'CH-{k}', f'LOOP-CHW-{lp}', chain='cooling')
    for h in halls:
        d = Dh[h]
        pumps = []
        for k in (1, 2):
            pid = f'CHWP-{h}-{k}'; A(pid, 'pump', h, 90, 'cooling', 0.95, 'N+1', f'CHWP-{h}', 1, unit='kW_hyd'); F(f'LOOP-CHW-{"AB"[k - 1]}', pid, chain='cooling'); [F(f'MSB-{sd}', pid) for sd in sides]; pumps.append(pid)
        crah_kw = round_up(d * sp['cool_f'] / 5 / 0.95, 10)
        for k in range(1, 7):
            cid = f'CRAH-{h}-{k:02d}'; A(cid, 'crah', h, crah_kw, 'cooling', 0.95, 'N+1', f'CRAHG-{h}', 5, unit='kW_th'); [F(f'MSB-{sd}', cid) for sd in sides]
            for pid in pumps: F(pid, cid, chain='cooling')
    groups = defaultdict(list)
    for aid, a in ASSETS.items():
        if aid.startswith(P) and a['redundancy_group']: groups[a['redundancy_group']].append(aid)
    for g, ids in groups.items():
        for i in range(len(ids)):
            for j in range(i + 1, len(ids)): E('REDUNDANT_WITH', 'Asset', 'Asset', ids[i], ids[j], redundancy_group=g)
    # halls, rows, racks
    hall_racks = {}
    for i, h in enumerate(halls):
        N('Hall', id=f'{c}-HALL-{h}', name=f'{c} Hall {h[1]}', site_id=c, design_it_kw=Dh[h], rack_kw=sp['kw'][i]); E('SITE_HAS_HALL', 'Site', 'Hall', c, f'{c}-HALL-{h}')
        hall_racks[h] = []
        for r in rows:
            rowid = f'{c}-ROW-{h}-{r}'; N('Row', id=rowid, hall_id=f'{c}-HALL-{h}', row_no=int(r[1:])); E('HALL_HAS_ROW', 'Hall', 'Row', f'{c}-HALL-{h}', rowid)
            for k in range(1, sp['rpr'] + 1):
                rk = f'{c}-RACK-{h}-{r}-{k:02d}'; hall_racks[h].append(rk)
                RACKS[rk] = dict(id=rk, site=c, hall=h, row=r, rowid=rowid, pos=k, rated=sp['kw'][i], tenant=None)
        for ri, r in enumerate(rows):
            kk = (ri * 6) // sp['rows']
            for x in (kk, (kk + 1) % 6): E('COOLS_ROW', 'Asset', 'Row', f'{P}CRAH-{h}-{x + 1:02d}', f'{c}-ROW-{h}-{r}')
    # allocate tenants
    flat = [rk for h in halls for rk in hall_racks[h]]
    total = len(flat); cap = int(total * sp['occ'])
    front, back = 0, total
    fixed = sum(t[1] for i, t in enumerate(sp['tenants']) if i == 0 or t[0] in ('T-BANK', 'T-GCC', 'T-ZEN'))
    flex = sum(t[1] for i, t in enumerate(sp['tenants']) if not (i == 0 or t[0] in ('T-BANK', 'T-GCC', 'T-ZEN')))
    f = max(0.3, (cap - fixed) / flex) if flex else 1
    sp['tenants'] = [t if (i == 0 or t[0] in ('T-BANK', 'T-GCC', 'T-ZEN')) else (t[0], max(2, int(t[1] * f))) + tuple(t[2:]) for i, t in enumerate(sp['tenants'])]
    for item in sp['tenants']:
        tid, cnt = item[0], item[1]; dense = len(item) > 2
        cnt = min(cnt, cap - (front + (total - back)))
        if cnt <= 0: continue
        if dense:
            chosen = flat[back - cnt:back]; back -= cnt
        else:
            chosen = flat[front:front + cnt]; front += cnt
        for rk in chosen:
            RACKS[rk]['tenant'] = tid; TENANT_RACKS[(c, tid)].append(rk)
    # contracts
    for tid in {t[0] for t in sp['tenants']}:
        tn = next(t for t in TENANTS if t[0] == tid)
        if sp['kind'] == 'captive':
            up, thr, pen, notice = 99.9, 4.0, 0, 60; price = None
        else:
            up, thr, pen, notice = SLA[tn[3]]; price = int(sp['price'] * R.uniform(0.9, 1.1) * (0.92 if len(TENANT_RACKS[(c, tid)]) > 40 else 1))
        N('Contract', id=f'CTR-{tid}-{c}', tenant_id=tid, site_id=c, uptime_target_pct=up, penalty_threshold_hours=thr, penalty_inr_per_hour=pen, notification_minutes=notice,
          price_inr_per_kw_month=price, start_date=dt.date(2024, 4, 1), end_date=dt.date(2029, 3, 31))
        E('HAS_CONTRACT', 'Tenant', 'Contract', tid, f'CTR-{tid}-{c}'); E('CONTRACT_AT', 'Contract', 'Site', f'CTR-{tid}-{c}', c)
    tu = {t[0]: t[4] for t in TENANTS}
    for rk, r in RACKS.items():
        if r['site'] != c: continue
        t = r['tenant']; load = round(r['rated'] * tu[t] * R.uniform(0.85, 1.1), 2) if t else 0.0
        r['load'] = load
        N('Rack', id=rk, site_id=c, row_id=r['rowid'], hall_id=f"{c}-HALL-{r['hall']}", position=r['pos'], rated_kw=r['rated'], current_load_kw=load, tenant_id=t, status='leased' if t else 'vacant',
          density_zone='high' if r['rated'] >= 12 else 'standard')
        E('ROW_HAS_RACK', 'Row', 'Rack', r['rowid'], rk)
        if t: E('LEASES', 'Tenant', 'Rack', t, rk)
        for s in sides: E('POWERS_RACK', 'Asset', 'Rack', f"{P}RPP-{r['hall']}-{r['row']}-{s}", rk, side=s)
        ent = next(x[5] for x in TENANTS if x[0] == t) if t else None
        if ent:
            for n_ in range(1, 4):
                sid = f"{rk.replace('-RACK-', '-SRV-')}-{n_}"
                N('Server', id=sid, site_id=c, rack_id=rk, enterprise_id=ent, hostname=sid.lower(), role=R.choice(['app', 'app', 'db', 'batch', 'hypervisor']), draw_kw=round(load / 3, 2))
                E('INSTALLED_IN', 'Server', 'Rack', sid, rk); SERVERS.append(dict(id=sid, rack=rk, site=c, ent=ent, hall=r['hall'], row=r['row']))
    # maintenance records
    pool = [a for a, v in ASSETS.items() if a.startswith(P) and v['asset_type'] not in ('feed', 'tie', 'chw_loop')]
    for i in range(1, 21):
        aid = R.choice(pool); typ = R.choice(['preventive', 'preventive', 'inspection', 'corrective', 'test']); reading = None
        if ASSETS[aid]['asset_type'] == 'battery_string' and typ in ('test', 'inspection'): reading = round(R.uniform(3.1, 3.9), 2)
        N('MaintenanceRecord', id=f'MR-{c}-{i:03d}', asset_id=aid, performed_on=AS_OF - dt.timedelta(days=R.randint(5, 700)), kind=typ, team=R.choice(TEAMS), outcome=R.choice(['ok', 'ok', 'ok', 'follow-up needed']), reading_value=reading, reading_name='internal_resistance_mohm' if reading else '')
        E('MAINTAINS', 'MaintenanceRecord', 'Asset', f'MR-{c}-{i:03d}', aid)
    for d_ in ('BATT-H1-A1-S2', 'BATT-H2-B1-S1', 'BATT-H1-A2-S1'):
        if P + d_ in ASSETS and ((c in ('MUM1', 'HYD1') and d_ == 'BATT-H1-A1-S2') or (c == 'CHN1' and d_ == 'BATT-H2-B1-S1') or (c == 'NOI1' and d_ == 'BATT-H1-A2-S1')):
            mid = f'MR-{c}-D{d_[-4:]}'
            N('MaintenanceRecord', id=mid, asset_id=P + d_, performed_on=AS_OF - dt.timedelta(days=R.randint(20, 60)), kind='test', team='Electrical Ops', outcome='follow-up needed', reading_value=round(R.uniform(5.0, 6.4), 2), reading_name='internal_resistance_mohm')
            E('MAINTAINS', 'MaintenanceRecord', 'Asset', mid, P + d_)
    # past incidents
    for i in range(1, 5):
        aid = R.choice(pool); st = D(2026, R.randint(1, 10), R.randint(1, 28), R.randint(0, 23), 10); dur = R.randint(20, 140); typ = ASSETS[aid]['asset_type']
        N('Incident', id=f'INC-D-{c}-{i}', domain='dc', site_id=c, severity=3, opened_at=st, resolved_at=st + dt.timedelta(minutes=dur), duration_min=dur, root_cause=R.choice(['component fault', 'ageing', 'maintenance error', 'utility sag']),
          root_cause_asset_id=aid, status='resolved', used_runbook_id=(RB[typ][0] if RB[typ] else ''))
        E('ROOT_CAUSE', 'Incident', 'Asset', f'INC-D-{c}-{i}', aid)
    # telemetry (4-hourly, 14 days)
    start = D(2026, 11, 13, 9, 0); H = 84
    hall_load = defaultdict(float); row_load = defaultdict(float)
    for rk_, r_ in RACKS.items():
        if r_['site'] == c: hall_load[r_['hall']] += r_.get('load', 0); row_load[(r_['hall'], r_['row'])] += r_.get('load', 0)
    nside = len(sides)
    for aid in pool:
        t = ASSETS[aid]['asset_type']
        if t == 'battery_string':
            for h in range(H):
                v = 25 + 0.6 * math.sin(h * 4 / 24 * 2 * math.pi) + R.gauss(0, 0.25)
                if aid == P + 'BATT-H1-A1-S2' and c in ('MUM1', 'HYD1') and h > 30: v += (h - 30) * 0.17
                if aid == P + 'BATT-H2-B1-S1' and c == 'CHN1' and h > 45: v += (h - 45) * 0.1
                if aid == P + 'BATT-H1-A2-S1' and c == 'NOI1' and h > 40: v += (h - 40) * 0.12
                TABLES['telemetry'].append(dict(asset_id=aid, ts=start + dt.timedelta(hours=4 * h), metric='battery_temp_c', value=round(v, 2)))
        elif t == 'ups':
            hh = ASSETS[aid]['hall_id'].split('-')[-1]
            for h in range(H):
                k = 1 + 0.08 * math.sin((h * 4 - 6) / 24 * 2 * math.pi)
                TABLES['telemetry'].append(dict(asset_id=aid, ts=start + dt.timedelta(hours=4 * h), metric='load_pct', value=round(100 * hall_load[hh] * k / nside / 3 / (ASSETS[aid]['rated_kw'] * 0.95) + R.gauss(0, 0.8), 1)))
        elif t == 'pdu':
            hh = ASSETS[aid]['hall_id'].split('-')[-1]; p_ = int(aid[-1]); rws = [f'R{x:02d}' for x in (2 * p_ - 1, 2 * p_) if x <= sp['rows']]
            base = sum(row_load[(hh, r_)] for r_ in rws) / nside
            for h in range(H): TABLES['telemetry'].append(dict(asset_id=aid, ts=start + dt.timedelta(hours=4 * h), metric='load_kw', value=round(base * (1 + 0.08 * math.sin((h * 4 - 6) / 24 * 2 * math.pi)) + R.gauss(0, 0.5), 1)))
        elif t == 'crah':
            for h in range(H): TABLES['telemetry'].append(dict(asset_id=aid, ts=start + dt.timedelta(hours=4 * h), metric='supply_temp_c', value=round(18 + R.gauss(0, 0.3), 2)))
    for m in range(24):
        d0 = dt.date(2024 + (10 + m) // 12, (10 + m) % 12 + 1, 1)
        it = round(sum(r_.get('load', 0) for r_ in RACKS.values() if r_['site'] == c) / (1 + 0.004 * 23) * (1 + 0.004 * m) + R.gauss(0, 8)); base = {'MUM1': 1.44, 'MUM2': 1.34, 'CHN1': 1.52, 'HYD1': 1.41, 'PUN1': 1.78, 'NOI1': 1.92}[c]
        p = round(base + 0.07 * math.sin(((d0.month - 3) / 12) * 2 * math.pi) + R.gauss(0, 0.01), 3)
        TABLES['pue_monthly'].append(dict(site_id=c, month=d0, it_kw_avg=it, total_kw_avg=round(it * p), pue=p))


for sp in SITES: build_site(sp)


def plant_alerts():
    A_ = []
    # MUM1: dual PDU path trip with open storm
    rows34 = sorted([r for r in RACKS if r.startswith('MUM1-RACK-H1-R03') or r.startswith('MUM1-RACK-H1-R04')])
    storm_racks = [r for r in rows34 if RACKS[r]['tenant'] == 'T-BANK'][3:6] + [r for r in rows34 if RACKS[r]['tenant'] == 'T-BANK'][23:26]
    STORM['MUM1'] = storm_racks
    T0 = D(2026, 11, 27, 7, 41)
    al = [('MUM1-PDU-H1-B2', 'critical', 'Input breaker tripped', 'outage'), ('MUM1-RPP-H1-R03-B', 'major', 'Loss of input', 'outage'), ('MUM1-RPP-H1-R04-B', 'major', 'Loss of input', 'outage')]
    al += [(r, 'major', 'B feed lost on rack PDU', 'redundancy') for r in storm_racks]
    al += [('MUM1-UPS-H1-B2', 'warning', 'Output load imbalance', 'warning'), ('MUM1-CRAH-H1-03', 'warning', 'Filter differential pressure high', 'warning'), ('MUM1-CH-4', 'warning', 'Vibration above threshold', 'warning')]
    # CHN1: pump trip while peer in maintenance -> thermal
    crah_rows = [r for r in RACKS if r.startswith('CHN1-RACK-H1-R0') and RACKS[r]['tenant']]
    crows = {f'CHN1-ROW-H1-R0{i}' for i in (1, 2, 3)}
    hot = [r for r in crah_rows if RACKS[r]['rowid'] in crows][::7][:5]
    STORM['CHN1'] = hot
    al += [('CHN1-CHWP-H1-2', 'critical', 'Pump tripped on overload', 'outage')] + [(f'CHN1-CRAH-H1-0{k}', 'major', 'Supply temperature high', 'thermal') for k in (1, 2, 3)] + [(r, 'major', 'Inlet temperature high', 'thermal') for r in hot] + [('CHN1-UPS-H2-A1', 'warning', 'Output load imbalance', 'warning')]
    # PUN1 generator low fuel
    al += [('PUN1-GEN-2', 'warning', 'Fuel below 36 h autonomy', 'warning')]
    for i, (aid, sev, msg, cls) in enumerate(al, 1):
        tt = 'Rack' if '-RACK-' in aid else 'Asset'
        N('Alert', id=f'AL-{i:03d}', site_id=aid.split('-')[0], target_id=aid, target_type=tt, severity=sev, message=msg, alert_class=cls, raised_at=T0 + dt.timedelta(minutes=i % 9), status='open')
        E('RAISED_ON_' + tt.upper(), 'Alert', tt, f'AL-{i:03d}', aid)
    N('Booking', id='BK-MUM1-1', site_id='MUM1', asset_id='MUM1-PDU-H1-B2', starts_at=D(2026, 12, 1, 8, 0), ends_at=D(2026, 12, 1, 13, 0), purpose='repair after breaker trip')
    N('Booking', id='BK-MUM1-2', site_id='MUM1', asset_id='MUM1-UPS-H3-B3', starts_at=D(2026, 12, 2, 22, 0), ends_at=D(2026, 12, 3, 4, 0), purpose='preventive maintenance')
    N('Booking', id='BK-CHN1-1', site_id='CHN1', asset_id='CHN1-CHWP-H1-1', starts_at=D(2026, 11, 27, 6, 0), ends_at=D(2026, 11, 28, 18, 0), purpose='pump overhaul (peer of tripped pump)')
    N('Booking', id='BK-HYD1-1', site_id='HYD1', asset_id='HYD1-GEN-2', starts_at=D(2026, 12, 9, 10, 0), ends_at=D(2026, 12, 9, 13, 0), purpose='load test')
    for b in ('BK-MUM1-1', 'BK-MUM1-2', 'BK-CHN1-1', 'BK-HYD1-1'):
        E('BOOKED_ON', 'Booking', 'Asset', b, next(x for x in NODES['Booking'] if x['id'] == b)['asset_id'])
    TRUTH['storms'] = dict(MUM1=dict(root='MUM1-PDU-H1-B2', total=12, unrelated=2), CHN1=dict(root='CHN1-CHWP-H1-2'))


plant_alerts()


def corroborate():
    tel = TABLES['telemetry']; last = {}
    for r in tel: last[(r['asset_id'], r['metric'])] = max(last.get((r['asset_id'], r['metric']), r['ts']), r['ts'])
    for r in tel:
        a, m = r['asset_id'], r['metric']; k = (r['ts'] - D(2026, 12, 1)).total_seconds()
        n_from_end = round((last[(a, m)] - r['ts']).total_seconds() / 14400)
        if a in ('CHN1-CRAH-H1-01', 'CHN1-CRAH-H1-02', 'CHN1-CRAH-H1-03') and m == 'supply_temp_c' and n_from_end < 8: r['value'] = round(r['value'] + (8 - n_from_end) * 0.9, 2)
        if a == 'MUM1-UPS-H1-B2' and m == 'load_pct' and n_from_end < 5: r['value'] = round(r['value'] + 14, 1)
        if a == 'MUM1-PDU-H1-A2' and m == 'load_kw' and n_from_end < 3: r['value'] = round(r['value'] * 2.0, 1)    # peer carries both sides after the B trip
        if a == 'MUM1-PDU-H1-B2' and m == 'load_kw' and n_from_end < 3: r['value'] = 0.0
    for rk_ in STORM['CHN1']:
        for h in range(84):
            TABLES['telemetry'].append(dict(asset_id=rk_, ts=D(2026, 11, 13, 9) + dt.timedelta(hours=4 * h), metric='inlet_temp_c', value=round(23 + R.gauss(0, 0.4) + (max(0, h - 76) * 1.3), 2)))
    # open incidents behind the live alerts
    for iid, aid, cause in (('INC-D-OPEN-MUM1', 'MUM1-PDU-H1-B2', 'input breaker tripped'), ('INC-D-OPEN-CHN1', 'CHN1-CHWP-H1-2', 'pump tripped while peer in maintenance')):
        N('Incident', id=iid, domain='dc', site_id=aid.split('-')[0], severity=2, opened_at=D(2026, 11, 27, 7, 41), resolved_at=None, duration_min=None, root_cause=cause, root_cause_asset_id=aid, status='open', used_runbook_id='')
        E('ROOT_CAUSE', 'Incident', 'Asset', iid, aid)


corroborate()
