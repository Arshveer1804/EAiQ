import dc2, yaml
from common import *
from dc2 import R, RACKS, SERVERS, TABLES, TRUTH, STORM, D
from collections import defaultdict

EOL_DIR = '/tmp/ext/eol/products/'
PRODUCTS = ['postgresql', 'oracle-database', 'mysql', 'mongodb', 'redis', 'nginx', 'tomcat', 'django', 'angular', 'react', 'spring-boot', 'nodejs', 'python', 'dotnet',
            'apache-kafka', 'kubernetes', 'rhel', 'ubuntu', 'windows-server', 'vmware-esxi', 'eclipse-temurin', 'red-hat-jboss-eap', 'dotnetfx']
CAT = {}


REL = {}


def cycles(p):
    y = yaml.safe_load(open(EOL_DIR + p + '.md').read().split('---')[1]); out = {}
    for r in y.get('releases', []):
        e = r.get('eol'); e = e.date() if isinstance(e, dt.datetime) else e
        out[str(r['releaseCycle'])] = e if isinstance(e, dt.date) else None
        rd_ = r.get('releaseDate'); rd_ = rd_.date() if isinstance(rd_, dt.datetime) else rd_
        REL[f'TECH-{p}-{r["releaseCycle"]}'] = rd_ if isinstance(rd_, dt.date) else None
    return y.get('title', p), out


for p in PRODUCTS:
    t, c = cycles(p); CAT[p] = c
    for cy, e in c.items():
        N('Technology', id=f'TECH-{p}-{cy}', product=p, product_title=t, cycle=cy, eol_date=e, release_date=REL.get(f'TECH-{p}-{cy}'),
          status=('eol' if e and e < AS_OF else 'ending_12m' if e and e < AS_OF + dt.timedelta(days=365) else 'supported'), source='endoflife.date')


def pick(p, kind):
    c = CAT[p]
    el = [k for k, e in c.items() if e and e < AS_OF]; soon = [k for k, e in c.items() if e and AS_OF <= e < AS_OF + dt.timedelta(days=365)]
    ok = [k for k, e in c.items() if (e is None) or e >= AS_OF + dt.timedelta(days=365)]
    return f'TECH-{p}-{R.choice({"eol": el, "soon": soon, "ok": ok}[kind] or ok or el)}'


REGS = [('REG-RBI-DL', 'RBI payment-data localisation directive (2018)', True), ('REG-RBI-OUT', 'RBI master direction on IT outsourcing (2023)', False),
        ('REG-DPDP', 'Digital Personal Data Protection Act 2023', False), ('REG-CERTIN', 'CERT-In directions on incident reporting and log retention (2022)', False),
        ('REG-CLIENT-IN', 'Client contract: process in India only', True), ('REG-PARENT', 'Parent group data-handling policy', False)]
for rid, nm, loc in REGS: N('Regulation', id=rid, name=nm, requires_india_residency=loc, note='label only; confirm exact wording with compliance')

ENTS = [('ENT-BANK', 'Bharat Mercantile Bank', 'regulated large enterprise', 'India', 'Regulated bank: primary systems in a colo, own DR centre, strict data localisation, heavy legacy'),
        ('ENT-GCC', 'Halden Global Services India', 'global capability centre', 'India (parent in EU)', 'GCC: own on-prem Pune DC because of parent data policy and client contracts; some parent-cloud workloads'),
        ('ENT-ZEN', 'Zenith Commerce', 'digital-native enterprise', 'India', 'Digital commerce: mostly cloud, a few GPU and edge racks in colos, FinOps and pipeline sprawl')]
for i, nm, kd, ctry, story in ENTS: N('Enterprise', id=i, name=nm, kind=kd, hq_country=ctry, story=story)
for t in dc2.TENANTS:
    if t[5]: E('IS_ENTERPRISE', 'Tenant', 'Enterprise', t[0], t[5])

ACCTS = {'ENT-BANK': [('ACCT-BANK-1', 'gcp', 'asia-south1', 'IN'), ('ACCT-BANK-2', 'gcp', 'asia-south2', 'IN'), ('ACCT-BANK-3', 'gcp', 'asia-southeast1', 'SG')],
         'ENT-GCC': [('ACCT-GCC-1', 'azure', 'centralindia', 'IN'), ('ACCT-GCC-2', 'azure', 'westeurope', 'NL')],
         'ENT-ZEN': [('ACCT-ZEN-1', 'aws', 'ap-south-1', 'IN'), ('ACCT-ZEN-2', 'aws', 'ap-southeast-1', 'SG'), ('ACCT-ZEN-3', 'gcp', 'asia-south1', 'IN')]}
for ent, lst in ACCTS.items():
    for a, prov, reg, ctry in lst:
        N('CloudAccount', id=a, enterprise_id=ent, provider=prov, region=reg, country=ctry); E('ACCOUNT_OF', 'CloudAccount', 'Enterprise', a, ent)

