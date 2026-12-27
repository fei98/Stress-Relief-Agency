"""Verify the shipped browser UI using an isolated local page and a test-only native port."""
import argparse
import json
from pathlib import Path
import tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WEB_PAGE = (ROOT / "index.html").as_uri()
APP = "https://appassets.androidplatform.net/index.html"
KEY = "sra.logbook.v3"
OLD_KEY = "sra.logbook.v2"
parser = argparse.ArgumentParser()
parser.add_argument("--output", type=Path)
opts = parser.parse_args()

BRIDGE = """() => {
  window.requests = [];
  const port = new MessageChannel();
  window.player = 'a'.repeat(64);
  window.archive = {};
  window.failAction = '';
  port.port1.onmessage = (e) => {
    const {id, action, payload} = JSON.parse(e.data);
    window.requests.push(action);
    const send = (status, body={}) => port.port1.postMessage(JSON.stringify({id,status,body}));
    if(action === window.failAction){
      window.failAction='';
      send(503);
      return;
    }
    if(action === 'capabilities')send(200,{android:true,configured:true,files:true,version:'0.2.0'});
    else if(action === 'login')send(payload.consent === true?200:499,{player});
    else if(action === 'logout')send(200);
    else if(payload.player !== player)send(401);
    else if(action === 'read')send(200,archive[player]||{revision:0,at:0,fingerprint:'',state:null});
    else if(action === 'write'){
      const saved=archive[player]||{revision:0,fingerprint:''};
      if(payload.revision!==saved.revision || payload.fingerprint!==saved.fingerprint)return send(409);
      const revision=saved.revision+1;
      const head={revision,at:Date.now(),fingerprint:String(revision).padStart(64,'0')};
      archive[player]={...head,state:payload.state};
      send(200,head);
    }else send(500)
  };
  window.dispatchEvent(new MessageEvent('message',{data:'sra-bridge-v1',ports:[port.port2]}));
}"""


def capture(page, name):
    if opts.output:
        opts.output.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(opts.output / (name + '.png')), scale='css')


def fixture(browser, phone=False):
    page = browser.new_page(viewport={'width':393,'height':844}, has_touch=True,
                            is_mobile=True, reduced_motion='reduce', accept_downloads=True)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    if phone:
        page.route(APP,lambda route:route.fulfill(path=str(ROOT / 'index.html'), content_type='text/html'))
    page.goto(APP if phone else WEB_PAGE)
    page.locator('#profile').wait_for()
    return page,errors


def click(page, name):
    page.locator(f'[data-center="{name}"]').click()


def select_file(page, source):
    with page.expect_file_chooser() as chooser:
        click(page,'import')
    chooser.value.set_files(source)


def edit(page,name,avatar):
    click(page,'edit')
    page.locator('#playerName').fill(name)
    page.locator(f'[data-avatar="{avatar}"]').click()
    click(page,'saveName')


def check_local(browser, folder):
    page,errors=fixture(browser)
    old={'v':2,'entries':{'5':{'stars':[True,True,False,False,False],'plays':1,'done':True}},
         'drafts':{},'last':5,'chapter':0,'sound':False}
    page.evaluate('([key, data])=>localStorage.setItem(key,JSON.stringify(data))',[OLD_KEY,old])
    page.evaluate("k=>localStorage.removeItem(k)",KEY)
    page.reload()
    assert page.locator('#starCount').inner_text()=='0'
    assert page.locator('#orders [data-order="2"]').is_disabled()
    assert page.evaluate("k=>JSON.parse(localStorage.getItem(k))",OLD_KEY)==old
    assert page.locator('#sound').get_attribute('aria-pressed')=='false'
    page.locator('#profile').click()
    edit(page,'云帆旅人',1)
    capture(page,'local-profile')
    click(page,'settings')
    click(page,'motion')
    capture(page,'settings')
    click(page,'files')
    legacy=folder/'legacy-traveler.json'
    with page.expect_download() as event:
        click(page,'original')
    event.value.save_as(legacy)
    assert json.loads(legacy.read_text(encoding='utf8'))['progress']==old
    select_file(page,legacy)
    page.get_by_text('这是旧版 30 关的备份',exact=False).wait_for()
    assert page.locator('[data-center=apply]').count()==0
    backup=folder/'web-traveler.json'
    with page.expect_download() as event:
        click(page,'export')
    event.value.save_as(backup)
    data=json.loads(backup.read_text(encoding='utf8'))
    assert data['profile']['name']=='云帆旅人' and data['profile']['avatar']==1
    assert data['progress']['entries']=={} and data['progress']['v']==3
    assert not any(key in data for key in ['player','account','sync'])
    click(page,'profile')
    edit(page,'海风小屋',4)
    click(page,'files')
    select_file(page, backup)
    page.locator('[data-center=apply]').wait_for()
    capture(page,'backup-preview')
    click(page,'files')
    assert '海风小屋' in page.locator('#sheet').inner_text()
    select_file(page, backup)
    click(page,'apply')
    assert '云帆旅人' in page.locator('#sheet').inner_text()
    click(page,'rollback')
    click(page,'apply')
    assert '海风小屋' in page.locator('#sheet').inner_text()
    before=page.evaluate('k=>localStorage.getItem(k)',KEY)
    select_file(page, {'name':'bad.json','mimeType':'application/json',
        'buffer':json.dumps({'format':'another-game','version':1,'progress':old}).encode()})
    page.get_by_text('存档损坏', exact=False).wait_for()
    assert page.evaluate('k=>localStorage.getItem(k)',KEY)==before
    page.reload()
    page.locator('#settings').click()
    assert page.locator('[data-center=motion]').get_attribute('aria-checked')=='false'
    assert not errors,errors
    page.close()
    print('PASS migration, export, preview, cancel, restore, rollback and invalid-file handling')

    page,errors=fixture(browser)
    page.evaluate("""([key,raw])=>{
      localStorage.setItem(key+'.previous',localStorage.getItem(key));
      localStorage.setItem(key,raw);
    }""",[KEY,'{invalid-archive'])
    old_point=page.evaluate('k=>localStorage.getItem(k+".previous")',KEY)
    page.reload()
    page.locator('#settings').click()
    click(page,'files')
    select_file(page,backup)
    click(page,'apply')
    assert page.evaluate('k=>localStorage.getItem(k+".damaged")',KEY)=='{invalid-archive'
    assert page.evaluate('k=>localStorage.getItem(k+".previous")',KEY)==old_point
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).profile.name',KEY)=='云帆旅人'
    assert not errors,errors
    page.close()
    print('PASS recover an unreadable local slot without replacing the previous valid point')


