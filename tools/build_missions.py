"""Junta tools/missions.txt (texto próprio) e a ordem das missões (gta.wiki, CC BY-NC-SA 3.0) em public/data/missions.json.
Uso: python tools/build_missions.py <missions.json baixado da wiki>"""
import json, re, sys
OUT = 'public/data/missions.json'
raw = json.load(open(sys.argv[1], encoding='utf8'))
data = json.load(open(OUT, encoding='utf8'))
names = {m['name'].lower(): m['name'] for c in data for m in c['missions']}

def page(n):
    if (raw.get(n + ' (mission)') or {}).get('t'): return raw[n + ' (mission)']['t']
    return next((v['t'] for k, v in raw.items() if v['t'] and n in (k, v['q'])), '')
def field(t, k):
    """Só os links desse campo: o resto é formatação."""
    m = re.search(r'\|\s*' + k + r'\s*=(.*?)(?=\n\s*\||\n\}\})', t, re.S)
    if not m: return []
    plain = re.sub(r'\{\{Small\|.*?\}\}(?=\s|$)', '', m[1], flags=re.S)
    return [re.sub(r' \(mission\)$', '', x.split('|')[0].split('#')[0]).strip() for x in re.findall(r'\[\[([^\]]+)\]\]', plain)]

# sem foto própria na wiki: o lugar ou a pessoa da missão
IMAGES = {'Building a Life': "Jason'sHouse-GTAVI.png", 'Ambulance Chaser': 'Ambulance-GTAVI-RearQuarter-BrooksHealthcare.png', 'Just Moved In': 'StarletMotel-GTAVI-AnExtendedLook.png', 'Play Nurse': 'PortGellhorn-GTAVI-Trailer2-StarletMotel.png', 'Overnight Charges': 'Linda-GTAVI-Portrait.png',
          'Thrillbillies': 'Billy-GTAVI-Portrait.png', 'Twist Wrist, Smash, Grab': 'CrossroadParkMinimall-GTAVI-Overview.jpg', 'South Leonida Real Estate': 'CaminosAssociates-GTAVI-Exterior.jpg', 'Car Service': 'SlatorTowingInc-GTAVI-IllicitOperations.png', "Clonin' Keys, Makin' Gs": 'RandyKozlov-GTAVI-Portrait.png',
          'Caught Slipping': 'Mule-GTAVI-FrontQuarter-BigHouseStorageInc.png', 'Hidden Charges': 'HiddenCharges-GTAVI-Thumbnail.png', 'Spin on This': 'TyroneRusso-GTAVI-Portrait.png', 'Pool Day': 'EddieAcosta-GTAVI-Portrait.png', 'Blood Sweat and Gear': 'AjaxGym-GTAVI-AnExtendedLook.png', 'Delivery Day': 'Artwork-GTAVI-LoadingScreen-RandyKozlov.png'}
# A ordem da história: a lista do KeenGamer, corrigida pelo que a wiki diz que cada uma libera e pelo que saves de um jogo inteiro mostram.
ORDER = ['''Prologue''', '''Gone Fishing|Gear Up|Just a Scratch|Lab Fees|Unwanted Attention|Pipework|Hey Arnold!|Island Dreams|Feng Shui|Coming Home|Buck Me|Clean Up After Donnie|Down to Earth|Clear Skies|Building a Life|Day Release|Swamped|Don Gone|Recalibration|Tourist Trap|Home Sweet Home|Discharge Time''',
         '''What's in the Bag?|Ambulance Chaser|Just Moved In|Play Nurse|Girls' Trip|Moses|Daily Driver|Slam Dunk|Breakfast Run|Coffee Break|Overnight Charges|Thrillbillies|Twist Wrist, Smash, Grab|Afternoon Delight|Checking Out''',
         '''Welcome to Vice City|Dealer's Choice|Meet the Heders|Dubious Provenance|Mami Knows Best|South Leonida Real Estate|Tyrone|Here, Kitty Kitty|Car Service|Top Billing|Boobie Time|First Impressions|Caught Slipping|Crosstown Traffic|Credit Check|Clonin' Keys, Makin' Gs|Ride or Die|Sinfrontera National Bank|Security Expert|Company Property|The Missing Link|Safe Word|Cooties|Spin on This|Hidden Charges|Bricked Up|The Cartel Heist''',
         '''Ocean Beach|Another Life|Pool Day|Lawyer Up|Company Cars|Party Hard|Heavy Lifting|Photo/Shoot|Making Gainz|Watch It|Blood Sweat and Gear|Amateur Hour|Cash Injections|Too Much Baggage|Dirty Work|Adventures in Babysitting|Fresh Evidence|Child's Play|Power Play|Close Surveillance|Delivery Method|Team Building|Fully Catered|Delivery Day|Headliners|VCIA Takedown|Sunset|Starting From Zero''',
         '''Bird in the Hand|Taking Liberties|VC Baby|Doggie Bag|Operation Savage Glory|Honest Abe|Protective Custody|The End Of The Road''']
ORDER = [o.split('|') for o in ORDER]
SIDE = ['Thrillbillies', 'Twist Wrist, Smash, Grab', 'Delivery Day']
own = {}
for l in open('tools/missions.txt', encoding='utf8').read().splitlines():
    if l and l[0] != '#':
        n, where, steps, tip, story = [x.strip() for x in (l.replace(' | |', ' |  |')).split(' | ')]
        own[n] = {'where': where, 'steps': [s.strip() for s in steps.split(';')], **({'tip': tip} if tip else {}), 'story': story}
after = {n: [names[x.lower()] for x in field(page(n), 'unlockedby') if x.lower() in names] for n in names.values()}
after.update({'Building a Life': ['Clear Skies'], 'Swamped': ['Building a Life'], 'Unwanted Attention': ['Gone Fishing'], 'Lab Fees': ['Gone Fishing'], 'Gear Up': ['Gone Fishing'], 'Discharge Time': ['Home Sweet Home'], 'The End Of The Road': ['Protective Custody']})
every = {m['name']: m for c in data for m in c['missions']}
flat = [n for o in ORDER for n in o]
assert sorted(flat) == sorted(every), set(flat) ^ set(every)
assert all(flat.index(a) < flat.index(n) for n, l in after.items() for a in l), [(a, n) for n, l in after.items() for a in l if flat.index(a) > flat.index(n)]
for c, o in zip(data, ORDER): c['missions'] = [every[n] for n in o]
opens = {n: [m for m, a in after.items() if n in a] for n in after}
for c in data:
    for m in c['missions']:
        n = m['name']
        for k in ('after', 'opens', 'where', 'steps', 'tip', 'story', 'side'): m.pop(k, None)
        if n in SIDE: m['side'] = 1
        if n in IMAGES: m['image'] = IMAGES[n]
        m.update(own.pop(n), **({'after': after[n]} if after[n] else {}), **({'opens': opens[n]} if opens[n] else {}))
assert not own, own
json.dump(data, open(OUT, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
print(sum(len(c['missions']) for c in data), 'missões;', sum('after' in m for c in data for m in c['missions']), 'com ordem')
