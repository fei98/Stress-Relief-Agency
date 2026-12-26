"""Touch-driven end-to-end checks against the built game, using a fresh local profile."""
import argparse
import json
import math
from pathlib import Path
import time

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "game"/"levels.json").read_text(encoding="utf-8"))["levels"]
parser=argparse.ArgumentParser()
parser.add_argument("--continuity",action="store_true")
parser.add_argument("--levels", default="1-30")
parser.add_argument("--output", type=Path)
parser.add_argument("--url", default=(ROOT/'index.html').as_uri())
parser.add_argument("--width",type=int,default=414)
parser.add_argument("--height",type=int,default=820)
parser.add_argument("--point",action="store_true")
opts=parser.parse_args()
if opts.output:
    opts.output.mkdir(parents=True,exist_ok=True)
errors=[]
page=None
peer=None
def check(c,desc):
    if not c:
        raise AssertionError(desc)
def shot(name):
    if opts.output:
        page.screenshot(path=str(opts.output/(name+".png")),scale="css")
def saved():
    return page.evaluate("JSON.parse(localStorage.getItem('sra.logbook.v2'))")
def draft(n):
    return saved()["drafts"].get(str(n))
def wait(fn,arg=None,ms=5500):
    page.wait_for_function(fn,arg=arg,timeout=ms)
def event(op,x=0,y=0):
    if opts.point:
        if op=="Start":
            page.mouse.move(x,y)
            page.mouse.down()
        elif op=="Move":
            page.mouse.move(x,y)
        elif op=="End":
            page.mouse.up()
        return
    peer.send('Input.dispatchTouchEvent',{'type':'touch'+op,'touchPoints':[] if op in ('Cancel','End') else [{'x':float(x),'y':float(y),'id':0,'radiusX':4,'radiusY':4}]})
def track(pts,n=2):
    event('Start',*pts[0])
    for a,b in zip(pts,pts[1:]):
        for j in range(1,n+1):
            event('Move',*(a[t]+(b[t]-a[t])*j/n for t in (0,1)))
    event('End')
    page.wait_for_timeout(40)
def middle(sel,frame=None):
    b=(frame or page).locator(sel).bounding_box()
    return (b['x']+b['width']/2,b['y']+b['height']/2)
def real(pt):
    r=page.locator('#board').bounding_box()
    return r['x']+pt[0]*r['width']/720,r['y']+pt[1]*r['height']/810
def drag(a,b):
    track([real(a),real(b)],3)
def forceWait(n,k):
    wait("([id,k])=>{const a=JSON.parse(localStorage.getItem('sra.logbook.v2')).drafts[id];return a && a.k===k && !a.solved}",[n,k])
    page.wait_for_timeout(90)
def newLevel(n):
    expected=(draft(n) or {}).get('k',0)
    if not page.locator('#home').is_visible():page.locator('#back').click()
    page.locator('#all').click()
    page.locator('#sheet [data-order="'+str(n)+'"]').click()
    page.locator('[data-action=start]').click()
    forceWait(n,expected)
def prize(n):
    if n<=3:
        wait("n=>JSON.parse(localStorage.getItem('sra.logbook.v2')).drafts[n]?.embedded?.raw!=null",n,16000)
        page.wait_for_timeout(220)
    c=middle('#find')
    track([c,(c[0]+(76 if c[0]<opts.width/2 else -76),c[1])],6)
    check(draft(n)['found'],('not collected',n))
def nearestYellow():
    im=cv2.imdecode(np.frombuffer(page.screenshot(scale='css'),np.uint8),1)
    b,g,r=cv2.split(im)
    z=((r>241)&(g>153)&(g<236)&(b<93)).astype(np.uint8)
    h,w=z.shape
    z[:int(h*.23)]=0
    z[int(h*.87):]=0
    _,_,stats,cent=cv2.connectedComponentsWithStats(z)
    areas=[(round(cent[j,0]),round(cent[j,1]),int(stats[j,4])) for j in range(1,len(stats)) if stats[j,4]>min(90,.00034*w*h)]
    return [p[:2] for p in sorted(sorted(areas,key=lambda t:-t[2])[:2],key=lambda p:p[1])]
def cardXY():
    im=cv2.imdecode(np.frombuffer(page.screenshot(scale='css'),np.uint8),1)
    b,g,r=cv2.split(im)
    z=((r>185)&(g>173)&(b>142)).astype(np.uint8)
    poly=max(cv2.findContours(z,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0],key=cv2.contourArea)
    pts=cv2.approxPolyDP(poly,.026*cv2.arcLength(poly,True),True).reshape(-1,2)
    check(len(pts)==4,pts)
    pts=sorted(pts,key=lambda p:p[1])
    pts=sorted(pts[:2],key=lambda p:p[0])+sorted(pts[2:],key=lambda p:p[0])
    matrix=cv2.getPerspectiveTransform(np.float32([[0,0],[1,0],[0,1.2],[1,1.2]]),np.float32(pts))
    return lambda x,y:tuple(map(float,cv2.perspectiveTransform(np.float32([[[x,y]]]),matrix)[0,0]))
