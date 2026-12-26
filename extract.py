import ijson,json
out=[]
for f in ijson.items(open('../sapporocity-map/scraping/fgd_boundaries.geojson','rb'),'features.item',use_float=True):
 t=f['properties']['_fgd_type']
 if t not in ('RdEdg','RdCompt','BldA'):continue
 p=f['geometry']['coordinates']
 if t=='BldA':p=p[0]
 a=[(round((x-141.38004444)*81400,2),round((43.06555722-y)*111100,2)) for x,y in p]
 if any(abs(x)<325 and abs(y)<270 for x,y in a):out.append([t,f['properties']['type'],a])
def near(p):
 return any(-180<x<140 and -130<z<120 for x,z in p)
data={'edge':[], 'walk':[], 'buildings':[], 'height':9}
for t,k,p in out:
 if not near(p):continue
 if k=='真幅道路':data['edge'].append(p)
 if k=='歩道':data['walk'].append(p)
 if k=='分離帯' and (39.61,96.15) in p:data['median']=p
 if k in ('普通建物','堅ろう建物'):data['buildings'].append([p])
assert data.get("median"), "Missing median"
json.dump(data,open('data/fgd.json','w'))
