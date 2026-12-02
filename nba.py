import json,urllib.request as U,urllib.parse as P,time,re,collections
H={'User-Agent':'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140 Safari/537.36'}
def get(u):
    for i in range(4):
        try:return json.load(U.urlopen(U.Request(u,headers=H),timeout=40))
        except Exception as e:err=e;time.sleep(2)
    raise err
four=collections.defaultdict(set)
for l in open('data/nba_finals.txt'):
    y,r=l.strip().split(': ');four[int(y)]=set(x.strip() for x in r.split(','))
out=[]
for y in range(2001,2027):
    d=get(f'https://site.web.api.espn.com/apis/v2/sports/basketball/nba/standings?season={y}&type=2')
    got=0;n=0
    for c in d['children']:
        for e in c['standings']['entries']:
            s={x['name']:x.get('value') for x in e['stats']};nm=e['team']['displayName'].replace('LA Clippers','Los Angeles Clippers')
            now={x.replace('New Jersey Nets','Brooklyn Nets') for x in four[y]}
            f=int(nm in four[y] or nm in now);got+=f;n+=1
            out.append(['NBA',y-1,e['team']['id'],nm,s.get('wins'),s.get('losses'),f])
    if got!=4 or n<29:print(y,n,got,four[y],[o[3] for o in out[-n:] if not o[6]][:0])
json.dump(out,open('data/nba.json','w'));print(len(out))