def openBox(single=False):
    for attempt in range(24):
        tips=nearestYellow()
        if len(tips)>=(1 if single else 2):break
        page.wait_for_timeout(200)
    check(len(tips)>=(1 if single else 2),('Grip was not rendered',tips))
    if not single:
        left,bottom=tips
        track([left,(opts.width-10,left[1])],8)
        page.wait_for_timeout(355)
    else:bottom=tips[0]
    track([bottom,(bottom[0],69)],9)
def embedded(n):
    frame=page.frames[1]
    wait("n=>JSON.parse(localStorage.getItem('sra.logbook.v2')).drafts[n]?.embedded?.raw!=null",n,16000)
    page.wait_for_timeout(490)
    shot('level-%02d-1'%n)
    if n<=2:openBox(n==1)
    if n==3:
        for attempt in range(16):
            try:
                pos=cardXY()
                break
            except (ValueError,AssertionError):
                page.wait_for_timeout(200)
        else:raise AssertionError("Card surface did not appear")
        track([pos(.24,.29),pos(1.03,.238)],9)
        track([pos(.80,.73),pos(-.03,.835)],9)
    if n==15:repair(frame)
def repair(frame):
    openBox()
    def state():
        return json.loads(draft(15)['embedded']['raw'])
    def localwait(k):
        wait("k=>JSON.parse(JSON.parse(localStorage.getItem('sra.logbook.v2')).drafts[15].embedded.raw).phase===k",k,8500)
        page.wait_for_timeout(390)
        shot('level-15-%d'%(k+1))
        coord=page.locator('#embed iframe').bounding_box()
        top,low=frame.evaluate("()=>[document.querySelector('header').getBoundingClientRect().bottom+Math.max(7,innerHeight*.017),document.querySelector('footer').getBoundingClientRect().top-Math.max(8,innerHeight*.015)]")
        w,h=coord['width'],coord['height']
        f=min(w*(.844 if k==1 else .875)/680,(low-top)*.933/855)
        if k==5:f=min(w*.929/680,(low-top)*.942/855)
        midy=(top+low)*.5-9*f
        if k==6 and w>h*1.62 and h<526:f*=1.013
        a=-.024 if k==1 else 0 if k==6 else -.014
        return lambda x,y:(coord['x']+w/2+f*((x-340)*math.cos(a)-(y-420)*math.sin(a)),coord['y']+midy+f*((x-340)*math.sin(a)+(y-420)*math.cos(a)))
    def put(i,xy):
        track([middle('#tools button[data-id="'+str(i)+'"]',frame),xy],6)
    tr=localwait(1)
    points=[]
    for j,y in enumerate([48,166,293,430,562,692,793]):points+=([(46,y),(635,y)] if j%2==0 else [(635,y),(46,y)])
    track([tr(*pt) for pt in points],3)
    frame.locator('#tools button[data-id="1"]').click()
    track([tr(*p) for p in [(124,191),(204,172),(472,341),(537,345),(356,344),(83,409),(316,546),(374,602),(521,744)]],4)
    tr=localwait(2)
    track([tr(588,630),tr(690,631)],6)
    frame.locator('#goBack').click()
    for i in [0,3,1,2]:
        if i==1:frame.locator('#tools button[data-id="1"]').click()
        x,y=[(76,79),(604,79),(76,760),(604,760)][i]
        track([tr(x+55*math.cos(math.radians(a)),y-55*math.sin(math.radians(a))) for a in range(0,251,17)],1)
    tr=localwait(3)
    for i,x,y in [(0,183,237),(2,348,429)]:
        track([tr(x,y),tr(x+175,y+128)],6)
        put(i,tr(x,y))
    tr=localwait(4)
    for i,p in enumerate([(129,448),(340,654),(341,416)]):put(i,tr(*p))
    tr=localwait(5)
    for a,b in [((101,244),(596,241)),((180,184),(597,160)),((497,299),(68,300))]:
        track([tr(*a),tr(*b)],7)
    tr=localwait(6)
    track([tr(88,787),tr(179,787)],6)
    for j,x in enumerate([110,237,171,110,237,110]):
        event('Start',*tr(x,633));event('End')
        wait("i=>{const a=JSON.parse(localStorage.getItem('sra.logbook.v2')).drafts[15];return !a||JSON.parse(a.embedded.raw).mini[0]>i}",j,7000)
