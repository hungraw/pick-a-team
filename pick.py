import json,csv,collections,math
import pandas as pd,numpy as np
from sklearn.linear_model import LogisticRegression
rows=[tuple(r) for r in json.load(open('data/raw_leagues.json'))+json.load(open('data/nba.json'))]
fx={'OAK':'LV','SD':'LAC','STL':'LA'};W=collections.defaultdict(lambda:[0,0,0]);F=collections.defaultdict(set)
for r in csv.DictReader(open('data/games.csv')):
    y=int(r['season'])
    if not 2000<=y<=2025 or not r['home_score']:continue
    h,a=(fx.get(x,x) for x in(r['home_team'],r['away_team']));hs,as_=int(r['home_score']),int(r['away_score'])
    if r['game_type']=='CON':F[y]|={h,a}
    if r['game_type']!='REG':continue
    for t,d in((h,hs-as_),(a,as_-hs)):W[y,t][0 if d>0 else 1 if d<0 else 2]+=1
for (y,t),(w,l,k) in W.items():rows.append(('NFL',y,t,t,w+k/2,l+k/2,int(t in F[y])))
d=pd.DataFrame(rows,columns='lg y id name w l four'.split());d.four=d.four.astype(int);d=d[d.y<=2026]
d['pct']=d.w/(d.w+d.l);d.id=d.lg+d.id.astype(str)
# NHL moves: Phoenix/Arizona 53 -> Utah, Atlanta 11 -> Winnipeg 52
d.id=d.id.replace({'NHL11':'NHL52','NHL27':'NHL53','NHL59':'NHL53','NHL68':'NHL53'})
d['z']=d.groupby(['lg','y']).pct.transform(lambda s:(s-s.mean())/s.std())
for lg,g in d.groupby('lg'):
    c=g.groupby('y').four.sum();print(lg,'seasons',g.y.nunique(),'teams',g.id.nunique(),'four!=4:',c[c!=4].to_dict())
    m=LogisticRegression(C=1e6).fit(g[['z']],g.four);d.loc[g.index,'p']=m.predict_proba(g[['z']])[:,1]
last=d.sort_values('y').groupby('id').name.last()
T=d.groupby(['lg','id']).agg(n=('y','nunique'),pct=('pct','mean'),four=('four','sum'),owed=('p','sum'),none=('p',lambda s:np.exp(np.log1p(-s).sum()))).reset_index();T['name']=T.id.map(last);T['gap']=T.owed-T.four
print(T.shape);print('never:');print(T[T.four==0].sort_values('owed',ascending=False).round(3).to_string())
print(T.sort_values('gap',ascending=False).head(12).round(3).to_string());print((T.four==0).sum())
d.to_pickle('data/seasons.pkl');T.to_pickle('data/teams.pkl')
