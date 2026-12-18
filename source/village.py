#!/usr/bin/env python3
"""Make a self-contained Three.js village viewer. Python 3.10+ standard library.
  python3 village.py
  python3 village.py --lat 48.8566 --lon 2.3522 --size 500 --name Paris -o paris.html
Size is the full side length in metres. A single small OSM API map request is
cached per box. For large areas or batch jobs use regional OSM extracts instead.
Input via --osm must be OSM API map JSON (nodes + ways). No server required.
"""
import argparse, base64, hashlib, json, math, urllib.request
from pathlib import Path

ASSETS = {
 'three.js': ('build/three.module.js','ce1fa418de16a19495a9f72495580e3015d7745c296d3ce0485897f902ddedfb'),
 'orbit.js': ('examples/jsm/controls/OrbitControls.js','80efaadea4f8a636a65fb0bd08bfef62f3d93a0bb94e2e7500f23176c5c07f4e'),
 'utils.js': ('examples/jsm/utils/BufferGeometryUtils.js','c25b7930e570e9ec56173cd3b866ec8d2e10016630db3937efb439daf1cedbf6'),
 'LICENSE': ('LICENSE','4c40a1ef62450b857c3b2aaf294936304cd552d965fbcd9d32d4c5bcf4ba4454')
}
def get(path,url,sha=None):
    if not path.exists():
        print('Downloading',path.name)
        req=urllib.request.Request(url,headers={'User-Agent':'VillageModel/1.0 (small local 3D map export)'})
        with urllib.request.urlopen(req,timeout=55) as f: data=f.read()
        if not sha: json.loads(data)
        if sha and hashlib.sha256(data).hexdigest()!=sha: raise ValueError('Asset checksum failed')
        path.write_bytes(data)
    data=path.read_bytes()
    if sha and hashlib.sha256(data).hexdigest()!=sha: raise ValueError('Unexpected cached asset '+str(path))
    return data

