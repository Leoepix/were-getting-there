"""City footprints whose name starts with PIER"""
import where
import urllib.parse,urllib.request
q=urllib.parse.urlencode({'where':"UPPER(building_name) LIKE 'PIER%'",'outFields':'objectid,building_name,base_elevation,approx_hgt','outSR':4326,'f':'json'})
open('piers.json','wb').write(urllib.request.urlopen('https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/LI_BUILDING_FOOTPRINTS/FeatureServer/0/query?'+q,timeout=60).read())
