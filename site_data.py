import json,ast,collections,pandas as pd
L=json.load(open('data/logos.json'));s=open('data/story.js').read()
T=json.loads(s[s.index('['):s.index(';\n')]);S=json.loads(s[s.rindex('const SEASONS=')+14:].rstrip(';'))
logo=lambda lg,n:f'{lg}-{L[lg+"|"+n][2]}.webp'.lower()
alias={'Los Angeles Clippers':'LA Clippers','Montréal Canadiens':'Montreal Canadiens'}
out=[]
for t in T:
    n=alias.get(t['n'],t['n']);w=sum(x[1] for x in t['s']);l=sum(x[2] for x in t['s'])
    out.append(dict(lg=t['lg'],n=n,img=logo(t['lg'],n),from_=t['s'][0][0],n_s=len(t['s']),won=int(w>l),four=[x[0] for x in t['s'] if x[3]]))
al={'Los Angeles Galaxy':'LA Galaxy','Kansas City Wizards':'Sporting Kansas City','Chicago Fire':'Chicago Fire FC','MetroStars':'Red Bull New York','New York Red Bulls':'Red Bull New York','Houston Dynamo':'Houston Dynamo FC','Columbus Crew SC':'Columbus Crew','Montreal Impact':'CF Montréal','Los Angeles FC':'LAFC','Vancouver Whitecaps FC':'Vancouver Whitecaps','Miami Fusion':None}
F=collections.defaultdict(list)
for r in open('data/mls_finals.txt'):
    for x in {x for p in ast.literal_eval(r[5:]) for x in p}:F[al.get(x,x)].append(int(r[:4]))
W=collections.defaultdict(lambda:[0,0,[]])
for y,i,n,w,l,t in json.load(open('data/mls.json')):
    if y<2026 and n!='Chivas USA':W[n][0]+=w;W[n][1]+=l;W[n][2].append(y)
for n,(w,l,ys) in W.items():out.append(dict(lg='MLS',n=n,img=logo('MLS',n),from_=min(ys),n_s=len(ys),won=int(w>l),four=sorted(F[n])))
assert len(out)==154 and not set(F)-set(W)-{None},set(F)-set(W)
d=pd.read_pickle('data/seasons.pkl');d=d[(d.lg=='NFL')&(d.w>=12)]
nm={t['img'].split('-')[1].split('.')[0]:t['n'] for t in out if t['lg']=='NFL'}
fix={'WAS':'wsh','LA':'lar'}
G=[]
for i,g in d.groupby('id'):
    a=i[3:];G.append(dict(n=nm[fix.get(a,a).lower()],y=[[int(x.y),int(x.four)] for x in g.sort_values('y').itertuples()]))
G=[g for g in G if len(g['y'])>=5]
G.sort(key=lambda g:-sum(x[1] for x in g['y'])/len(g['y']))
for x in S:
    while x['wp'][0][1]>.99:x['wp'].pop(0)
    x['wp']=[[a,round(b,2)] for a,b in x['wp']]
open('site/data.js','w').write(f'const TEAMS={json.dumps(out,ensure_ascii=False)},SEASONS={json.dumps(S)},TWELVE={json.dumps(G)};')
left=[t for t in out if t['won'] and not t['four']];print(len(out),sum(t['won'] for t in out),[(t['n'],t['from_'],t['n_s']) for t in left])
o=d[d.id!='NFLDAL'];print('12-win others',len(o),o.four.mean());print([(g['n'],len(g['y']),sum(x[1] for x in g['y'])) for g in G])
