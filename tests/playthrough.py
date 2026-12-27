"""Touch-driven end-to-end checks against the built game, using a fresh local profile."""
import sys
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
parser.add_argument("--through", type=int, choices=range(1,len(CATALOG)+1), default=len(CATALOG))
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
    return page.evaluate("JSON.parse(localStorage.getItem('sra.logbook.v3'))")
def draft(n):
    return saved()["drafts"].get(str(n))
def wait(fn,arg=None,ms=15000):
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
    wait("([id,k])=>{const a=JSON.parse(localStorage.getItem('sra.logbook.v3')).drafts[id];return a && a.k===k && !a.solved}",[n,k])
    page.wait_for_timeout(90)
def newLevel(n):
    expected=(draft(n) or {}).get('k',0)
    if not page.locator('#home').is_visible():page.locator('#back').click()
    page.locator('#all').click()
    page.locator('#sheet [data-order="'+str(n)+'"]').click()
    page.locator('[data-action=start]').click()
    forceWait(n,expected)
def nearestYellow(total=2):
    im=cv2.imdecode(np.frombuffer(page.screenshot(scale='css'),np.uint8),1)
    b,g,r=cv2.split(im)
    z=((r>241)&(g>153)&(g<236)&(b<93)).astype(np.uint8)
    h,w=z.shape
    z[:int(h*(.13 if total==5 else .23))]=0
    z[int(h*.87):]=0
    _,_,stats,cent=cv2.connectedComponentsWithStats(z)
    areas=[(round(cent[j,0]),round(cent[j,1]),int(stats[j,4])) for j in range(1,len(stats)) if stats[j,4]>min(90,.00034*w*h)]
    return [p[:2] for p in sorted(sorted(areas,key=lambda t:-t[2])[:total],key=lambda p:p[1])]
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
def repair(frame):
    openBox()
    def state():
        return json.loads(draft(3)['embedded']['raw'])
    def localwait(k):
        wait("k=>JSON.parse(JSON.parse(localStorage.getItem('sra.logbook.v3')).drafts[3].embedded.raw).phase===k",k,8500)
        page.wait_for_timeout(390)
        shot('level-03-%d'%(k+1))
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
        wait("i=>{const a=JSON.parse(localStorage.getItem('sra.logbook.v3')).drafts[3];return !a||JSON.parse(a.embedded.raw).mini[0]>i}",j,7000)
def tap(x,y):
    point=real((x,y))
    event('Start',*point)
    event('End',*point)
    page.wait_for_timeout(80)

def trail(points,steps=8):
    track([real(pos) for pos in points],steps)

def pause_at_step(n,k):
    page.locator('#proceed').wait_for(state='visible',timeout=16000)
    check(draft(n)['k']==k and draft(n)['solved'],'Unexpected step change')
    page.wait_for_timeout(300)
    check(page.locator('#againStep').is_visible(),'No opportunity to repeat the step')

def resume(n):
    if opts.output:
        (opts.output/f"resume-{n:02}.json").write_text(json.dumps(saved(),ensure_ascii=False),encoding="utf8")
    page.reload()
    check(page.locator('#starCount').inner_text()==str(sum(sum(d['stars']) for d in saved()['entries'].values())),'Cannot read save after reload')
    page.locator('#resume').click()
    page.locator('[data-action=start]').click()
    page.wait_for_timeout(190)
    check(draft(n) is not None,'Missing progress after reload')
    if page.locator('#embed iframe').count():
        page.locator('#embed iframe[aria-busy="false"]').wait_for(timeout=25000)

def proceed(n,k):
    page.locator('#proceed').click()
    forceWait(n,k)

def fresh_parcel():
    page.locator('#embed iframe[aria-busy="false"]').wait_for(timeout=25000)
    wait("()=>JSON.parse(localStorage.getItem('sra.logbook.v3')).drafts[1]?.embedded?.raw!=null",ms=22000)
    for _ in range(36):
        tips=nearestYellow(5)
        if len(tips)==5:break
        page.wait_for_timeout(160)
    check(len(tips)==5,('The five grips did not appear',tips))
    return tips