CAPS = {'ENT-BANK': [('Retail Banking', ['Customer Onboarding', 'Accounts and Deposits', 'Lending']), ('Payments', ['Domestic Payments', 'Cross-border Payments', 'Card Processing']),
                     ('Risk and Compliance', ['Regulatory Reporting', 'Fraud Detection', 'AML Screening']), ('Treasury and Markets', ['Treasury', 'Trade Finance']),
                     ('Corporate Functions', ['Finance and GL', 'HR and Payroll', 'Platform and Integration'])],
        'ENT-GCC': [('Finance Shared Services', ['General Ledger', 'Accounts Payable', 'Accounts Receivable', 'Treasury Operations']), ('HR Shared Services', ['Payroll', 'Talent Operations']),
                    ('Engineering Services', ['Product Engineering', 'QA and Test Factory', 'DevOps Platform']), ('Analytics and AI CoE', ['Data Platform', 'ML Workbench']),
                    ('Security and Compliance', ['Identity and Access', 'Security Operations', 'Compliance Reporting'])],
        'ENT-ZEN': [('Catalogue', ['Product Catalogue', 'Pricing']), ('Order Management', ['Cart and Checkout', 'Fulfilment']), ('Payments', ['Payment Orchestration']),
                    ('Logistics', ['Last Mile', 'Warehouse']), ('Customer Experience', ['Search', 'Recommendations', 'Support']), ('Data and ML', ['Data Lake', 'ML Platform'])]}
CAPFLAT = {}
for ent, lst in CAPS.items():
    CAPFLAT[ent] = []
    for ci, (l1, l2s) in enumerate(lst, 1):
        N('Capability', id=f'CAP-{ent[4:]}-{ci}', enterprise_id=ent, name=l1, level=1, parent_id=None)
        for j, nm in enumerate(l2s, 1):
            cid = f'CAP-{ent[4:]}-{ci}{j}'; N('Capability', id=cid, enterprise_id=ent, name=nm, level=2, parent_id=f'CAP-{ent[4:]}-{ci}')
            E('SUBCAPABILITY_OF', 'Capability', 'Capability', cid, f'CAP-{ent[4:]}-{ci}'); CAPFLAT[ent].append(cid)