def check_accounts(browser):
    page,errors=fixture(browser,True)
    page.evaluate(BRIDGE)
    page.locator('#profile').click()
    page.locator('[data-center=consent]').wait_for()
    edit(page,'GuestOne',1)
    capture(page,'configured-profile')
    click(page,'consent')
    capture(page,'consent')
    assert page.evaluate('requests')==['capabilities']
    click(page,'profile')
    click(page,'consent')
    click(page,'login')
    page.locator('[data-center=local]').wait_for()
    capture(page,'first-binding')
    assert 'write' not in page.evaluate('requests')
    click(page,'local')
    page.locator('[data-center=sync]').wait_for()
    assert page.evaluate('archive[player].revision')==1
    edit(page,'PlayerA',2)
    page.wait_for_function('archive[player].revision===2')
    assert page.evaluate('archive[player].state.profile.name')=='PlayerA'
    assert page.evaluate('k=>JSON.parse(localStorage.getItem(k)).profile.name',KEY)=='GuestOne'
    page.evaluate("""()=>{const f=archive[player];f.revision++;f.fingerprint='b'.repeat(64);
         f.state.profile.name='OtherDevice'; f.state.savedAt=Date.now()}""")
    click(page,'sync')
    page.locator('[data-center=cloud]').wait_for()
    capture(page,'cloud-choice')
    click(page,'local')
    capture(page,'double-confirm')
    assert page.evaluate('archive[player].state.profile.name')=='OtherDevice'
    click(page,'compare')
    click(page,'cloud')
    page.locator('[data-center=sync]').wait_for()
    assert 'OtherDevice' in page.locator('.who').inner_text()
    page.evaluate("window.failAction='write'")
    edit(page,'Offline',3)
    click(page,'sync')
    page.locator('[data-center=logout]').wait_for()
    assert '待上传' in page.locator('.cloudPanel').inner_text()
    click(page,'logout')
    click(page,'signOut')
    page.locator('[data-center=consent]').wait_for()
    assert 'GuestOne' in page.locator('.who').inner_text()
    page.evaluate("window.player='b'.repeat(64)")
    click(page,'consent')
    click(page,'login')
    page.locator('[data-center=local]').wait_for()
    assert 'Offline' not in page.locator('#inner').inner_text()
    click(page,'cancelChoice')
    page.locator('[data-center=consent]').wait_for()
    page.evaluate("window.player='a'.repeat(64)")
    click(page,'consent')
    click(page,'login')
    page.locator('[data-center=sync]').wait_for()
    assert page.evaluate('archive[player].state.profile.name')=='Offline'
    page.reload()
    page.locator('#profile').click()
    assert 'GuestOne' in page.locator('.who').inner_text()
    assert not errors,errors
    page.close()
    print('PASS native port contract, consent, binding, conflict, logout, account isolation and pending upload')


with sync_playwright() as playwright:
    browser=playwright.chromium.launch(executable_path=playwright.chromium.executable_path)
    try:
        with tempfile.TemporaryDirectory() as folder:
            check_local(browser,opts.output or Path(folder))
        check_accounts(browser)
    finally:
        browser.close()