def unpack():
    page.locator('#stockroom').wait_for()
    check(page.locator('#dispatch').is_hidden(),'Kitchen unlocked without opening parcels')
    shot('warehouse')
    page.locator('[data-bin="0"]').click()
    tips=fresh_parcel()
    shot('parcel')
    print('Tape grips',tips,flush=True)
    if opts.continuity:
        track([tips[4],(tips[4][0],70)],10)
        page.wait_for_timeout(180)
        closed=json.loads(draft(1)['embedded']['raw'])
        check(closed['tapes'][0][0]<.24 and not closed['cleared'],'The cross strips did not block the seam')
        page.locator('#reset').click()
        page.locator('[data-action=reset]').click()
        tips=fresh_parcel()
    for j,i in enumerate([2,0,3,1]):
        grip=tips[i]
        target=opts.width-9 if grip[0]<opts.width/2 else 9
        track([grip,(target,grip[1])],11)
        page.wait_for_timeout(160)
        raw=json.loads(draft(1)['embedded']['raw'])
        check(raw['tapes'][i+1][0]>=.985,('Unreleased strip',i,raw))
        if not j and opts.continuity:
            resume(1)
            page.wait_for_timeout(500)
            check(json.loads(draft(1)['embedded']['raw'])['tapes'][i+1][0]>=.985,'A peeled strip came back')
    track([tips[4],(tips[4][0],66)],13)
    pause_at_step(1,0)
    shot('open')
    if opts.continuity:
        saved_parcel=draft(1)
        page.locator('#againStep').click()
        page.wait_for_timeout(700)
        trial=fresh_parcel()
        check((trial[0][0]-opts.width/2)*(tips[0][0]-opts.width/2)<0,'The free round did not change the arrangement')
        track([trial[0],(8,trial[0][1])],9)
        check(draft(1)==saved_parcel,'Free play changed the accepted tape results')
        page.locator('#leaveLoop').click()
    else:page.locator('#proceed').click()
    page.locator('#stockroom').wait_for()
    from warehouse import open_crate
    for crate in (1,2):
        check(page.locator('#dispatch').is_hidden(),'Warehouse quota bypassed')
        page.locator(f'[data-bin="{crate}"]').click()
        page.locator('#embed iframe[aria-busy="false"]').wait_for()
        shot('box-'+str(crate))
        open_crate(page,crate,point=opts.point)
        pause_at_step(1,0)
        shot('inside-'+str(crate))
        page.locator('#proceed').click()
        page.locator('#stockroom').wait_for()
    shot('kitchen')
    page.locator('#dispatch').click()
    forceWait(1,1)
    shot('bowl')
    if opts.continuity:
        trail([(481,526),(278,324)])
        shot('partial')
        s=draft(1)['s']
        check(.2<s['p']<.95,'The paper did not release progressively')
        resume(1)
        check(s==draft(1)['s'],'The paper edge moved on reload')
        page.locator('#reset').click()
        page.locator('[data-action=reset]').click()
    trail([(481,526),(140,182)],14)
    pause_at_step(1,1)
    shot('bowl-win')
    if opts.continuity:
        resume(1)
        pause_at_step(1,1)
    proceed(1,2)
    shot('bottle')
    trail([(496,440),(151,440)],12)
    shot('bottle-seam')
    trail([(365,460),(655,460)],12)
    shot('bottle-pull')
    trail([(227,430),(581,430)],13)
    pause_at_step(1,2)
    shot('bottle-finished')
    page.locator('#proceed').click()

def additions():
    shot('jam')
    for i,shape in enumerate([[(111,150),(277,150)],[(111,354),(277,354)],
                              [(128,622),(194,550),(260,622)]]):
        tap(150+i*210,741)
        trail(shape,12)
    shot('filled')
    for y,match in [(150,369),(369,588),(588,150)]:
        trail([(526,y),(194,match)],10)
    pause_at_step(2,2)
    shot('cookies')
    if opts.continuity:
        resume(2)
        pause_at_step(2,2)
    proceed(2,3)
    shot('jelly')
    for j,(x,y) in enumerate([(219,190),(501,190),(360,417)]):
        trail([(x+79*math.cos(i*math.pi/12),y+79*math.sin(i*math.pi/12)) for i in range(26)],1)
        trail([(x,y),(151+209*j,658)],10)
        if not j and opts.continuity:
            before=draft(2)['s']
            resume(2)
            check(draft(2)['s']==before,'Jelly position was lost')
    pause_at_step(2,3)
    shot('puddings')
    page.locator('#previewTray').click()
    page.locator('#trayArt').wait_for()
    shot('tray-two')
    page.locator('[data-action=close]').last.click()