# key apps: (name, cap index, host, crit, flags, primary site, dr site, cloud account)
KEY = {
 'ENT-BANK': [('FinCore', 1, 'on_prem', 'tier1', 'CP', 'MUM1', 'NOI1', None), ('PayRail', 3, 'on_prem', 'tier1', 'P', 'MUM1', 'MUM2', None), ('CardAuth', 5, 'on_prem', 'tier1', 'P', 'MUM1', 'MUM2', None),
              ('UPIGateway', 3, 'cloud', 'tier1', 'P', None, None, 'ACCT-BANK-3'), ('LedgerCore', 1, 'on_prem', 'tier1', 'C', 'MUM1', 'NOI1', None), ('Onboard360', 0, 'cloud', 'tier2', 'C', None, None, 'ACCT-BANK-1'),
              ('KYCHub', 0, 'cloud', 'tier1', 'C', None, None, 'ACCT-BANK-2'), ('LoanOrigin', 2, 'on_prem', 'tier2', 'C', 'MUM1', 'NOI1', None), ('CreditScoreX', 2, 'cloud', 'tier2', 'C', None, None, 'ACCT-BANK-1'),
              ('SwiftBridge', 4, 'on_prem', 'tier1', 'P', 'CHN1', None, None), ('FXDesk', 4, 'on_prem', 'tier2', '', 'CHN1', 'NOI1', None), ('RegReporter', 6, 'on_prem', 'tier2', '', 'NOI1', None, None),
              ('FraudSentinel', 7, 'cloud', 'tier1', 'CP', None, None, 'ACCT-BANK-1'), ('AMLWatch', 8, 'on_prem', 'tier1', 'C', 'MUM1', 'NOI1', None), ('TreasuryOne', 9, 'on_prem', 'tier2', '', 'MUM1', 'NOI1', None),
              ('LegacyGL', 11, 'on_prem', 'tier1', 'LR', 'MUM1', None, None), ('ChequeClear', 1, 'on_prem', 'tier2', 'LR', 'CHN1', None, None), ('CollectionsPlus', 2, 'on_prem', 'tier2', 'LR', 'MUM1', None, None),
              ('LegalCase', 13, 'on_prem', 'tier3', 'LR', 'NOI1', None, None), ('BranchTeller', 0, 'on_prem', 'tier1', 'L', 'MUM1', 'NOI1', None), ('ATMSwitch', 5, 'on_prem', 'tier1', 'LP', 'MUM1', 'NOI1', None),
              ('PayrollPro', 12, 'saas', 'tier2', '', None, None, None), ('IdentityGate', 13, 'on_prem', 'tier1', '', 'MUM1', 'NOI1', None), ('APIGateway', 13, 'on_prem', 'tier1', '', 'MUM1', 'MUM2', None)],
 'ENT-GCC': [('HaldenLedger', 0, 'on_prem', 'tier1', 'X', 'PUN1', 'HYD1', None), ('APHub', 1, 'on_prem', 'tier1', 'X', 'PUN1', 'HYD1', None), ('ARCollect', 2, 'on_prem', 'tier2', 'X', 'PUN1', 'HYD1', None),
             ('TreasuryOps', 3, 'on_prem', 'tier1', 'X', 'PUN1', None, None), ('PayrollIndia', 4, 'on_prem', 'tier1', 'E', 'PUN1', 'HYD1', None), ('TalentBridge', 5, 'cloud', 'tier3', 'E', None, None, 'ACCT-GCC-1'),
             ('ParentSyncHub', 0, 'on_prem', 'tier1', 'X', 'PUN1', 'HYD1', None), ('ParentHRPortal', 5, 'cloud', 'tier2', 'E', None, None, 'ACCT-GCC-2'), ('GlobalPayrollEngine', 4, 'cloud', 'tier1', 'E', None, None, 'ACCT-GCC-2'),
             ('ClientDataMart', 9, 'cloud', 'tier2', 'X', None, None, 'ACCT-GCC-2'), ('CodeForge', 8, 'on_prem', 'tier2', '', 'PUN1', 'HYD1', None), ('TestFactory', 7, 'on_prem', 'tier3', '', 'PUN1', None, None),
             ('IAMCore', 11, 'on_prem', 'tier1', 'E', 'PUN1', 'HYD1', None), ('SOCvision', 12, 'on_prem', 'tier1', '', 'PUN1', 'HYD1', None), ('ComplianceTrack', 13, 'on_prem', 'tier2', '', 'PUN1', None, None),
             ('DataPlatform', 9, 'on_prem', 'tier2', 'X', 'PUN1', 'HYD1', None), ('MLWorkbench', 10, 'on_prem', 'tier3', '', 'HYD1', None, None), ('LegacyAPLedger', 1, 'on_prem', 'tier2', 'LR', 'PUN1', None, None),
             ('OldTimesheet', 5, 'on_prem', 'tier3', 'LR', 'PUN1', None, None), ('LegacyBilling', 2, 'on_prem', 'tier2', 'LX', 'PUN1', None, None)],
 'ENT-ZEN': [('CheckoutSvc', 2, 'cloud', 'tier1', '', None, None, 'ACCT-ZEN-1'), ('PayOrchestrator', 4, 'cloud', 'tier1', 'P', None, None, 'ACCT-ZEN-1'), ('PaymentTokenVault', 4, 'cloud', 'tier1', 'P', None, None, 'ACCT-ZEN-2'),
             ('SearchRelevance', 7, 'cloud', 'tier2', '', None, None, 'ACCT-ZEN-3'), ('RecoEngine', 8, 'on_prem', 'tier2', '', 'MUM2', None, None), ('ImageGPU', 11, 'on_prem', 'tier3', '', 'HYD1', None, None),
             ('WarehouseOS', 6, 'on_prem', 'tier1', '', 'HYD1', 'MUM2', None), ('LastMileRouter', 5, 'cloud', 'tier2', 'C', None, None, 'ACCT-ZEN-1'), ('CatalogMonolith', 0, 'on_prem', 'tier2', 'L', 'MUM2', None, None),
             ('DataLake', 10, 'cloud', 'tier2', 'C', None, None, 'ACCT-ZEN-3'), ('MLPlatform', 11, 'cloud', 'tier3', '', None, None, 'ACCT-ZEN-3'), ('LegacyPricing', 1, 'on_prem', 'tier3', 'LR', 'MUM2', None, None)],
}
TAILN = {'ENT-BANK': 44, 'ENT-GCC': 28, 'ENT-ZEN': 40}
MIX = {'ENT-BANK': (0.55, 0.35), 'ENT-GCC': (0.70, 0.15), 'ENT-ZEN': (0.08, 0.80)}   # on_prem, cloud (rest saas)
SITE_W = {'ENT-BANK': [('MUM1', .6), ('NOI1', .2), ('CHN1', .12), ('MUM2', .08)], 'ENT-GCC': [('PUN1', 1.0)], 'ENT-ZEN': [('MUM2', .5), ('HYD1', .5)]}
NOUN = ['Atlas', 'Beacon', 'Cedar', 'Delta', 'Ember', 'Flux', 'Garnet', 'Harbor', 'Ion', 'Juniper', 'Keystone', 'Lumen', 'Mosaic', 'Nova', 'Orchid', 'Pylon', 'Quartz', 'Relay', 'Summit', 'Tessera', 'Umbra', 'Vertex', 'Willow', 'Zephyr']
SUF = ['Hub', 'Core', 'Desk', 'IQ', 'Link', 'Studio', 'Engine', 'Portal', 'Sync', 'Gate']
STACKS = [[('web', ['nginx', 'angular']), ('svc', ['spring-boot', 'eclipse-temurin']), ('db', ['postgresql'])], [('web', ['nginx', 'react']), ('api', ['nodejs']), ('db', ['mongodb'])],
          [('app', ['tomcat', 'eclipse-temurin']), ('db', ['oracle-database'])], [('svc', ['django', 'python']), ('db', ['postgresql']), ('cache', ['redis'])],
          [('app', ['dotnet']), ('db', ['mysql'])], [('stream', ['apache-kafka']), ('svc', ['spring-boot', 'eclipse-temurin'])], [('app', ['red-hat-jboss-eap']), ('db', ['oracle-database'])], [('app', ['dotnetfx']), ('db', ['mysql'])]]