def process(raw,lat,lon,size,scale,name):
    # A local tangent plane is sufficient for this small scene. +x east, +y north.
    nodes={}; stops=[]; buildings=[]; roads=[]; areas=[]
    landmarks={4344434602:('Sri Rudrayani Temple','A stylized three-tier model at the mapped temple location. Its dimensions are illustrative.',68),
      4344434292:('Dey Pukhu','A pond close to the temple and Lachhi Hiti. Its outline comes from OpenStreetMap.',82),
      4344434491:('Khaa Pukhu','The pond at the eastern approach to the village. Follow the lanes west to the old centre.',118),
      10034234923:('Tarpa Pukhu Hiti','A stone water spout marked west of the village centre. The marker shows its mapped location.',135)}
    for n in raw['elements']:
        if n['type']!='node':continue
        x=round((n['lon']-lon)*scale,2); y=round((n['lat']-lat)*110820,2)
        nodes[n['id']]=[x,y]
        if n['id'] in landmarks and max(abs(x),abs(y))<size/2:
            stops.append([n['id'],x,y,*landmarks[n['id']]])
    stops.sort(key=lambda s:list(landmarks).index(s[0]))
    def number(value):
        try:
            n=float(str(value).strip().removesuffix('m'))
            if 0<n<1000:return n
        except ValueError: pass
        return None
    for w in raw['elements']:
        if w['type']!='way' or not w.get('tags'):continue
        t=w['tags']; p=[]
        for i in w['nodes']:
            if i in nodes and (not p or nodes[i]!=p[-1]):p.append(nodes[i])
        if len(p)<2:continue
        closed=len(p)>3 and p[0]==p[-1]
        if closed and t.get('building','no')!='no':
            f=number(t.get('building:levels')); h=number(t.get('height'))
            # Stable per-building fallback for missing height and storey tags.
            guess=1 if t['building'] in ('shed','garage','hut') else (2,3,3,4,2)[w['id']%5]
            buildings.append([p[:-1],round(h or (f or guess)*3.1,2), 'height' if h else 'levels' if f else 'estimate', t.get('roof:shape',''),w['id']])
        elif t.get('highway') and t['highway'] not in ('proposed','construction') and t.get('tunnel')!='yes':
            width={'path':1.3,'steps':1.6,'footway':1.6,'track':2.5,'service':3,'tertiary':6,'primary':8,'trunk':9}.get(t['highway'],4)
            roads.append([p,width])
        elif closed:
            kind='water' if t.get('natural')=='water' else 'trees' if t.get('natural')=='wood' or t.get('landuse')=='forest' else 'field' if t.get('landuse')=='farmland' else 'town' if t.get('landuse')=='residential' else 'park' if t.get('leisure')=='park' else None
            if kind: areas.append([p[:-1],kind])
    if not buildings: print('No closed mapped building outlines in the selection.')
    return dict(name=name,lat=lat,lon=lon,size=size,buildings=buildings,roads=roads,areas=areas,stops=stops,
                credit='© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',
                schema='Coordinates in metres east and north. Buildings = [ring, height in metres, height basis, roof tag, OSM way ID]. Roads = [path, suggested width]. Areas = [ring, class]. Stops = [node ID, east, north, label, note, view distance].')

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--lat',type=float,default=27.63578);ap.add_argument('--lon',type=float,default=85.2981)
    ap.add_argument('--size',type=int,default=1000,help='square side in metres, 100–1000')
    ap.add_argument('--name');ap.add_argument('-o','--output',default='Khokana.html')
    ap.add_argument('--osm',type=Path);ap.add_argument('--cache',type=Path,default=Path('.village-cache'))
    args=ap.parse_args();lat,lon,size=args.lat,args.lon,args.size
    if not (-80<=lat<=80 and -179.95<=lon<=179.95 and 100<=size<=1000):ap.error('Use latitude ±80, longitude ±179.95 and a 100–1000 m side.')
    cache=args.cache;cache.mkdir(parents=True,exist_ok=True)
    scale=111320*math.cos(math.radians(lat))
    dx,dy=size/(2*scale),size/(2*110820)
    bbox=','.join(f'{c:.5f}' for c in [lon-dx,lat-dy,lon+dx,lat+dy])
    raw=json.loads(args.osm.read_bytes() if args.osm else get(cache/(bbox+'.json'),'https://api.openstreetmap.org/api/0.6/map.json?bbox='+bbox))
    home=(lat,lon)==(27.63578,85.2981)
    city=process(raw,lat,lon,size,scale,args.name or ('Khokana' if home else 'Village study'))
    assets={k:get(cache/k,'https://cdn.jsdelivr.net/npm/three@0.170.0/'+v,sha) for k,(v,sha) in ASSETS.items()}
    imports={k:'data:text/javascript;base64,'+base64.b64encode(assets[k+'.js']).decode() for k in ['three','orbit','utils']}
    html=TEMPLATE.replace('THREELICENSE',assets['LICENSE'].decode()).replace('MODULES',json.dumps({'imports':imports}))
    data=json.dumps(city,separators=(',',':')).replace('<',r'\u003c')
    out=Path(args.output)
    if out.suffix.lower()!='.html':ap.error('Output must have an .html extension')
    out.write_text(html.replace('CITYDATA',data),encoding='utf-8')
    print(out,len(city['buildings']),'buildings,',len(city['roads']),'roads and paths,',len(city['stops']),'Khokana landmarks')
    print('Open the HTML file in a WebGL2 browser. Use the data download button to export JSON.')