def claim(n):
    page.locator('#sheet [data-action=retry]').wait_for(state='visible',timeout=7000)
    if n!=15:
        page.locator('[data-seal="'+CATALOG[n-1]['seal']+'"]').click()
    flags=saved()['entries'][str(n)]['stars']
    check(all(flags),('missing stars',n,flags))
    shot('won-%02d'%n)
    page.locator('#sheet [data-action=home]').click()
    check(not errors,errors)
    print('PASS',n,'all five goals',flush=True)
def play(n,k,name):
    s=draft(n)['s']
    mid=lambda i,count,y,span=560:(360+(i-(count-1)/2)*span/count,y)
    if name=='rub':
        pts=[]
        for j in range(5):
            row=196+j*100
            pts.extend([(80,row),(637,row)] if j%2==0 else [(637,row),(80,row)])
        track(list(map(real,pts)),3)
    elif name=='sort':
        for i,v in enumerate(s['cards']):
            drag((115+i*163,644),(204+v%2*310,177+v//2*198))
    elif name=='slice':
        for a in [s['parts'][0],sum(s['parts'][:2])]:
            x=63+a*594/s['total'];drag((x,280),(x,575))
    elif name=='mosaic':
        c=s['cols'];r=s['rows']
        for i,v in enumerate(s['order']):
            drag((360+(i%c-(c-1)*.5)*(235 if c==2 else 183),636+(i//c-(r-1)*.5)*(90 if r==3 else 132)),
                 (360+(v%c-(c-1)*.5)*555/c,272+(v//c-(r-1)*.5)*385/r))
    elif name in ['pipe','mirror','path']:
        size=s['n'];step=594/size
        at=lambda i:(360+((i%size)-(size-1)*.5)*step,396+((i//size)-(size-1)*.5)*step)
        if name=='path':
            track([real(at(i)) for i in s['route']],2)
        else:
            moves=s['solution']
            if n==13:moves=[moves[1],moves[0],moves[2]]
            for i,q in moves:
                x,y=at(i)
                if q==2: dx=step*1.15*(1 if x<360 else -1)
                else:dx=step*.39*(1 if q==1 else -1)
                drag((x,y),(x+dx,y))
    elif name=='balance':
        for j,v in enumerate(s['answer']):drag(mid(j,len(s['answer']),658,608),(360+v*92,350))
    elif name=='gear':
        size=590/(sum(s['gaps'])+s['left']+s['right'])
        for j,item in enumerate(s['answer']):
            x=65+(s['left']+sum(s['gaps'][:j+1]))*size
            drag(mid(item,len(s['answer']),627,572),(x,335))
    elif name=='dial':
        for j,span in s['answer']:
            x,y={2:[(212,408),(507,408)],3:[(360,260),(205,564),(515,564)],4:[(204,259),(516,259),(204,565),(516,565)]}[len(s['goal'])][j]
            drag((x,y),(x+41*span,y))
    elif name=='mix':
        for j,v in enumerate(s['goal']):
            x=160+200*j;drag((x,577),(x,589-60*v))
    elif name=='knot':
        at=lambda x,y:(54+x*612,78+y*612)
        for j,x,y in s['answer']:
            if draft(n).get('solved'):break
            drag(at(*s['points'][j]),at(x,y))
    elif name=='shadow':
        drag((128+s['lamp']*464,657),(128+s['needed']*464,657))
        for j,goal in enumerate(s['goal']):
            cur=draft(n)['s']['p'][j]
            if math.dist(cur,goal)<3:continue
            drag(cur,goal)
    elif name=='stars':
        for seq in [[0,1,2],[3,4,5]]:
            pts=[(76+568*s['bubbles'][i]['x'],66+568*s['bubbles'][i]['y']) for i in seq]
            pts.append((662,pts[-1][1]))
            track(list(map(real,pts)),4)
    else:raise AssertionError(name)
    current=draft(n)
    if current is not None and current['k']==k and not current['solved']:
        page.wait_for_timeout(170)
        current=draft(n)
        check(current is None or current['k']!=k or current['solved'],('Incomplete step',n,k,name))
def continuity(browser):
    """Exercise ordinary completion, alternative solutions and tab-safe storage."""
    global page,peer
    original=page
    # Leave a different commission in progress in a second tab.
    other=original.context.new_page()
    other.set_default_timeout(4000)
    other.goto(opts.url)
    page=other
    peer=other.context.new_cdp_session(other)
    newLevel(6)
    drag((157,658),(452,350))
    first=draft(6)['s']['pos']
    check(first[0]==1,first)
    page=original
    peer=original.context.new_cdp_session(original)
    newLevel(8)
    middle_cut=real((360,277))
    for _ in range(11):
        event("Start",*middle_cut)
        event("End")
    check(not draft(8)['s']['cuts'],'Tapping cut a block')
    # One miss and a solution reveal deliberately forfeit optional stars.
    page.locator('#hint').click()
    page.locator('[data-action=answer]').click()
    page.locator('#sheet .yellow[data-action=close]').click()
    drag((300,270),(300,588))
    play(8,0,'slice')
    page.locator('#sheet [data-action=next]').wait_for()
    check(saved()['entries']['8']['stars']==[False]*5,'Plain completion should work with no stars')
    page.locator('[data-action=next]').click()
    page.locator('[data-action=start]').click()
    forceWait(9,0)
    check(draft(6)['s']['pos']==first,'Other tab lost its draft')
    page.locator('#back').click()
    newLevel(8)
    prize(8)
    page.locator('#hint').click()
    page.locator('[data-action=answer]').click()
    page.locator('#sheet .yellow[data-action=close]').click()
    play(8,0,'slice')
    page.locator('#sheet [data-action=next]').wait_for()
    page.locator('#sheet [data-seal]:not([data-seal="火焰"])').first.click()
    check(not saved()['entries']['8']['stars'][4],'Wrong seal credited')
    page.locator('[data-seal="火焰"]').click()
    check(saved()['entries']['8']['stars']==[True,True,True,False,True],saved())
    page.locator('#sheet [data-action=retry]').click()
    forceWait(8,0)
    page.locator('#hint').click()
    page.locator('[data-action=answer]').click()
    page.locator('#sheet [data-action=reset]').click()
    forceWait(8,0)
    check(not draft(8)['assisted'],'Retry must clear help on this step')
    drag((299,270),(299,580))
    play(8,0,'slice')
    page.locator('#sheet [data-action=next]').wait_for()
    check(all(saved()['entries']['8']['stars']),'Stars did not merge across runs')
    page.locator('#sheet [data-action=home]').click()
    page=other
    peer=other.context.new_cdp_session(other)
    page.reload()
    page.locator('#resume').wait_for()
    check(all(saved()['entries']['8']['stars']),'Older tab overwrote a newer completion')
    newLevel(6)
    check(draft(6)['s']['pos']==first,'Reload lost first weight')
    drag((360,658),(84,350))
    drag((563,658),(544,350))
    page.locator('#sheet [data-action=next]').wait_for()
    page.locator('#sheet [data-action=home]').click()
    page=original
    peer=original.context.new_cdp_session(original)
    page.reload()
    page.locator('#resume').wait_for()
    check(saved()['entries']['6']['done'] and saved()['entries']['8']['done'],'Merged progress is incomplete')
    newLevel(5)
    play(5,0,'rub')
    forceWait(5,1)
    # This valid alternative to the sample path takes a shorter route.
    s=draft(5)['s']
    size=s['n']
    step=594/size
    at=lambda i:(360+((i%size)-(size-1)*.5)*step,396+((i//size)-(size-1)*.5)*step)
    track([real(at(i)) for i in [0,4,5]])
    original.reload()
    page.locator('#resume').wait_for()
    newLevel(5)
    forceWait(5,1)
    check(draft(5)['s']['line']==[0,4,5],'Partial route lost')
    track([real(at(i)) for i in [5,6,10,14,15]])
    page.locator('#sheet [data-action=next]').wait_for()
    check(saved()['entries']['5']['done'],'Alternate route rejected')
    check(not errors,errors)
    print('PASS zero-star progression, independent hint reset, cross-run awards, multi-tab merge, partial route and alternate path',flush=True)
def picks():
    for part in opts.levels.split(','):
        a,_,b=part.partition('-')
        yield from range(int(a),int(b or a)+1)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=p.chromium.executable_path)
    context=browser.new_context(viewport={'width':opts.width,'height':opts.height},has_touch=not opts.point,is_mobile=not opts.point,reduced_motion="reduce")
    page=context.new_page()
    peer=page.context.new_cdp_session(page)
    page.set_default_timeout(5500)
    page.on('pageerror',lambda ex:errors.append(str(ex)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.goto(opts.url,wait_until='load')
    n=0
    try:
        if opts.continuity:continuity(browser)
        for n in ([] if opts.continuity else picks()):
            newLevel(n)
            if n!=15:prize(n)
            if n in (1,2,3,15):embedded(n)
            else:
                for k,name in enumerate(CATALOG[n-1]['steps']):
                    forceWait(n,k)
                    shot('level-%02d-%d'%(n,k+1))
                    play(n,k,name.split('.')[0])
            claim(n)
        count=sum(sum(d['stars']) for d in saved()['entries'].values())
        print('TOTAL',count,'stars',flush=True)
        shot('total')
    except Exception:
        shot('fail')
        print('Failed:',n,'errors',errors,'body',page.locator('body').inner_text()[:550],flush=True)
        print('Draft:',str(draft(n))[:1300],flush=True)
        raise
    finally:browser.close()