LIBS = [('LIB-logcore', 'logcore', '2.14.1', True, 'CVE-2026-1182 (critical)'), ('LIB-authsdk', 'authsdk', '5.3.0', False, ''), ('LIB-pdfgen', 'pdfgen', '1.9.2', True, 'CVE-2025-8841 (high)'), ('LIB-httpkit', 'httpkit', '3.1.0', False, '')]
for lid, nm, ver, vul, cve in LIBS: N('Library', id=lid, name=nm, version=ver, vulnerable=vul, advisory=cve)
OWN = ['Asha Menon', 'Rohit Kulkarni', 'Priya Nair', 'Vikram Shah', 'Neha Iyer', 'Sandeep Rao', 'Farah Khan', 'Karan Malhotra']
SRV = defaultdict(list)
for s in SERVERS: SRV[(s['ent'], s['site'])].append(s['id'])
STORMSRV = [s['id'] for s in SERVERS if s['rack'] in dc2.STORM['MUM1']]
RUNS, DEPS = [], []
APPS = {}; APPROW = {}; COMPS = {}; COMP_BY_APP = defaultdict(list); REPO_OF = {}; CALLS_POOL = []
PLANT_STORM = {'PayRail', 'LedgerCore', 'AMLWatch'}
regs_for = {'P': ['REG-RBI-DL'], 'C': ['REG-DPDP'], 'E': ['REG-DPDP'], 'X': ['REG-CLIENT-IN']}

