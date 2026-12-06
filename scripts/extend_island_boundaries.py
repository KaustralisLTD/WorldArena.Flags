"""Add verified coast-derived island outlines. Input: extracted OSM coast snapshots.
OSM coast ways have land on their left. Preserve lagoon/sea cells instead of
filling every polygonized ring. Requires shapely and pyproj.
"""
import json,sys
from pathlib import Path
from shapely.geometry import LineString,Polygon,shape,mapping
from shapely.ops import polygonize,unary_union,transform
from shapely.strtree import STRtree
from pyproj import CRS,Transformer,Geod
src,out=map(Path,sys.argv[1:3]); data=json.loads(out.read_text()); geod=Geod(ellps='WGS84')
for code in ['CXR','MAC','NRU','NFK','NIU']:
    if code in ['CXR','MAC']:
        name='CXR.extracted.json' if code=='CXR' else 'macau.osm.extracted.json'
        lines=[shape(g) for g in json.loads((src/name).read_text())['coast']]
    else:
        lines=[LineString(c) for f in src.glob(code+'-*.coast.json') for c in json.loads(f.read_text())]
    edges=[LineString([a,b]) for l in lines for a,b in zip(l.coords,list(l.coords)[1:]) if a!=b]
    tree=STRtree(edges)
    admin=None
    if code=='MAC':
        admin=unary_union([shape(a['geometry']) for a in json.loads((src/'MAC.extracted.json').read_text())['admin'] if a['tags'].get('ISO3166-1:alpha3')=='MAC'])
    cells=list(polygonize(unary_union(lines+([admin.boundary] if admin is not None else []))))
    land=[]
    for cell in cells:
        p=cell.representative_point()
        if admin is not None and not admin.covers(p):continue
        edge=edges[tree.nearest(p)];a,b=edge.coords
        if (b[0]-a[0])*(p.y-a[1])-(b[1]-a[1])*(p.x-a[0])>0:land.append(cell)
    g=unary_union(land);assert g.is_valid and not g.is_empty,code
    c=g.representative_point();crs=CRS.from_proj4(f'+proj=aeqd +lat_0={c.y} +lon_0={c.x} +datum=WGS84 +units=m')
    g=transform(Transformer.from_crs(crs,4326,always_xy=True).transform,transform(Transformer.from_crs(4326,crs,always_xy=True).transform,g).simplify(5,preserve_topology=True))
    parts=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
    area=sum(abs(geod.geometry_area_perimeter(p)[0]) for p in parts)/1e6
    data[code]=[mapping(p)['coordinates'] for p in parts]
    print(code,round(area,3),'km2',len(parts),'parts',sum(len(r) for p in data[code] for r in p),'vertices')
out.write_text(json.dumps(data,separators=(',',':'))+'\n')
