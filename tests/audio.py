"""Render the shipped effects through Web Audio without opening a speaker device."""
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SOURCE = (ROOT / "game" / "audio.js").read_text(encoding="utf8")
URL = "https://meter.invalid/index.html"

# Same 48 kHz, 100 ms RMS window as the original mix, in dBFS.
BASELINE = {
    "snap": -35.2, "move": -41, "pop": -43.4, "tick": -50.7,
    "collect": -39.8, "spark": -42.2, "peel": -33.6,
}
CUES = [*BASELINE, "wrong", "glass", "squeeze", "drip", "cream",
        "rain", "wipe", "shave", "cut", "crack", "chime", "thread", "reel",
        "pour", "flame", "wheel", "glaze", "glide"]

HARNESS = """
const $ = id => document.getElementById(id), icon = s => s, db = {sound:true};
const changes = [];
function send(name) { changes.push([name,db.sound]); }
function persist() { changes.push(['save',db.sound]); }
const context = new OfflineAudioContext(1, Math.ceil(sampleRate * .85), sampleRate);
let background = false;
Object.defineProperty(document,'hidden',{get:()=>background});
// Only the device-facing interface differs. All graph nodes and timing are native.
window.AudioContext = function() {
  return new Proxy(context,{get(target,prop) {
    if (prop === 'state') return 'running';
    const value = target[prop];
    return typeof value === 'function' ? value.bind(target) : value;
  }});
};
Math.random = () => .5;
function trigger(op) {
  if (op === 'peel') peelSound(1,.2);
  else if (op === 'stack') cues.forEach(trigger);
  else if (op === 'release') peelSound(0);
  else if (op === 'stop') stopPeelAudio();
  else if (op === 'mute') setEffectVolume(0);
  else if (op === 'toggle') $('sound').click();
  else if (op === 'hide' || op === 'show') {
    background = op === 'hide';
    document.dispatchEvent(new Event('visibilitychange'));
  } else beep(op);
}
function meter(samples) {
  let peak = 0, energy = 0, upper = 0, smoothed = 0;
  const alpha = 1 - Math.exp(-2 * Math.PI * 700 / sampleRate);
  for (const x of samples) {
    if (!Number.isFinite(x)) throw Error('Non-finite sample');
    smoothed += alpha * (x - smoothed);
    upper += (x-smoothed)**2;
    energy += x*x;
    peak = Math.max(peak,Math.abs(x));
  }
  const dbFS = power => 10 * Math.log10(Math.max(1e-16,power / samples.length));
  return {peak, rms:dbFS(energy), upper:dbFS(upper)};
}
async function render(sequence) {
  soundLabel();
  unlockAudio();
  const waits = [];
  for (const [time,op] of sequence) {
    if (!time) trigger(op);
    else waits.push([context.suspend(time),op]);
  }
  const rendering = context.startRendering();
  for (const [wait,op] of waits) {
    await wait;
    trigger(op);
    await context.resume();
  }
  const samples = (await rendering).getChannelData(0);
  const range = (start,end) => meter(samples.subarray(Math.round(start*sampleRate),Math.round(end*sampleRate)));
  return {total:meter(samples), first:range(0,.1), quiet:range(.09,.18),
    second:range(.21,.31), tail:range(.72,.84), volume:getEffectVolume(), sound:db.sound};
}
"""


def prepare(page, rate=48000, volume=82):
    page.goto(URL)
    if volume is not None:
        page.evaluate("""value => {
          localStorage.clear();
          if (value !== 82) localStorage.setItem('sra.device.volume',String(value));
        }""", volume)
    page.evaluate("([rate,all])=>{window.sampleRate=rate; window.cues=all}", [rate, CUES])
    page.add_script_tag(content=HARNESS + "\n" + SOURCE)


def measure(page, sequence, rate=48000, volume=82):
    prepare(page, rate, volume)
    result = page.evaluate("steps => render(steps)", sequence)
    assert result["total"]["peak"] < .885, result
    assert result["tail"]["peak"] < 1e-5, result
    return result


def check_cues(page):
    print("Effect     100 ms RMS   >700 Hz RMS  Peak       Delta (dB)")
    for name in CUES:
        result = measure(page, [[0, name]])
        level, upper = result["first"]["rms"], result["first"]["upper"]
        assert result["volume"] == 82 and -26 < level < -14, (name, result)
        assert upper > -31, (name, result)
        delta = ""
        if name in BASELINE:
            assert level - BASELINE[name] > 9, (name, result)
            delta = f"{level-BASELINE[name]:+.1f}"
        print(f"{name:10} {level:7.1f}      {upper:7.1f}     {result['total']['peak']:.3f}      {delta}")
    for rate in (24000, 44100, 48000, 96000):
        burst = [[t, "stack"] for t in (0, .016, .04, .09, .13, .15, .21, .28)]
        result = measure(page, burst, rate=rate, volume=100)
        assert .72 < result["total"]["peak"] < .885, result
        print(f"PASS {rate} Hz overlapping effects at 100%, peak {result['total']['peak']:.4f}")