for ent, name, *_ in ENTS:
    e3 = ent[4:]; keys = list(KEY[ent]); capsf = CAPFLAT[ent]; po, pc = MIX[ent]
    tail = []
    for i in range(TAILN[ent]):
        r = R.random(); host = 'on_prem' if r < po else 'cloud' if r < po + pc else 'saas'
        site = R.choices([s for s, w in SITE_W[ent]], [w for s, w in SITE_W[ent]])[0] if host == 'on_prem' else None
        dr = None
        crit = R.choices(['tier1', 'tier2', 'tier3'], [0.1, 0.4, 0.5])[0]
        if host == 'on_prem' and crit != 'tier3' and R.random() < 0.7: dr = {'ENT-BANK': 'NOI1', 'ENT-GCC': 'HYD1', 'ENT-ZEN': 'MUM2'}[ent]
        if dr == site: dr = None
        acct = R.choice([a[0] for a in (ACCTS[ent][:2] if ent == 'ENT-BANK' else ACCTS[ent]) if a[3] == 'IN']) if host == 'cloud' else None
        fl = R.choice(['', '', 'C', 'P' if ent != 'ENT-GCC' else 'X', 'E'])
        nm = f'{R.choice(NOUN)}{R.choice(SUF)}'
        tail.append((nm, R.randrange(len(capsf)), host, crit, fl + ('L' if (host == 'on_prem' and ent == 'ENT-BANK' and R.random() < 0.15) else ''), site, dr, acct))
    seen = set(); allapps = []
    for t in keys + tail:
        nm = t[0]
        k_ = 2; base_ = nm
        while nm in seen: nm = f'{base_}{k_}'; k_ += 1
        seen.add(nm); allapps.append((nm,) + t[1:])
    for i, (nm, ci, host, crit, fl, site, dr, acct) in enumerate(allapps, 1):
        aid = f'APP-{e3}-{i:03d}'; legacy = 'L' in fl; cost = int(R.lognormvariate(14.0 if ent != 'ENT-ZEN' else 14.4, 0.7)) * (3 if legacy else 1)
        cls = ','.join([k for k, v in {'payment': 'P' in fl, 'customer': 'C' in fl, 'employee': 'E' in fl, 'client_confidential': 'X' in fl}.items() if v]) or 'none'
        hm = 'saas' if host == 'saas' else 'cloud' if host == 'cloud' else ('owned_dc' if next(s for s in dc2.SITES if s['code'] == site)['kind'] == 'captive' else 'colo')
        owner = R.choice(OWN)
        N('Application', id=aid, enterprise_id=ent, name=nm, owner=owner, criticality=crit, hosting=host, hosting_model=hm, data_class=cls, annual_run_cost_inr=cost, users=int(R.lognormvariate(6.5, 1.0)),
          lifecycle='retire_decided' if 'R' in fl else 'live', rto_hours={'tier1': 1, 'tier2': 4, 'tier3': 24}[crit], primary_site_id=site, dr_site_id=dr)
        E('BELONGS_TO', 'Application', 'Enterprise', aid, ent); E('SUPPORTS_CAPABILITY', 'Application', 'Capability', aid, capsf[ci % len(capsf)])
        if site: E('PRIMARY_AT', 'Application', 'Site', aid, site)
        if dr: E('DR_AT', 'Application', 'Site', aid, dr)
        if ent == 'ENT-BANK': E('SUBJECT_TO', 'Application', 'Regulation', aid, 'REG-RBI-OUT')
        E('SUBJECT_TO', 'Application', 'Regulation', aid, 'REG-CERTIN')
        for ch in fl:
            for rg in regs_for.get(ch, []):
                if ent == 'ENT-GCC' and rg == 'REG-DPDP' and ch == 'E': E('SUBJECT_TO', 'Application', 'Regulation', aid, 'REG-PARENT')
                if ent == 'ENT-BANK' and rg == 'REG-DPDP' and False: pass
                if rg == 'REG-RBI-DL' and ent == 'ENT-GCC': continue
                E('SUBJECT_TO', 'Application', 'Regulation', aid, rg)
        if ent == 'ENT-BANK' and 'C' in fl: E('SUBJECT_TO', 'Application', 'Regulation', aid, 'REG-RBI-DL')   # customer data kept in India as well
        if acct: E('HOSTED_IN', 'Application', 'CloudAccount', aid, acct)
        APPS[aid] = dict(id=aid, ent=ent, name=nm, host=host, crit=crit, legacy=legacy, site=site, acct=acct, fl=fl, owner=owner, dr=dr)
        stack = [] if host == 'saas' else STACKS[2] if nm in ('LegacyGL', 'ChequeClear') else STACKS[6] if nm in ('BranchTeller', 'CollectionsPlus') else STACKS[7] if nm in ('LegalCase', 'LegacyBilling', 'OldTimesheet') else STACKS[i % 6]
        eolp = {'ENT-BANK': 0.15, 'ENT-GCC': 0.1, 'ENT-ZEN': 0.04}[ent]
        for sfx, prods in stack:
            cid = f'COMP-{e3}-{len(COMPS) + 1:04d}'; COMPS[cid] = aid
            N('Component', id=cid, enterprise_id=ent, app_id=aid, name=f'{nm.lower()}-{sfx}', kind=sfx); E('PART_OF', 'Component', 'Application', cid, aid); COMP_BY_APP[aid].append(cid)
            for p in prods:
                kind = 'eol' if (legacy and R.random() < 0.85) else R.choices(['eol', 'soon', 'ok'], [eolp, 0.2, 1 - eolp - 0.2])[0]
                tid = pick(p, kind); rel = REL.get(tid) or dt.date(2018, 1, 1); lo = max(rel, dt.date(2018, 1, 1)); hi = AS_OF - dt.timedelta(days=30)
                pin = lo if lo >= hi else lo + dt.timedelta(days=R.randint(0, (hi - lo).days))
                E('BUILT_WITH', 'Component', 'Technology', cid, tid, pinned_since=pin)
            if sfx not in ('db', 'cache', 'stream') or R.random() < 0.3:
                rid = f'REPO-{cid[5:]}'; REPO_OF[cid] = rid
                N('Repo', id=rid, enterprise_id=ent, component_id=cid, name=f'{nm.lower()}-{sfx}', default_branch='main', last_commit=None, commits_90d=0 if legacy and R.random() < 0.6 else R.randint(3, 160), test_coverage_pct=round(R.uniform(15, 40) if legacy else R.uniform(45, 92), 1)); NODES['Repo'][-1]['last_commit'] = AS_OF - dt.timedelta(days=R.randint(1, 85) if NODES['Repo'][-1]['commits_90d'] > 0 else R.randint(95, 900)); E('HAS_REPO', 'Component', 'Repo', cid, rid)
        # on-prem placement on real servers at the primary site
        if host == 'on_prem':
            pool = (STORMSRV if nm in PLANT_STORM else SRV[(ent, site)])
            for cid in COMP_BY_APP[aid]:
                for s in R.sample(pool, min(len(pool), 2 if crit == 'tier1' else 1)): E('RUNS_ON', 'Component', 'Server', cid, s)


