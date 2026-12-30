"""What each station really looks like.

Colours and materials: nycsubway.org's station pages, SEPTA's project pages
and the City's cast-iron subway entrance district papers (see SOURCES.md).
Platform heights, roofs and raised ends: platforms.json, measured in the 2022
laser scan by platform_survey.py. A value left out keeps the plain default.

Keys. tile, upper, band, base, stripe: walls. floor, ceiling, slats, light.
column round|beam|square, columnColor, columnLow (its lower third), columnTop.
mezzTile, mezzBand, mezzFloor. entry ornate|deco|panel|glass, entryColor.
Outdoors: style victorian|modern|plain|concrete, roof, post, fence, house.
"""
import json,math
from functools import lru_cache
from pathlib import Path
S={
 # Broad Street Line, south to north.
 'NRG Station':dict(tile='#d9cdb8',stripe='#8d8f90',band='#8d8f90',column='round',columnColor='steel',floor='#b8b5ac',ceiling='#b9b7b0',entry='glass',entryColor='#7c868b',mezzTile='#d9cdb8',mezzBand='#e07a2c'),
 'Oregon':dict(tile='#c9cac7',stripe='#7e8386',band='#7e8386',columnColor='#b3b0a8',floor='#aaa8a1',entry='glass',entryColor='#6e787d',mezzTile='#c9cac7',mezzBand='#7e8386'),
 'Snyder':dict(tile='#ddd8ca',band='#7b2b34',columnColor='#7b2b34',floor='#c3c2bc',slats='#b9bfc2',mezzTile='#dcb84c',mezzBand='#7b2b34',entry='deco'),
 'Tasker-Morris':dict(tile='#dcdccf',band='#3f6b5c',columnColor='#3f6b5c',slats='#b4bab9',mezzTile='#a9c7ae',mezzBand='#2f5547',entry='deco'),
 'Ellsworth-Federal':dict(tile='#ddd9cc',band='#2d4f86',columnColor='#345b95',mezzTile='#c99a3e',mezzBand='#23406f',entry='deco'),
 'Lombard-South':dict(tile='#ded8c8',band='#a5342e',columnColor='#a5342e',mezzTile='#a5342e',mezzBand='#e6dcc0',entry='ornate'),
 'Walnut-Locust':dict(tile='#e1ded3',band='#7f8f86',columnColor='#e6e5df',columnLow='#7f8f86',mezzTile='#e1ded3',mezzBand='#7f8f86',entry='ornate'),
 '15th St/City Hall':dict(tile='#e4e0d2',band='#8c2f33',base='#8c2f33',column='beam',columnColor='#ece9df',columnLow='#e07a2c',mezzTile='#e6dcc0',mezzBand='#8c2f33',entry='shed'),
 'Race-Vine':dict(tile='#e2dfd3',band='#1f5c46',columnColor='#1f5c46',floor='#9a4a3a',strips='#e07a2c',mezzTile='#e2e4dc',mezzBand='#1f5c46',entry='ornate'),
 'Broad-Spring Garden':dict(tile='#e8e7e1',band='#6d4a35',column='beam',columnColor='#4f6a78',floor='#bdbab2',light='#ffffff',mezzTile='#8a6247',mezzBand='#c99a3e',entry='ornate'),
 'Fairmount':dict(tile='#e6e6e0',band='#2f5f96',band2='#8fb4d6',columnColor='#2f5f96',mezzTile='#e6e6e0',mezzBand='#2f5f96',entry='ornate'),
 'Broad-Girard':dict(tile='#e8e7e1',band='#7b2b34',column='beam',columnColor='#4f6a78',floor='#bdbab2',light='#ffffff',mezzTile='#7b2b34',mezzBand='#e6dcc0',entry='ornate'),
 'Cecil B. Moore':dict(tile='#e6e6de',band='#2e6b47',band2='#8dbf97',columnColor='#2e6b47',mezzTile='#e6e6de',mezzBand='#2e6b47',entry='glass',entryColor='#9d2235'),
 'Susquehanna-Dauphin':dict(tile='#cf9d3c',band='#6d4a35',floor='#9a4a3a',columnColor='#6d4a35',mezzTile='#cf9d3c',mezzBand='#6d4a35',entry='ornate'),
 'North Philadelphia':dict(tile='#dddbd0',band='#2f5f96',column='beam',columnColor='#6f7577',mezzTile='#e6e6e0',mezzBand='#2f5f96',entry='ornate'),
 'Broad-Allegheny':dict(tile='#dfdbcd',band='#a5342e',floor='#a14a3c',columnColor='#a5342e',mezzTile='#dfdbcd',mezzBand='#a5342e',entry='ornate'),
 'Erie':dict(tile='#e6e5de',band='#1f5c46',columnColor='#1f5c46',floor='#a6aaa6',slats='#b9bfc2',mezzTile='#e6e5de',mezzBand='#1f5c46',entry='ornate'),
 'Hunting Park':dict(tile='#a47a56',band='#5d3f2c',columnColor='#6d4a35',mezzTile='#a47a56',mezzBand='#e6dcc0',entry='ornate'),
 'Wyoming':dict(tile='#dcd8cb',band='#22386b',columnColor='#22386b',mezzTile='#dcd8cb',mezzBand='#22386b',entry='ornate'),
 'Logan':dict(tile='#dcd8cb',band='#7a2528',columnColor='#7a2528',mezzTile='#dcd8cb',mezzBand='#7a2528',entry='ornate'),
 'Olney Transit Center':dict(tile='#e2dfd3',band='#1d4fa3',columnColor='#1d4fa3',columnTop='#e07a2c',floor='#a14a3c',strips='#e07a2c',mezzTile='#e2dfd3',mezzBand='#1d4fa3',entry='glass',entryColor='#1d4fa3'),
 'Fern Rock Transit Center':dict(style='modern',roof='#a7b0b4',post='#7c878c'),
 'Chinatown':dict(label='Chinatown 唐人街',tile='#d6c6a4',band='#e07a2c',columnColor='#b9a37a',mezzTile='#d6c6a4',mezzBand='#e07a2c',entry='panel',entryColor='#a5342e'),
 '8th-Market':dict(label='8th & Market',tile='#d9cdb8',band='#e07a2c',columnColor='#8d8f90',mezzTile='#d9cdb8',mezzBand='#e07a2c',entry='panel'),
 # PATCO.
 '15-16th & Locust':dict(label='15/16th & Locust',tile='#d8b940',band='#8d8f90',columnColor='#d8b940',columnLow='#8d8f90',slats='#b4b6b4',entry='panel',entryColor='#6b2b30'),
 '12-13th & Locust':dict(label='12/13th & Locust',tile='#e6dcc0',band='#8f6a86',columnColor='#8f6a86',slats='#b4b6b4',entry='panel',entryColor='#6b2b30'),
 '9-10th & Locust':dict(label='9/10th & Locust',tile='#e6dcc0',band='#4678a8',columnColor='#4678a8',slats='#b4b6b4',entry='panel',entryColor='#6b2b30'),
 'Franklin Square':dict(tile='#e4e3dc',band='#4f9a8a',columnColor='#d7d6cf',floor='#bdbab2',light='#ffffff',entry='glass',entryColor='#5f7f86'),
 'City Hall Camden':dict(label='City Hall · Camden',tile='#e6dcc0',band='#cf5a2c',columnColor='#cf5a2c',mezzTile='#e4e3dc',mezzBand='#2f5f96',entry='panel',entryColor='#6b2b30'),
 'Broadway':dict(label='Broadway · Walter Rand',tile='#d3c3a2',band='#a88c62',column='round',columnColor='#c2ae8a',floor='#a7a294',entry='glass',entryColor='#6e787d'),
}
P8=dict(label='8th & Market',tile='#e6e5de',band='#2e6b47',band2='#8dbf97',columnColor='#2e6b47',slats='#b4b6b4',entry='panel',entryColor='#6b2b30')
T={
 '13th St':dict(tile='#c4c5c0',band='#3f7a5a',floor='#5f7d69',columnColor='#3f7a5a',entry='panel'),
 '15th St/City Hall':dict(tile='#e4e0d2',band='#3f7a5a',floor='#aaa79c',edge='#efc62f',columnColor='#3f7a5a',entry='shed'),
 '19th St':dict(tile='#e2ddcd',band='#7b2b34',floor='#7f3b3c',column='beam',columnColor='#4c6156',entry='panel',entryColor='#4c5a55'),
 '22nd St':dict(tile='#d9d5c3',band='#7b2b34',floor='#7f3b3c',columnColor='#9aa08f',entry='panel',entryColor='#4c5a55'),
 'Drexel Station at 30th St':dict(label='Drexel Station at 30th St',tile='#e4e3dc',band='#1c4f8f',floor='#7f3b3c',columnColor='#d7d6cf',light='#ffffff',entry='glass',entryColor='#1c4f8f'),
 '33rd St':dict(tile='#6f9fbd',band='#4f9a72',upper='#4f9a72',floor='#aaa79c',columnColor='#4f7f95',entry='kiosk',entryColor='#5a3b2c'),
 '36th-Sansom':dict(label='36th & Sansom',tile='#b06a4c',band='#d8c9a6',floor='#9a958a',columnColor='#8a5140',entry='panel',entryColor='#4c5a55'),
 '37th-Spruce':dict(label='37th & Spruce',tile='#c9b48c',band='#7a4a37',floor='#9a958a',columnColor='#7a4a37',entry='panel',entryColor='#4c5a55'),
}
MODERN=dict(style='modern',roof='#a7b0b4',post='#7c878c',fence='#6f7b80')
AIRPORT=dict(style='concrete',roof='#c3bfb4',post='#b7b3a8',fence='#8a9195')
READING=dict(style='victorian',roof='#5b4a42',post='#6b2e2a',fence='#4b4038')
PRR=dict(style='victorian',roof='#54483f',post='#2f4d3d',fence='#3d5146')
PLAIN=dict(style='plain',fence='#59666a')
R={
 'Gray 30th St Station':dict(style='modern',roof='#8f9698',post='#76706a',light='#ffffff'),
 'Suburban Station':dict(mezz=1,hw=1.55,tile='#d9d3c4',band='#9a7b4a',column='round',columnColor='#c9c2b2',floor='#a8a59c',ceiling='#d5d1c5',mezzTile='#cdbf9e',mezzBand='#7d5f34',entry='shed',entryColor='#8a6b3c'),
 'Jefferson Station':dict(tile='#c98a5a',band='#5f8fae',upper='#d9d3c4',column='round',columnColor='#e2ded3',floor='#8c5f4c',ceiling='#e0dcd0',light='#ffffff',mezzTile='#c98a5a',mezzBand='#5f8fae',entry='glass',entryColor='#6e787d'),
 'Temple University':dict(style='modern',roof='#8a2432',post='#c9ccc9',fence='#8a2432'),
 'Penn Medicine Station':dict(style='modern',roof='#5f7f9f',post='#dfe3e4',fence='#7d8f9c',label='Penn Medicine'),
 'Fern Rock Transit Center':MODERN,'Wayne Junction':dict(READING,roof='#4d4a46',post='#4d5a50'),
 'Eastwick':dict(style='plain',fence='#7d6a4c',floor='#9c8866'),
 'North Broad':dict(PLAIN,roof='#7b8488'),'Allegheny':PLAIN,
 'East Falls':dict(READING),'Wissahickon':dict(READING,post='#4b5d4c'),'Manayunk':dict(READING,post='#3f5a4a'),'Ivy Ridge':PLAIN,
 'Overbrook':dict(PRR,post='#7a3b2e'),'Angora':PLAIN,'49th St':dict(PLAIN,fence='#7d868a'),
 'North Philadelphia Amtrak':dict(PRR,label='North Philadelphia'),'North Philadelphia Septa':dict(PLAIN,label='North Philadelphia'),
 'Queen Ln':dict(PRR,label='Queen Lane'),'Chelten Av':dict(style='concrete',roof='#b9b5aa',post='#a9a59a',label='Chelten Avenue'),'Tulpehocken':dict(PRR),
 'Upsal':dict(PRR),'Carpenter':dict(PRR),'Richard Allen Ln':dict(PRR,label='Richard Allen Lane'),'St. Martins':dict(PRR),
 'Highland':dict(PRR,post='#5a4a38'),'Chestnut Hill West':dict(PRR),
 'Wister':READING,'Germantown':dict(READING),'Washington Ln':dict(READING,label='Washington Lane'),'Stenton':READING,'Sedgwick':dict(READING),
 'Mount Airy':dict(READING),'Wyndmoor':dict(READING),'Gravers':dict(READING),'Chestnut Hill East':dict(READING),
 'Olney':PLAIN,'Lawndale':PLAIN,'Cheltenham':dict(PLAIN),'Ryers':dict(READING,post='#5a4a38'),'Fox Chase':dict(MODERN),
 'Torresdale':dict(PLAIN),'Holmesburg Junction':PLAIN,'Tacony':PLAIN,'Bridesburg':PLAIN,'Bala':dict(PRR),'Wynnefield Av':dict(PRR,label='Wynnefield Avenue'),'Melrose Park':MODERN,
}
for k in('Airport Terminals E & F','Airport Terminals C & D','Airport Terminal B','Airport Terminal A'):R[k]=dict(AIRPORT,label=k.replace('Airport ',''))
# Station houses still standing: the city's own footprint number for each, and its looks.
HOUSE={
 'East Falls':(7250,'brick'),'Wayne Junction':(479929,'brick'),'Overbrook':(421311,'frame'),'St. Martins':(501639,'stone'),'Richard Allen Ln':(10748,'stone'),
 'Carpenter':(544081,'stone'),'Upsal':(82379,'stone'),'Tulpehocken':(92446,'stone'),'Queen Ln':(480005,'brick'),'Fox Chase':(10466,'brick'),'Torresdale':(10165,'brick'),
 'North Philadelphia Amtrak':(198838,'chateau'),'Germantown':(41419,'brick'),'Mount Airy':(513413,'furness'),'Wyndmoor':(7500,'stone'),'Gravers':(194261,'furness'),'Chestnut Hill East':(14271,'stone'),
}
@lru_cache
def measured():
 f=Path(__file__).with_name('platforms.json');return json.load(open(f)) if f.exists() else []