def check_controls(page):
    volumes = [0, 25, 50, 82, 100]
    levels = [measure(page, [[0, "snap"]], volume=v)["first"]["rms"] for v in volumes]
    assert levels[0] < -130 and all(b > a for a, b in zip(levels, levels[1:])), levels
    prepare(page)
    page.evaluate("()=>{setEffectVolume(71,true); $('sound').click()}")
    assert page.evaluate("[getEffectVolume(),db.sound,$('sound').ariaPressed]") == [71, False, "false"]
    assert page.evaluate("changes") == [["sound", False], ["save", False]]
    page.evaluate("()=>{$('sound').click();setEffectVolume(0)}")
    assert page.evaluate("[getEffectVolume(),db.sound]") == [0, False]
    prepare(page, volume=None)
    page.evaluate("()=>{soundLabel();$('sound').click()}")
    assert page.evaluate("[getEffectVolume(),db.sound,$('sound').ariaPressed]") == [71, True, "true"]
    page.evaluate("()=>{for(let n=71;n>=0;n--) setEffectVolume(n); $('sound').click()}")
    assert page.evaluate("getEffectVolume()") >= 35
    print("PASS gain curve, mute, persisted level and single-tap restore")


def check_release(page):
    for event in ("hide", "mute", "release", "stop"):
        sequence = [[0, "peel"], [.016, "peel"], [.033, event]]
        if event in ("hide", "mute"):
            sequence.extend([[.068, "stack"], [.2, "show" if event == "hide" else "toggle"], [.22, "snap"]])
        result = measure(page, sequence)
        assert result["first"]["rms"] > -33 and result["quiet"]["rms"] < -95, (event, result)
        if event in ("hide", "mute"):
            assert result["second"]["rms"] > -26, result
    fade = measure(page, [[0, "peel"]])
    assert fade["second"]["peak"] < 1e-5, fade
    sustained = measure(page, [[.02 * n, "peel"] for n in range(19)])
    assert -26 < sustained["second"]["rms"] < -12, sustained
    cream = measure(page, [[.105 * n, "cream"] for n in range(5)])
    assert -26 < cream["second"]["rms"] < -14, cream
    assert abs(cream["second"]["rms"] - cream["quiet"]["rms"]) < 4, cream
    print("PASS continuous peeling and piping, automatic fade, release, mute and background/foreground")


def check_settings(browser):
    page = browser.new_page(viewport={"width": 393, "height": 844}, is_mobile=True, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(5000)
    # Exercise real controls but render the preview into memory, never a speaker.
    page.add_init_script("""{
      window.AudioContext = function() {
        const ctx = window.testPreview = new OfflineAudioContext(1, 24000, 48000);
        return new Proxy(ctx, {get(target,prop) {
          if (prop === 'state' && target.state !== 'closed') return 'running';
          const value = target[prop];
          return typeof value === 'function' ? value.bind(target) : value;
        }});
      };
    }""")
    page.goto((ROOT / "index.html").as_uri())
    page.locator("#settings").tap()
    slider = page.locator("#volume")

    def expect(value, enabled):
        expected = str(enabled).lower()
        assert slider.input_value() == str(value)
        assert page.locator("#volumeText").inner_text() == f"{value}%"
        assert page.locator("[data-center=sound]").get_attribute("aria-checked") == expected
        assert page.locator("#sound").get_attribute("aria-pressed") == expected

    expect(82, True)
    slider.press("End")
    expect(100, True)
    peak = page.evaluate("""async () => {
      const preview = await testPreview.startRendering();
      return Math.max(...preview.getChannelData(0).map(Math.abs));
    }""")
    assert .2 < peak < .885, peak
    slider.press("Home")
    expect(0, False)
    page.locator("[data-center=sound]").tap()
    expect(100, True)
    page.locator("[data-center=sound]").tap()
    expect(100, False)
    page.reload()
    page.locator("#settings").tap()
    expect(100, False)
    page.locator("[data-center=sound]").tap()
    expect(100, True)
    assert not errors, errors
    page.close()
    print("PASS mobile settings controls, audible preview, mute sync and reload")


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=p.chromium.executable_path)
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route(URL, lambda route: route.fulfill(content_type="text/html", body='<button id="sound"></button>'))
    check_cues(page)
    check_controls(page)
    check_release(page)
    check_settings(browser)
    assert not errors, errors
    browser.close()