# ---- DR placement and idle-server fill
def used_set(): return {r['dst_id'] for r in EDGES.get('RUNS_ON', [])} | {r['dst_id'] for r in EDGES.get('DR_RUNS_ON', [])}
for aid, a in APPS.items():
    if a['host'] == 'on_prem' and a['dr']:
        pool = SRV[(a['ent'], a['dr'])]; u = used_set(); free = [x for x in pool if x not in u] or pool
        for cid in COMP_BY_APP[aid]:
            for sv in R.sample(free, min(len(free), 1 if a['crit'] != 'tier1' else 2)): E('DR_RUNS_ON', 'Component', 'Server', cid, sv)
IDLE_TARGET = 0.15
for (ent_, site_), pool in SRV.items():
    apps_ = [x for x in APPS.values() if x['ent'] == ent_ and x['site'] == site_ and x['host'] == 'on_prem']
    if not apps_: continue
    u = used_set(); free = [x for x in pool if x not in u]; w = [{'tier1': 3, 'tier2': 2, 'tier3': 1}[x['crit']] for x in apps_]
    while len(free) / len(pool) > IDLE_TARGET:
        a = R.choices(apps_, w)[0]; cid = R.choice(COMP_BY_APP[a['id']]); sv = free.pop(R.randrange(len(free))); E('RUNS_ON', 'Component', 'Server', cid, sv)

# libraries, calls
code_comps = list(REPO_OF)
for c in code_comps:
    for lid, p in (('LIB-logcore', .55), ('LIB-authsdk', .35), ('LIB-pdfgen', .15), ('LIB-httpkit', .5)):
        if R.random() < p: E('USES_LIBRARY', 'Component', 'Library', c, lid)
byent = defaultdict(list)
for c in code_comps: byent[APPS[COMPS[c]]['ent']].append(c)
for ent, cl in byent.items():
    svc = [c for c in cl if any(c.endswith(x) for x in ())] or cl
    kind = {n['id']: n['kind'] for n in NODES['Component']}
    svc = [c for c in cl if kind[c] in ('svc', 'api', 'app')]
    for c in cl:
        for t in R.sample(svc, min(len(svc), R.randint(0, 3))):
            if COMPS[t] != COMPS[c]:
                ev = R.choice(['static_code', 'static_code', 'runtime_trace', 'config_file'])
                E('CALLS', 'Component', 'Component', c, t, protocol=R.choice(['REST', 'gRPC', 'MQ']), evidence=ev, confidence={'static_code': .9, 'runtime_trace': .75, 'config_file': .55}[ev])
    hubs = [a for a in APPS.values() if a['ent'] == ent and a['name'] in ('IdentityGate', 'APIGateway', 'IAMCore', 'ParentSyncHub', 'CheckoutSvc')]
    for h in hubs:
        hc = [x for x in COMP_BY_APP[h['id']] if kind[x] in ('svc', 'api', 'app', 'web')]
        for c in R.sample(cl, min(len(cl), 30)):
            if hc and COMPS[c] != h['id']:
                ev = R.choice(['static_code', 'static_code', 'runtime_trace', 'config_file']); E('CALLS', 'Component', 'Component', c, hc[0], protocol='REST', evidence=ev, confidence={'static_code': .9, 'runtime_trace': .75, 'config_file': .55}[ev])