def tart():
    shot('wrap')
    for y in [208,338,468,598]:
        trail([(89,y),(631,y)],12)
    pause_at_step(2,0)
    shot('wrap-open')
    if opts.continuity:
        snap=draft(2)
        page.locator('#againStep').click()
        tap(128,208)
        trail([(89,208),(631,208),(631,338),(89,338),(89,468),(631,468),(631,598),(89,598)],9)
        pause_at_step(2,0)
        check(draft(2)==snap,'Extra bubbles affected the score')
    proceed(2,1)
    shot('lemon')
    for j in range(4):
        a=j*math.pi/3-math.pi/2
        trail([(360+156*math.cos(a),270+156*math.sin(a)),(360,270)])
        if j==1:
            shot('cup')
            if opts.continuity:
                before=draft(2)['s']
                resume(2)
                check(draft(2)['s']==before,'Juice was lost')
    pause_at_step(2,1)
    proceed(2,2)
    additions()
    proceed(2,4)
    shot('tart')
    trail([(360+185*math.sin(i*math.pi/30),407-185*math.cos(i*math.pi/30)) for i in range(62)],1)
    shot('rim')
    check(all(draft(2)['s']['rim']),'Incomplete rim')
    if opts.continuity:
        trail([(290,370),(410,430)])
        tap(404,740)
        check(not draft(2)['s']['art'],'Undo failed')
        tap(578,740)
        check(not draft(2)['solved'],'Unfinished tart served')
    trail([(360,378),(339,351),(308,345),(279,361),(272,388),(288,422),(360,490)],5)
    tap(251,740)
    trail([(360,378),(381,351),(412,345),(441,361),(448,388),(432,422),(360,490)],5)
    if opts.continuity:
        before=draft(2)['s']
        resume(2)
        check(draft(2)['s']==before,'Tart decorations changed')
    shot('heart')
    tap(578,740)

def cartridges():
    shot('contacts')
    for x in [128,248]:trail([(x,336),(x,456)],10)
    trail([(549,362),(654,490)])
    for x in [190,530]:trail([(x,213),(360,574)])
    pause_at_step(3,1)
    proceed(3,2)
    shot('buttons')
    tap(550,496)
    tap(456,555)
    for a,b in [((550,496),(577,744)),((456,555),(423,744)),((550,496),(664,496)),((456,555),(456,448)),
                ((577,744),(550,496)),((423,744),(456,555))]:
        trail([a,b],10)
    tap(550,496)
    tap(456,555)
    pause_at_step(3,2)
    proceed(3,3)
    shot('arcade')
    trail([(146,734),(360,62)],12)
    for length in [82,157,236]:
        trail([(534,478),(534-length,478)],10)
        page.wait_for_timeout(350)
    shot('pearls')
    if opts.continuity:
        resume(3)
        forceWait(3,3)
    trail([(352,734),(360,62)],12)
    tap(534,478)
    for end in [107,486]:
        trail([(233,516),(end,516)],10)
        tap(534,478)
    shot('birds')
    tap(580,735)

def collection_level(n):
    from replay_rain_ice import rain,ice
    from replay_soap_wax import soap,wax
    from replay_yarn_clay import yarn,clay
    from replay_glass import glass
    play={4:rain,5:soap,6:ice,7:yarn,8:wax,9:clay,10:glass}[n]
    check(page.locator('#deliver').is_hidden(),('Unexpected early delivery',n))
    shot(f"order-{n:02}")
    play(sys.modules[__name__])
    page.locator('#deliver').wait_for(timeout=5000)
    check(len(page.locator('#batchSlots .full').all())==CATALOG[n-1]['batch']['total'],('Incomplete batch',n))
    shot(f"done-{n:02}")
    if opts.continuity:
        old=draft(n)['s']
        resume(n)
        check(draft(n)['s']==old,('Reload changed the finished works',n))
        page.locator('#deliver').wait_for()
    page.locator('#deliver').click()

def claim(n):
    page.locator('#sheet [data-action=retry]').wait_for(state='visible',timeout=11000)
    flags=saved()['entries'][str(n)]['stars']
    check(all(flags),('Missing stars',n,flags))
    shot('won-%02d'%n)
    page.locator('#sheet [data-action=home]').click()
    check(not errors,errors)
    print('PASS',n,'all five goals',flush=True)

