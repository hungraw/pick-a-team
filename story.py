import pandas as pd,json
T=pd.read_pickle('data/teams.pkl');d=pd.read_pickle('data/seasons.pkl')
N=dict(ARI='Arizona Cardinals',ATL='Atlanta Falcons',BAL='Baltimore Ravens',BUF='Buffalo Bills',CAR='Carolina Panthers',CHI='Chicago Bears',CIN='Cincinnati Bengals',CLE='Cleveland Browns',DAL='Dallas Cowboys',DEN='Denver Broncos',DET='Detroit Lions',GB='Green Bay Packers',HOU='Houston Texans',IND='Indianapolis Colts',JAX='Jacksonville Jaguars',KC='Kansas City Chiefs',LA='Los Angeles Rams',LAC='Los Angeles Chargers',LV='Las Vegas Raiders',MIA='Miami Dolphins',MIN='Minnesota Vikings',NE='New England Patriots',NO='New Orleans Saints',NYG='New York Giants',NYJ='New York Jets',PHI='Philadelphia Eagles',PIT='Pittsburgh Steelers',SEA='Seattle Seahawks',SF='San Francisco 49ers',TB='Tampa Bay Buccaneers',TEN='Tennessee Titans',WAS='Washington Commanders')
teams=[]
for r in T.itertuples():
    s=d[d.id==r.id].sort_values('y')
    teams.append(dict(lg=r.lg,n=N.get(r.name,r.name) if r.lg=='NFL' else r.name,pct=round(s.w.sum()/(s.w.sum()+s.l.sum()),4),four=int(r.four),owed=round(r.owed,2),s=[[int(x.y)-(x.lg=='MLB')*0,x.w,x.l,x.four] for x in s.itertuples()]))
g=pd.read_csv('data/games.csv',low_memory=False)
g=g[((g.home_team=='DAL')|(g.away_team=='DAL'))&(g.season>=2000)&g.result.notna()]
S=[]
for y,s in g.groupby('season'):
    l=s.iloc[-1];h=l.home_team=='DAL';R=s[s.game_type=='REG'];m=R.result.where(R.home_team=='DAL',-R.result)
    p=pd.read_parquet(f'data/pbp_{y}.parquet',columns=['game_id','home_wp','game_seconds_remaining'])
    p=p[p.game_id==l.game_id].dropna(subset=['home_wp','game_seconds_remaining']);wp=p.home_wp if h else 1-p.home_wp
    k=max(1,len(p)//70);pts=[[int(3600-t),round(float(w),3)] for t,w in zip(p.game_seconds_remaining,wp)][::k]
    us,th=(int(l.home_score),int(l.away_score)) if h else (int(l.away_score),int(l.home_score))
    S.append(dict(y=int(y),w=int((m>0).sum()),l=int((m<0).sum()),t=int((m==0).sum()),type=l.game_type,date=l.gameday,opp=N.get({'OAK':'LV','SD':'LAC','STL':'LA'}.get(l.away_team if h else l.home_team,l.away_team if h else l.home_team)),us=us,th=th,peak=round(float(wp.max()),3),wp=pts))
open('data/story.js','w').write('const TEAMS='+json.dumps(teams)+';\nconst SEASONS='+json.dumps(S)+';')
for s in S:print(s['y'],s['w'],s['l'],s['type'],s['opp'],s['us'],s['th'],s['peak'],len(s['wp']))
for t in teams:
    if 'Seattle' in t['n'] or 'Cowboys' in t['n']:print(t['n'],t['pct'],t['four'],t['owed'],len(t['s']))
print(sorted({t['n'] for t in teams}))
