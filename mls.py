import json,re,html,urllib.request as U
get=lambda u:U.urlopen(U.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read().decode()
out=[]
for y in range(2003,2027):
    d=json.loads(get(f'https://site.web.api.espn.com/apis/v2/sports/soccer/usa.1/standings?season={y}'))
    for c in d['children']:
        for e in c['standings']['entries']:
            s={x['name']:x.get('value') for x in e['stats']}
            out.append([y,e['team']['id'],e['team']['displayName'],s['wins'],s['losses'],s['ties']])
json.dump(out,open('data/mls.json','w'))
with open('data/mls_finals.txt','w') as f:
    for y in range(2000,2026):
        h=get(f'https://en.wikipedia.org/wiki/{y}_MLS_Cup_Playoffs')
        h=re.sub(r'(?s)<style.*?</style>|<script.*?</script>','',h)
        h=html.unescape(re.sub(r'<(/?)(tr|p|h\d|li|table|div)[^>]*>','\n',h))
        h=re.sub(r'\n\s*\n+','\n',re.sub(r'[ \t]+',' ',re.sub(r'<[^>]+>',' ',h)))
        m=list(re.finditer(r'(?m)^ ?(Conference finals|Semifinals) *\n',h));s=h[m[-1].end():]
        e=re.search(r'(?m)^ ?MLS Cup( \d+| Final)? *\n',s);s=s[:e.start()] if e else s[:3000]
        f.write(f'''{y} {sorted(set(re.findall(r"(?m)^ ?([A-Z][a-zA-Z0-9_. é]+?) [0-9] ?[–-] ?[0-9](?: [(][^)]*[)])? ([A-Z][a-zA-Z0-9_. é]+?) *$",s)))}\n''')
