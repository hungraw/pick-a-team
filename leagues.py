import json,urllib.request as U,time,re,os
os.makedirs('data',exist_ok=True)
def get(u):
    for i in range(4):
        try:return json.load(U.urlopen(U.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40))
        except Exception as e:err=e;time.sleep(1.5)
    print('FAIL',u,err);return None
out=[]
# MLB official
MF={};
for y in range(2000,2027):
    d=get(f'https://statsapi.mlb.com/api/v1/standings?leagueId=103,104&season={y}&standingsTypes=regularSeason&hydrate=team')
    f=get(f'https://statsapi.mlb.com/api/v1/schedule?sportId=1&season={y}&gameType=L')
    four={g['teams'][s]['team']['id'] for dd in f['dates'] for g in dd['games'] for s in('home','away') if g['status']['codedGameState']=='F'}
    for r in d['records']:
        for t in r['teamRecords']:
            out.append(('MLB',y,str(t['team']['id']),t['team']['name'],t['wins'],t['losses'],int(t['team']['id'] in four)))
    if len(four)!=4:print('MLB',y,len(four))
# NHL official
for y in range(2000,2026):
    s=f'{y}{y+1}'
    d=get(f'https://api.nhle.com/stats/rest/en/team/summary?isAggregate=false&isGame=false&limit=60&cayenneExp=gameTypeId=2%20and%20seasonId={s}')
    p=get(f'https://api-web.nhle.com/v1/playoff-series/carousel/{s}/')
    if not d or not d['data']:print('NHL none',s);continue
    four=set()
    for r in (p or {}).get('rounds',[]):
        if r['roundNumber']==3:
            for x in r['series']:four|={x['topSeed']['id'],x['bottomSeed']['id']}
    for t in d['data']:
        out.append(('NHL',y,str(t['teamId']),t['teamFullName'],t['wins'],t['gamesPlayed']-t['wins'],int(t['teamId'] in four)))
    if len(four)!=4:print('NHL',y,len(four))
# NBA from Wikipedia season pages: conference finals list, and team records via season article templates
json.dump(out,open('data/raw_leagues.json','w'));print(len(out))