TEMPLATE=r'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Village atlas</title>
<!-- THREELICENSE -->
<style>
*{box-sizing:border-box}body{margin:0;overflow:hidden;background:#d4e0dd;color:#302a24;font:14px system-ui,sans-serif}canvas{display:block;touch-action:none}aside,footer,.tools,#label{position:fixed;z-index:2;background:#fffbf1f5;box-shadow:0 4px 25px #36240d25;border-radius:16px}
aside{left:22px;top:22px;width:248px;padding:19px;max-height:calc(100dvh - 100px);overflow:auto}
small{color:#965031;font:bold 10px monospace;letter-spacing:1.6px}h1{font:normal 38px Georgia,serif;margin:6px 0 4px;overflow-wrap:anywhere}
p{font-size:12px;line-height:1.55;margin:5px 0 12px;color:#62574e}button{color:inherit;cursor:pointer;border:none;background:transparent;font:inherit;border-radius:9px;padding:9px 11px;transition:background .15s}
button:hover{background:#eaddca}button.on{background:#993f28;color:white}nav{display:grid;gap:3px}nav button{text-align:left;font-size:13px}nav span{opacity:.66;font:11px monospace;margin-right:12px}
hr{border:none;border-top:1px solid #ded4c3;margin:13px 0}.tools{display:flex;gap:3px;right:22px;top:22px;padding:5px;font-size:13px}
#label{border-radius:6px;pointer-events:none;padding:6px 10px;transform:translate(-50%,-100%);font-size:12px;font-weight:600;white-space:nowrap}
#label:after{content:'';position:absolute;top:100%;left:50%;border:6px solid transparent;border-top-color:#fffbf1}
footer{bottom:14px;right:16px;padding:7px 12px;font-size:11px;border-radius:9px}a{color:inherit}
#save{font-size:12px;border:1px solid #cdbda8;width:100%}#min{float:right;font-size:19px;padding:1px 8px}#hint{position:fixed;bottom:18px;left:22px;color:white;font-size:12px;background:#292418b8;padding:8px 12px;border-radius:10px}#err{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:white;padding:14px;border-radius:10px}#err:empty{display:none}
@media(max-width:740px){aside{left:10px;top:10px;width:206px;padding:13px;max-height:calc(100dvh - 115px)}h1{font-size:28px}.tools{right:10px;top:auto;bottom:46px}footer{bottom:7px;right:10px;font-size:10px}#hint{display:none}nav button{font-size:12px;padding:7px}small{font-size:9px}#label{font-size:10px}}
</style><script type="importmap">MODULES</script></head>
<body><aside><button id="min" aria-label="Toggle panel">−</button><small>VILLAGE ATLAS &nbsp; / &nbsp; 3D</small><h1 id="title"></h1>
<div id="panel"><p id="stats"></p><hr><nav id="nav"></nav><hr><p id="note"></p><button id="save">↓ &nbsp; Save map data · JSON</button></div></aside>
<div class="tools"><button class="on">Day</button><button>Sunset</button><button>Night</button><button id="spin">↻ Orbit</button></div>
<div id="hint">Drag to rotate &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; Right-drag to pan</div>
<div id="label" hidden></div><footer><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> &nbsp;·&nbsp; Illustrative model</footer>
<div id="err">Preparing village…</div>
<script type="application/json" id="data">CITYDATA</script>
<script>window.onerror=()=>document.querySelector('#err').textContent='Unable to draw the 3D scene. Open in a modern browser with WebGL2 and hardware acceleration enabled.';</script>
<script type="module">
import * as T from 'three';
import {OrbitControls} from 'orbit';
import {mergeGeometries} from 'utils';
const $=q=>document.querySelector(q), c=JSON.parse($('#data').textContent),R=c.size/2;
$('#title').textContent=document.title=c.name;
$('#stats').textContent=c.size+' × '+c.size+' m  ·  '+c.buildings.length+' buildings';
$('#min').onclick=()=>{$('#panel').hidden=!$('#panel').hidden;$('#min').textContent=$('#panel').hidden?'+':'−'};
$('#save').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(c)],{type:'application/json'}));a.download=c.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
const scene=new T.Scene(),cam=new T.PerspectiveCamera(44,1,.35,6000),renderer=new T.WebGLRenderer({antialias:true});
renderer.clippingPlanes=[new T.Vector3(1,0,0),new T.Vector3(-1,0,0),new T.Vector3(0,0,1),new T.Vector3(0,0,-1)].map(n=>new T.Plane(n,R+.01));
let dirty=true;
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));document.body.append(renderer.domElement);
function resize(){dirty=true;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
resize();window.onresize=resize;
const ctrl=new OrbitControls(cam,renderer.domElement);
ctrl.addEventListener("change",()=>dirty=true);ctrl.maxPolarAngle=1.47;ctrl.minDistance=8;ctrl.maxDistance=R*3.8;ctrl.enableDamping=true;ctrl.autoRotateSpeed=.55;ctrl.screenSpacePanning=false;
const sun=new T.DirectionalLight(),sky=new T.HemisphereLight(0xfff7eb,0xb9a689,1.65);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.12;sun.shadow.bias=-.00012;
Object.assign(sun.shadow.camera,{left:-260,right:260,top:260,bottom:-260,near:1,far:1700});sun.shadow.camera.updateProjectionMatrix();scene.add(sun,sky);
let seed=857;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)],V=T.Vector3,mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}),batches=[];
const box=new T.BoxGeometry(),tile=new T.PlaneGeometry(),tree=new T.DodecahedronGeometry(1),groups=new Map();
function inst(g,x,y,z,sx,sy,sz,color,angle=0){
 if(!groups.has(g))groups.set(g,[]);
 groups.get(g).push([new T.Matrix4().makeRotationY(angle).scale(new V(sx,sy,sz)).setPosition(x,y,z),new T.Color(color)])
}
function add(g,col){
 if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');
 const colors=new Float32Array(g.attributes.position.count*3),color=new T.Color(col);
 for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);
 g.setAttribute('color',new T.BufferAttribute(colors,3));batches.push(g)
}
function shape(p){return new T.Shape(p.map(q=>new T.Vector2(...q)))}
function plate(p,y,col){add(new T.ShapeGeometry(shape(p)).rotateX(-Math.PI/2).translate(0,y,0),col)}
function inside(x,y,p){let yes=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[i],[d,e]=p[j];if((b>y)!=(e>y)&&x<(d-a)*(y-b)/(e-b)+a)yes=!yes}return yes}
inst(box,0,-6,0,c.size,12,c.size,0xb2b578);
const woods=[],towns=[];
for(let [p,k] of c.areas){
 const [height,color]={town:[.084,0xd7bf9f],water:[.16,0x429b9c],trees:[.06,0x799554],field:[.04,0xd1b453],park:[.09,0x8da967]}[k];
 plate(p,height,color);if(k==='trees')woods.push(p);if(k==='town')towns.push(p)
}
function plant(x,y){
 const h=3+rand()*5;
 inst(box,x,h*.36,-y,.34,h*.72,.34,0x68503a);
 inst(tree,x,h*.83,-y,h*.41,h*.54,h*.42,pick([0x59773a,0x789346,0x859942,0x406a49,0x68813a]),rand()*6)
}
for(let i=0;i<Math.round(c.size*c.size/83);i++){
 const x=(rand()-.5)*c.size,y=(rand()-.5)*c.size;
 if(woods.some(p=>inside(x,y,p))&&!towns.some(p=>inside(x,y,p)))plant(x,y)
}
for(const [p,w] of c.roads)for(let j=1;j<p.length;j++){
 const [a,b]=p[j-1],[d,e]=p[j],len=Math.hypot(d-a,e-b),angle=Math.atan2(e-b,d-a);
 if(!len)continue;
 inst(box,(a+d)/2,.101,-(b+e)/2,len+w*.32,.047,w,w<3?0xd5bf96:0xe5d7bd,angle)
}
// Batch the footprints, pitched roofs, overhangs and window details.
const windows=new T.PlaneGeometry();
for(const [p,h,basis,roof,id] of c.buildings){
 const wall=pick([0xad6045,0xb66c51,0xcb8666,0xd3ac83,0xd8b899,0xc77551,0xa8553f,0xc38e69]);
 const pitched=roof==='gabled'||(!roof&&rand()<.66);
 const top=pitched?pick([0x933e27,0x994c32,0xab5335,0x7c4532,0x835340]):pick([0xb5a898,0xd4c5ac,0xb7aea0]);
 let axis=0,longest=0;const floors=Math.min(12,Math.max(1,Math.round(h/3.1)));
 const area=p.reduce((s,[x,y],i)=>s+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0);
 for(let i=0;i<p.length;i++){
  const [x,y]=p[i],[a,b]=p[(i+1)%p.length],dx=a-x,dy=b-y,l=Math.hypot(dx,dy);
  if(l<.1)continue;
  const angle=Math.atan2(dy,dx),sign=area>0?1:-1;
  if(l>longest){axis=angle;longest=l}
  const n=Math.min(18,Math.floor(l/2.45));
  for(let j=0;j<n;j++)for(let k=0;k<floors;k++){
   const f=(j+.5)/n,xx=x+f*dx+sign*.045*dy/l,zz=-y-f*dy+sign*.045*dx/l;
   inst(windows,xx,h*(k+.51)/floors,zz,1.17,1.36,1,rand()<.28?0xb78650:0x412e29,angle);
  }
 }
 const geom=new T.ExtrudeGeometry(shape(p),{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2);
 add(geom,wall);
 // Roof ridge along longest edge, with a small eave on both sides.
 const u=Math.cos(axis),v=Math.sin(axis),xs=p.map(([x,y])=>x*u+y*v),ys=p.map(([x,y])=>y*u-x*v);
 const mid=a=>(Math.min(...a)+Math.max(...a))/2;
 const m=mid(xs),n=mid(ys),x=m*u-n*v,z=-m*v-n*u,L=Math.max(...xs)-Math.min(...xs),W=Math.max(...ys)-Math.min(...ys);
 if(!pitched||Math.abs(area)<1.38*L*W){plate(p,h+.04,top);continue}
 const rise=Math.min(W*.28,2.35),slope=Math.atan2(rise,W/2);
 for(let side of [-1,1]){
  const g=new T.BoxGeometry(L+.42,.18,Math.hypot(W/2,rise)+.45);
  g.rotateX(side*slope).translate(0,h+rise/2,side*W/4).rotateY(axis).translate(x,0,z);add(g,top)
 }
 const triangle=shape([[-W/2,0],[W/2,0],[0,rise]]);
 add(new T.ExtrudeGeometry(triangle,{bevelEnabled:false,depth:L}).translate(0,0,-L/2).rotateY(axis+Math.PI/2).translate(x,h,z),wall)
}
const temple=c.stops.find(s=>s[0]===4344434602);
if(temple){
 const [,x,y]=temple,z=-y,angle=.47;
 for(let i=0;i<3;i++)inst(box,x,i*.29+.145,z,9-i,.29,9-i,0x986044,angle);
 for(let i=0;i<3;i++){
  const w=6.4-1.48*i,base=.87+4.25*i;
  inst(box,x,base+1.67,z,w,3.34,w,0x90412b,angle);
  for(let j=0;j<4;j++){
   let a=j*Math.PI/2+angle;
   for(let k=-1;k<2;k++){
    const off=k*w*.315,d=w*.5+.04;
    inst(box,x+off*Math.cos(a)+d*Math.sin(a),base+1.42,z-off*Math.sin(a)+d*Math.cos(a),w*.21,2.4,.13,0x41231b,a)
   }
  }
  inst(box,x,base+3.09,z,w+2.66,.24,w+2.66,0x462318,angle);
  add(new T.CylinderGeometry((w-2)*.707,(w+2.95)*.707,1.66,4).rotateY(Math.PI/4+angle).translate(x,base+4,z),0x643a31);
  inst(box,x,base+3.22,z,w+2.96,.11,w+2.96,0xd29840,angle)
 }
 add(new T.ConeGeometry(.69,2.7,8).translate(x,15.65,z),0xe1a83c)
}
const merged=new T.Mesh(mergeGeometries(batches),mat);merged.castShadow=merged.receiveShadow=true;scene.add(merged);
let glow;
for(const [g,items] of groups){
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true});
 if(g===windows)glow=material;
 const mesh=new T.InstancedMesh(g,material,items.length);
 items.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color)});
 mesh.castShadow=g!==windows;mesh.receiveShadow=true;scene.add(mesh)
}
const buttons=[...document.querySelectorAll('.tools button')];
function light(i){dirty=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const [bg,sc,power,ambient,glowColor]=[[0xe3eee7,0xffecd3,2.25,1.74,0],[0xf8c398,0xffad6d,2.62,1.26,0x542507],[0x17263f,0x98baff,.69,.36,0xa65a17]][i];
 scene.background=new T.Color(bg);scene.fog=new T.FogExp2(bg,.00096);
 sun.color.setHex(sc);sun.intensity=power;sky.intensity=ambient;sun.position.set(-340,[520,175,410][i],220);
 if(glow)glow.emissive.setHex(glowColor);
 buttons.slice(0,3).forEach((b,j)=>b.classList.toggle('on',j===i))
}
buttons.slice(0,3).forEach((b,i)=>b.onclick=()=>light(i));light(0);
$('#spin').onclick=()=>{$('#spin').classList.toggle('on',ctrl.autoRotate=!ctrl.autoRotate)};
const estimates=c.buildings.filter(b=>b[2]==='estimate').length;
const overview='Flat terrain and stylized roofs. '+estimates+' buildings have assumed heights. Save the map data to inspect each footprint.';
const stops=[[0,0,0,'Overview',overview,Math.min(R*.90,367)],...c.stops],label=$('#label');
let flight=null,mark=null;
function jump(i,instant=false){
 const [id,x,y,name,note,d]=stops[i],target=new V(x,i===0?1:id===4344434602?6:1,-y);
 let end=target.clone().add(new V(.46,.75,1).normalize().multiplyScalar(d*(innerWidth<720?1.38:1)));
 if(id===4344434602)end=target.clone().add(new V(26,29,-39));
 if(!i&&innerWidth>=750) {target.x-=d*.122;end.x-=d*.122}
 $('#note').textContent=note;label.textContent=name;
 mark=i?new V(x,id===4344434602?19:5,-y):null;
 if(instant){ctrl.target.copy(target);cam.position.copy(end);ctrl.update()}
 else flight={t:performance.now(),from:cam.position.clone(),look:ctrl.target.clone(),target,end};
 [...$('#nav').children].forEach((b,j)=>b.classList.toggle('on',i===j))
}
stops.forEach((s,i)=>{const b=document.createElement('button'),num=document.createElement('span');num.textContent=String(i).padStart(2,'0');b.append(num,s[3]);b.onclick=()=>{jump(i);if(innerWidth<600)$('#min').click()};$('#nav').append(b)});
jump(0,true);ctrl.addEventListener('start',()=>flight=null);
function frame(now){
 if(flight){const a=flight,t=Math.min(1,(now-a.t)/1200),s=t*t*(3-2*t);cam.position.lerpVectors(a.from,a.end,s);ctrl.target.lerpVectors(a.look,a.target,s);cam.position.y+=Math.sin(t*Math.PI)*Math.min(120,a.from.distanceTo(a.end)*.27);if(t===1)flight=null}
 ctrl.update();if(dirty){renderer.render(scene,cam);dirty=false}
 label.hidden=true;
 if(mark&&!flight){const p=mark.clone().project(cam),x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2;
 if(Math.abs(p.z)<1&&x>0&&x<innerWidth&&y>0&&y<innerHeight){label.hidden=false;label.style.left=x+'px';label.style.top=y+'px'}}
 $('#err').textContent='';requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
</script></body></html>'''
if __name__=='__main__':main()