# pipelines, runs, deployments
repo_by_id = {r['id']: r for r in NODES['Repo']}
for cid, rid in REPO_OF.items():
    app = APPS[COMPS[cid]]; repo = repo_by_id[rid]; pid = 'PL-' + rid[5:]
    N('Pipeline', id=pid, enterprise_id=app['ent'], repo_id=rid, name=f"{repo['name']}-ci", stages='build;test;sast;sca;deploy_dev;deploy_uat;deploy_prod'); E('BUILDS', 'Pipeline', 'Repo', pid, rid)
    nrun = 0 if repo['commits_90d'] == 0 else min(40, repo['commits_90d'] // 3 + 2)
    flaky = app['legacy'] or R.random() < (0.22 if app['ent'] == 'ENT-ZEN' else 0.1)
    for k in range(nrun):
        t = D(2026, 8, 29) + dt.timedelta(minutes=R.randint(0, 90 * 1440)); fs = None
        if R.random() < (0.30 if flaky else 0.09): fs = R.choice(['test', 'test', 'sast', 'sca', 'build', 'deploy_uat'] if not flaky else ['test', 'test', 'test', 'deploy_uat'])
        rn = f'RUN-{len(RUNS) + 1:06d}'; dur = max(3, int(R.gauss(14 if not flaky else 31, 3)))
        RUNS.append(dict(id=rn, enterprise_id=app['ent'], pipeline_id=pid, started_at=t, duration_min=dur, result='failed' if fs else 'passed', failed_stage=fs or '', commit_sha=f'{R.getrandbits(40):010x}'))
        if not fs and R.random() < 0.45:
            bad = R.random() < (0.16 if flaky else 0.05)
            DEPS.append(dict(id=f'DEP-{len(DEPS) + 1:06d}', enterprise_id=app['ent'], run_id=rn, component_id=cid, app_id=app['id'], env='prod', deployed_at=t + dt.timedelta(minutes=dur + 20), caused_incident=bad, rolled_back=bad and R.random() < .5))
TABLES['pipeline_runs'] = RUNS; TABLES['deployments'] = DEPS
for i, d in enumerate([d for d in DEPS if d['caused_incident']], 1):
    iid = f'INC-E-{i:04d}'
    N('Incident', id=iid, domain='enterprise', enterprise_id=d['enterprise_id'], severity=R.choice([2, 3, 3, 4]), opened_at=d['deployed_at'] + dt.timedelta(minutes=R.randint(5, 240)), duration_min=R.randint(20, 400),
      root_cause='release regression', app_id=d['app_id'], caused_by_deployment=d['id'], status='resolved')
    E('AFFECTS_APP', 'Incident', 'Application', iid, d['app_id']); E('CAUSED_BY_DEPLOYMENT', 'Incident', 'Component', iid, d['component_id'], deployment_id=d['id'])
nd = len([d for d in DEPS if d['caused_incident']])
for i in range(1, 41):
    a = R.choice(list(APPS)); iid = f'INC-E-{nd + i:04d}'
    N('Incident', id=iid, domain='enterprise', enterprise_id=APPS[a]['ent'], severity=R.choice([2, 3, 3, 4]), opened_at=D(2026, 8, 29) + dt.timedelta(minutes=R.randint(0, 90 * 1440)), duration_min=R.randint(15, 300),
      root_cause=R.choice(['infra capacity', 'vendor outage', 'data quality', 'certificate expiry']), app_id=a, status='resolved'); E('AFFECTS_APP', 'Incident', 'Application', iid, a)

# cloud resources and FOCUS-style billing
KIND = {'aws': [('Compute', 'Amazon Elastic Compute Cloud', 'vm', 420), ('Databases', 'Amazon Relational Database Service', 'db', 900), ('Storage', 'Amazon Simple Storage Service', 'obj', 60),
                ('Networking', 'Elastic Load Balancing', 'lb', 150), ('Compute', 'AWS Lambda', 'fn', 30), ('Integration', 'Amazon Simple Queue Service', 'queue', 12)],
        'gcp': [('Compute', 'Compute Engine', 'vm', 420), ('Databases', 'Cloud SQL', 'db', 900), ('Storage', 'Cloud Storage', 'obj', 60), ('Networking', 'Cloud Load Balancing', 'lb', 150),
                ('Compute', 'Cloud Functions', 'fn', 30), ('Integration', 'Pub/Sub', 'queue', 12)],
        'azure': [('Compute', 'Virtual Machines', 'vm', 420), ('Databases', 'Azure SQL Database', 'db', 900), ('Storage', 'Storage Accounts', 'obj', 60), ('Networking', 'Load Balancer', 'lb', 150),
                  ('Compute', 'Azure Functions', 'fn', 30), ('Integration', 'Service Bus', 'queue', 12)]}
ACCT_BY = {a[0]: a for l in ACCTS.values() for a in l}
TAGQ = {'ENT-BANK': (0.93, 0.9), 'ENT-GCC': (0.88, 0.8), 'ENT-ZEN': (0.62, 0.5)}
ri = 0; RES = []
for a in [x for x in APPS.values() if x['host'] == 'cloud']:
    ent = a['ent']; nres = R.randint(2, 6) if ent != 'ENT-ZEN' else R.randint(4, 10)
    for k in range(nres):
        cat, svc, abbr, base = R.choice(KIND[ACCT_BY[a['acct']][1]]); ri += 1; rid = f'RES-{ri:04d}'; tagged = R.random() < TAGQ[ent][0]; env = R.choice(['prod', 'prod', 'uat', 'dev'])
        idle = env != 'prod' and R.random() < (0.55 if ent == 'ENT-ZEN' else 0.3) and abbr in ('vm', 'db')
        N('CloudResource', id=rid, enterprise_id=ent, app_id=a['id'], account_id=a['acct'], provider=ACCT_BY[a['acct']][1], region=ACCT_BY[a['acct']][2], service_category=cat, service_name=svc, kind=abbr, environment=env, tag_application=a['name'] if tagged else None,
          tag_owner=a['owner'] if (tagged and R.random() < TAGQ[ent][1]) else None, avg_cpu_pct=round(R.uniform(1, 6), 1) if idle else round(R.uniform(22, 71), 1), monthly_base_inr=int(base * R.uniform(40, 180)))
        E('DEPLOYED_AS', 'Application', 'CloudResource', a['id'], rid)
bill = []
for m in range(6):
    month = dt.date(2026, 6 + m, 1)
    for r in NODES['CloudResource']:
        if month > AS_OF: break
        bill.append(dict(BillingPeriodStart=month, ProviderName={'aws': 'AWS', 'gcp': 'Google Cloud', 'azure': 'Microsoft'}[r['provider']], RegionId=r['region'], SubAccountId=r['account_id'], ResourceId=r['id'], ServiceCategory=r['service_category'], ServiceName=r['service_name'], BilledCost=round(r['monthly_base_inr'] * R.uniform(.92, 1.08), 2),
                         BillingCurrency='INR', ChargeCategory='Usage', Tags=json.dumps({k: v for k, v in dict(application=r['tag_application'], owner=r['tag_owner'], environment=r['environment']).items() if v})))
TABLES['billing_focus'] = bill

# standards and decisions
STD = {'ENT-BANK': [('db', 'PostgreSQL or Oracle only for core data', 'oracle-database'), ('os', 'Vendor-supported OS only', 'rhel'), ('java', 'Java LTS only', 'eclipse-temurin')],
       'ENT-GCC': [('db', 'PostgreSQL as default RDBMS', 'postgresql'), ('java', 'Java LTS only', 'eclipse-temurin'), ('node', 'Node.js active LTS', 'nodejs')],
       'ENT-ZEN': [('db', 'PostgreSQL as default RDBMS', 'postgresql'), ('node', 'Node.js active LTS', 'nodejs'), ('k8s', 'Supported Kubernetes only', 'kubernetes')]}
for ent, lst in STD.items():
    for sid, nm, prod in lst:
        N('Standard', id=f'STD-{ent[4:]}-{sid}', enterprise_id=ent, name=nm, framework='Internal / TOGAF Technology Reference Model', mandates_product=prod)
        E('GOVERNS_PRODUCT', 'Standard', 'Technology', f'STD-{ent[4:]}-{sid}', f'TECH-{prod}-' + next(iter(CAT[prod])))
dn = 0
for a in [x for x in APPS.values() if 'R' in x['fl']]:
    dn += 1; N('Decision', id=f'DEC-{dn:03d}', enterprise_id=a['ent'], app_id=a['id'], forum='ARB', decided_on=dt.date(2025, R.randint(1, 6), R.randint(1, 28)), decision='retire', rationale='functionality moved to modern platform',
              approver='ARB chair', evidence_ref=f'EVD-{dn:03d}', status='not_executed'); E('DECIDES_ON', 'Decision', 'Application', f'DEC-{dn:03d}', a['id'])
for ent in ('ENT-BANK', 'ENT-GCC', 'ENT-ZEN'):
    for a in R.sample([x for x in APPS.values() if x['ent'] == ent and 'R' not in x['fl']], 8):
        dn += 1; N('Decision', id=f'DEC-{dn:03d}', enterprise_id=ent, app_id=a['id'], forum='ARB', decided_on=dt.date(2025, R.randint(1, 12), R.randint(1, 28)), decision=R.choice(['rehost', 'replatform', 'retain', 'refactor', 'replace']),
                  rationale='portfolio review', approver='ARB chair', evidence_ref=f'EVD-{dn:03d}', status=R.choice(['executed', 'in_progress', 'executed'])); E('DECIDES_ON', 'Decision', 'Application', f'DEC-{dn:03d}', a['id'])

# ---- cost post-pass: run cost = people/licence + infrastructure the app actually uses
ann = defaultdict(float)
for b in bill: ann[b['ResourceId']] += b['BilledCost']
res_app = {r['id']: r['app_id'] for r in NODES['CloudResource']}; cloud_cost = defaultdict(float)
for rid, v in ann.items(): cloud_cost[res_app[rid]] += v * 2
rk_rated = defaultdict(float)
for rr in RACKS.values():
    if rr['tenant']: rk_rated[(rr['site'], rr['tenant'])] += rr['rated']
price = {}
for sp_ in dc2.SITES:
    cs = [c for c in NODES['Contract'] if c['site_id'] == sp_['code'] and c.get('price_inr_per_kw_month')]
    price[sp_['code']] = (sum(c['price_inr_per_kw_month'] for c in cs) / len(cs)) if cs else (sp_['opex'] + sp_['dep']) / 12 / sum(v for (s_, t_), v in rk_rated.items() if s_ == sp_['code'])
srv_draw = {x['id']: x['draw_kw'] for x in NODES['Server']}; per_srv = defaultdict(set)
for r in EDGES['RUNS_ON'] + EDGES.get('DR_RUNS_ON', []): per_srv[r['dst_id']].add(COMPS[r['src_id']])
srv_site = {x['id']: x['site_id'] for x in NODES['Server']}; infra = defaultdict(float)
for sv, apps_ in per_srv.items():
    for a_ in apps_: infra[a_] += srv_draw[sv] / len(apps_) * price[srv_site[sv]] * 12
for ap_ in NODES['Application']:
    ap_['infra_cost_inr'] = int(infra.get(ap_['id'], 0) + cloud_cost.get(ap_['id'], 0) * 1.25)
    ap_['annual_run_cost_inr'] = int(ap_['annual_run_cost_inr'] + ap_['infra_cost_inr'])