def revisit():
    first=saved()
    page.locator('#all').click()
    page.locator('#sheet [data-order="3"]').click()
    page.locator('#sheet [data-action=cards]').wait_for()
    shot('revisit')
    page.locator('[data-action=cards]').click()
    forceWait(3,3)
    check(draft(3)['s']['rounds']==first['entries']['3']['art']['rounds'],'Card records disappeared')
    trail([(352,734),(360,62)],12)
    tap(534,478)
    shot_record=draft(3)['s']
    check(shot_record['mask'][1] in (1,2,4),'No picture taken after inserting the card')
    resume(3)
    forceWait(3,3)
    check(draft(3)['s']==shot_record,'Camera position or the captured bird changed on reload')
    tap(580,735)
    claim(3)
    page.locator('#orders [data-order="2"]').click()
    page.locator('[data-action=extra]').click()
    forceWait(2,2)
    additions()
    page.locator('#proceed').click()
    claim(2)
    check(saved()['entries']['2']['art']==first['entries']['2']['art'],'Adding dishes replaced the tart')
    check(saved()['stock']==first['stock'],'An extra visit changed the warehouse')
    print('PASS post-delivery visits, card scores, saved gestures and original icing',flush=True)

def locked(n):
    check(page.locator(f'#orders [data-order="{n}"]').is_disabled(),('Open order',n))
    for trigger in ['#all','#album']:
        page.locator(trigger).click()
        item=page.locator(f'#sheet [data-order="{n}"]')
        check(item.is_disabled(),('Unexpected shortcut',trigger,n))
        item.dispatch_event('click')
        check(not page.locator('[data-action=start]').count(),'Locked briefing')
        page.locator('#sheet [data-action=close]').click()

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=p.chromium.executable_path)
    context=browser.new_context(viewport={'width':opts.width,'height':opts.height},has_touch=not opts.point,is_mobile=not opts.point,reduced_motion="reduce")
    page=context.new_page()
    peer=page.context.new_cdp_session(page)
    page.set_default_timeout(15000)
    page.on('pageerror',lambda ex:errors.append(str(ex)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
    page.goto(opts.url,wait_until='load')
    n=0
    try:
        shot('home')
        locked(2)
        locked(3)
        for n in range(1, opts.through+1):
            newLevel(n)
            if n==1:unpack()
            elif n==2:tart()
            elif n==3:
                wait("()=>JSON.parse(localStorage.getItem('sra.logbook.v3')).drafts[3]?.embedded?.raw!=null",ms=20000)
                page.wait_for_timeout(500)
                shot("repair")
                repair(page.frames[1])
                pause_at_step(3,0)
                shot('console-complete')
                if opts.continuity:
                    before=draft(3)
                    page.locator('#againStep').click()
                    page.locator('#embed iframe[aria-busy="false"]').wait_for(timeout=22000)
                    shot('console-practice')
                    check(draft(3)==before,'Replaying the handheld affected the repair')
                    page.locator('#leaveLoop').click()
                    forceWait(3,1)
                else:proceed(3,1)
                cartridges()
            elif 4<=n<=10:collection_level(n)
            else:raise AssertionError('Add a playthrough for this order')
            claim(n)
            if n==3:
                check(saved()['entries']['3']['art']['mask']==[7,7],'Missing cartridge records')
            if n==1:locked(3)
            if n==2:
                e=saved()['entries']['2']
                check(e['art']['served'] and len(e['art']['art'])==2,'Missing artwork')
                page.reload()
                page.locator('#album').click()
                page.locator('#sheet canvas[data-art="2"]').wait_for()
                shot('album')
                page.locator('#sheet [data-action=close]').click()
        if opts.through==10:
            page.locator('#album').click()
            page.locator('[data-view="10"]').wait_for()
            check(page.locator('[data-view]').count()==9,'Gallery is missing works')
            shot('combined-album')
            page.locator('[data-view="10"]').click()
            page.locator('.artPrint canvas').wait_for()
            shot('glass-gallery')
            page.locator('#sheet .dHead [data-action=close]').click()
            page.locator('#sheet .dHead [data-action=close]').click()
        if opts.continuity and opts.through>=3:revisit()
        count=sum(sum(d['stars']) for d in saved()['entries'].values())
        print('TOTAL',count,'stars',flush=True)
        shot('total')
    except Exception:
        shot('fail')
        print('Failed:',n,'errors',errors,'body',page.locator('body').inner_text()[:550],flush=True)
        print('Document',page.url[:120],flush=True)
        if page.url==opts.url:print('Draft:',str(draft(n))[:1300],flush=True)
        raise
    finally:browser.close()