# High platforms the scan could not see for trains or roofs.
SURE={'Airport Terminals C & D','Airport Terminal A','Airport Terminal B','Airport Terminals E & F','Wayne Junction','Penn Medicine Station','Fern Rock Transit Center','Gray 30th St Station','Temple University'}
def facts(mode,name,lines=()):
 f=dict({'S':S,'T':T,'R':R}[mode].get(name,{}))
 if mode=='S' and name=='8th-Market' and 'PATCO' in lines:f=dict(P8)
 return f
def platform(mode,name,x,z):
 """The scan's reading of the platform nearest a point: high or low, height, roofs, raised ends, shelters."""
 c=[(math.hypot(p['at'][0]-x,p['at'][1]-z),p) for p in measured() if p['m']==mode and p['n']==name];same=[p for _,p in c]
 if mode!='R' or not c:return dict(high=1,up=None,roof=None,pad=[],shed=[])
 d,p=min(c,key=lambda v:v[0]);seen=[q for q in same if q['seen']>=90];high=p['high'] if p['seen']>=90 and d<60 else any(q['high'] for q in seen)
 if name in SURE:high=True
 roof=[];shed=[]
 for a,b in p['roof'] if d<60 else []:
  if roof and a-roof[-1][1]<=12:roof[-1][1]=b
  else:roof.append([a,b])
 shed=[(a+b)/2 for a,b in roof if b-a<8];roof=[r for r in roof if r[1]-r[0]>=8]
 pad=max(p['pad'],key=lambda v:v[1]-v[0],default=None) if not high and d<60 else None
 return dict(high=int(high),up=None,roof=roof,shed=shed,pad=[pad] if pad else [])
