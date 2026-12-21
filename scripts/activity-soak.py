"""Sustained production-UI animation + monthly simulation benchmark.

From repository root:
  node_modules/.bin/esbuild scripts/stress-fixture.ts --bundle --platform=node --outfile=/tmp/rw-fixture.cjs
  node /tmp/rw-fixture.cjs > /tmp/rw-dense.json
  npm run build && npm run preview -- --host 127.0.0.1
  python scripts/activity-soak.py /tmp/rw-dense.json [--seconds 300 --fast-seconds 120 --off-seconds 60]

Requires Python Playwright with Chromium installed (or CHROMIUM executable).
The fixture is imported through the game's actual file picker. No game hooks,
virtual time, or fake canvas; the probes measure real browser frame cadence,
50 ms timer callbacks that advance the date, and overlay paints. Desktop-only.
"""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('fixture', type=Path)
p.add_argument('--url', default='http://127.0.0.1:4173/')
p.add_argument('--seconds', type=int, default=300)
p.add_argument('--fast-seconds', type=int, default=120)
p.add_argument('--off-seconds', type=int, default=60)
p.add_argument('--output', type=Path)
a = p.parse_args()

PROBES = r"""(() => {
  let current = null;
  const getDate = () => document.querySelector('#date')?.textContent;
  const nativeInterval = window.setInterval;
  window.setInterval = function(fn, delay, ...args) {
    if (delay !== 50 || typeof fn !== 'function') return nativeInterval(fn, delay, ...args);
    return nativeInterval(function(...cbArgs) {
      const m = current;
      const before = m && getDate();
      const t = performance.now();
      fn.apply(this, cbArgs);
      if (m && before !== getDate()) {
        m.ticks.push(performance.now() - t);
        m.tickPending = true; m.paintPending = true;
        if (/^(Jan|Jul) /.test(getDate())) m.saveTicks.push(m.ticks.at(-1));
      }
    }, delay, ...args);
  };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function(fn) {
    return raf(now => {
      const m = current, start = performance.now();
      fn(now);
      if (m) {
        const ms = performance.now()-start;
        m.appRaf.push(ms);
        if (m.paintPending) {m.tickPaint.push(ms); m.paintPending=false;}
      }
    });
  };
  const clear = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function(x,y,w,h) {
    if (current && this.canvas.id === 'activity' && x === 0 && y === 0 && w === this.canvas.width && h === this.canvas.height) current.paints++;
    return clear.call(this,x,y,w,h);
  };
  let observer;
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    observer = new PerformanceObserver(list => {
      if (current) for (const e of list.getEntries()) if(e.startTime >= current.start) current.long.push(e.duration);
    });
    observer.observe({type:'longtask'});
  }
  const percentile = (arr,p) => arr.length ? +[...arr].sort((a,b)=>a-b)[Math.ceil(arr.length*p)-1].toFixed(2) : null;
  const summary = arr => ({p50:percentile(arr,.50),p95:percentile(arr,.95),p99:percentile(arr,.99),max:arr.length?+Math.max(...arr).toFixed(2):null});
  window.soak = {
    start() {
      const m = current = {start:performance.now(),date:getDate(),frames:[],tickFrames:[],ticks:[],saveTicks:[],appRaf:[],tickPaint:[],long:[],paints:0,tickPending:false,paintPending:false};
      let prev;
      function frame(now) {
        if (current !== m) return;
        if (prev !== undefined) {
          const dt = now-prev;
          m.frames.push(dt);
          if (m.tickPending) m.tickFrames.push(dt);
        }
        prev=now; m.tickPending=false;
        raf(frame);
      }
      raf(frame);
    },
    stop() {
      const m = current; current = null;
      const seconds=(performance.now()-m.start)/1000;
      return {seconds:+seconds.toFixed(2),startDate:m.date,endDate:getDate(),months:m.ticks.length,
        fps:+(m.frames.length/seconds).toFixed(2),overlayPaints:m.paints,
        frameMs:summary(m.frames),tickMs:summary(m.ticks),tickFrameMs:summary(m.tickFrames),appRafMs:summary(m.appRaf),tickPaintMs:summary(m.tickPaint),autosaveTickMs:summary(m.saveTicks),
        over33ms:m.frames.filter(x=>x>33.34).length,over50ms:m.frames.filter(x=>x>50).length,
        longTasks:m.long.length,longTaskMs:summary(m.long),population:document.querySelector('#pop').textContent,
        cash:document.querySelector('#cash').textContent};
    }
  };
})()"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    page = browser.new_page(viewport={'width':390,'height':844},device_scale_factor=3,is_mobile=True,has_touch=True,reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.add_init_script(PROBES)
    page.goto(a.url)
    page.wait_for_selector('#pause')
    page.tap('#menu')
    page.locator('#import').set_input_files(a.fixture)
    page.wait_for_function("document.querySelector('#name').textContent === 'Stresswick'")
    page.wait_for_function("document.querySelector('#notice').textContent.includes('City imported')")
    page.wait_for_timeout(800)
    page.tap('#pause')
    page.wait_for_selector('#activity',state='visible')
    page.wait_for_timeout(2500)
    cdp = page.context.new_cdp_session(page)
    def heap():
        cdp.send('HeapProfiler.collectGarbage')
        return round(cdp.send('Runtime.getHeapUsage')['usedSize']/1048576,2)
    report = {'browser':browser.version,'viewport':'390 x 844 @ 3x','fixture':json.loads(a.fixture.read_text())['city']['name'],'heapStartMiB':heap(),'phases':[]}
    print(json.dumps({k:v for k,v in report.items() if k!='phases'}),flush=True)
    def phase(label, seconds, expected_ms, animate=True):
        if not seconds: return
        page.evaluate('soak.start()')
        for offset in range(0,seconds,30):
            page.wait_for_timeout(min(30,seconds-offset)*1000)
            print(label, min(seconds,offset+30), 's', page.locator('#date').inner_text(), flush=True)
        stats=page.evaluate('soak.stop()')
        stats.update(phase=label,heapAfterMiB=heap())
        report['phases'].append(stats)
        print(json.dumps(stats),flush=True)
        assert stats['months'] >= seconds*1000/expected_ms*.75, 'Simulation failed to advance sufficiently'
        assert (stats['overlayPaints'] > seconds*10 if animate else stats['overlayPaints']==0), 'Unexpected animation paint count'
        assert page.locator('#state').inner_text() == 'Running'
        assert not errors, errors
    phase('1x',a.seconds,1600)
    page.tap('#speed')
    assert '4×' in page.locator('#speed').inner_text()
    phase('4x',a.fast_seconds,400)
    if a.off_seconds:
        page.tap('#menu')
        page.select_option('#motion','Off')
        page.tap('#close')
        page.wait_for_timeout(1000)
        phase('4x Off',a.off_seconds,400,False)
    page.tap('#pause')
    before=page.locator('#date').inner_text()
    page.wait_for_timeout(1700)
    assert page.locator('#date').inner_text()==before
    # Reload actual autosave and verify that the imported city is still valid.
    page.reload()
    page.wait_for_function("document.querySelector('#name')?.textContent === 'Stresswick'")
    report['reloadedDate']=page.locator('#date').inner_text()
    assert not errors, errors
    report['pageErrors']=errors
    print(json.dumps(report,indent=2),flush=True)
    if a.output: a.output.write_text(json.dumps(report,indent=2)+'\n')
    browser.close()
