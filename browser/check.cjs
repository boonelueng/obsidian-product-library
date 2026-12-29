const cp = require('child_process'),
  fs = require('fs'),
  url = require('url');
require('./preview.cjs');
const html = url.pathToFileURL('.smoke/preview.html').href;
const profile = fs.mkdtempSync(require('path').join(require('os').tmpdir(), 'opl-check-'));
let port;
const p = cp.spawn(
  process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  [
    '--headless=new',
    '--no-first-run',
    '--disable-gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    html,
  ],
  { windowsHide: true, stdio: 'ignore' },
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  for (let i = 0; i < 120 && !port; i++) {
    await sleep(100);
    if (fs.existsSync(profile + '/DevToolsActivePort'))
      port = Number(fs.readFileSync(profile + '/DevToolsActivePort', 'utf8').split('\n')[0]);
  }
  if (!port) throw Error('浏览器启动失败，请设置 BROWSER_PATH');
  let page;
  for (let i = 0; i < 100 && !page; i++) {
    await sleep(100);
    const res = await fetch('http://127.0.0.1:' + port + '/json').catch(() => null);
    if (res?.ok) page = (await res.json()).find((x) => x.url === html);
  }
  if (!page) throw Error('预览页面启动超时');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let msgId = 1;
  const pending = new Map();
  const call = (global.closeBrowser = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    }));
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    pending.get(msg.id)?.(msg.result);
    pending.delete(msg.id);
  };
  const run = async (expression) => {
    const val = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (val.exceptionDetails) throw Error(val.exceptionDetails.exception.description);
    return val.result.value;
  };
  await call('Emulation.setDeviceMetricsOverride', {
    width: 1024,
    height: 820,
    deviceScaleFactor: 1,
    mobile: false,
  });
  for (let i = 0; i < 120; i++) {
    const ready = await call('Runtime.evaluate', { expression: "!!document.querySelector('.pl-sheet tbody tr')" });
    if (ready?.result?.value) break;
    if (i === 119) throw Error('等待预览表格超时');
    await sleep(100);
  }
  const save = async (name) => {
    await sleep(300);
    const img = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('.smoke/' + name + '.png', Buffer.from(img.data, 'base64'));
  };
  console.log(await run("[document.title,all('.pl-sheet tbody tr').length]"));
  const step = async (s) => console.log(await run('(async()=>{' + s + '})()'));
  const size = (width, height, mobile = false) =>
    call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await size(1280, 910);
  const check = async (test, label) => run('ok((' + test + '),' + JSON.stringify(label) + ')');
  const key = async (key, modifiers = 0) => {
    const code =
      {
        Enter: 13,
        Tab: 9,
        F2: 113,
        Escape: 27,
        Delete: 46,
        ArrowDown: 40,
        ArrowUp: 38,
        ArrowRight: 39,
        ArrowLeft: 37,
      }[key] || key.charCodeAt(0);
    const args = {
      key,
      modifiers,
      code: key.length === 1 ? 'Digit' + key : key,
      windowsVirtualKeyCode: code,
      nativeVirtualKeyCode: code,
    };
    await call('Input.dispatchKeyEvent', { type: 'keyDown', ...args, ...(key.length === 1 ? { text: key } : {}) });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', ...args });
    await run('frametime()');
  };
  const mouse = async (expr, count = 1) => {
    const { x, y } = await run(
      '(()=>{const e=' +
        expr +
        ';e.scrollIntoView({block:"nearest",inline:"center"});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()',
    );
    for (let clickCount = 1; clickCount <= count; clickCount++) {
      for (const type of ['mousePressed', 'mouseReleased'])
        await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount });
    }
    await run('frametime()');
  };
  const edit = async (field, row, value, save = 'Enter') => {
    await mouse('td("' + field + '",' + row + ')');
    await key('F2');
    await run('input(ed(),' + JSON.stringify(value) + ')');
    await key(save);
  };
  await step(`window.col=name=>{const j=all('.pl-sheet th').findIndex(h=>h.textContent.trim().startsWith(name));if(j===-1)throw Error(name+' '+$('.pl-sheet thead').textContent);return j};
window.td=(name,i=0)=>all('.pl-sheet tbody tr')[i].cells[col(name)]
window.ed=()=>$('.pl-grid-input')
window.onCell=(name,i=0)=>td(name,i).contains(document.activeElement)
window.r0=()=>repo.data.products[0].skus[0].rows
window.untouched=td('编码',8).parentElement;window.tbl=$('.pl-sheet')
window.confirm=()=>true
return 'ready'`);

  await mouse('td("天猫售价")');
  await check("onCell('天猫售价')&&!ed()", 'selected');
  await key('ArrowDown');
  await check("onCell('天猫售价',1)", 'down');
  await key('ArrowUp');
  await check("onCell('天猫售价')", 'up');
  await key('ArrowRight');
  await check("onCell('成本')", 'right');
  await key('ArrowLeft');
  await check("onCell('天猫售价')", 'left');
  await key('F2');
  await check(
    "ed().value==='28'&&Math.abs(td('天猫售价').getBoundingClientRect().x-ed().getBoundingClientRect().x)<5",
    'inline',
  );
  await save('grid-light112');
  await run("ed().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,isComposing:true}))");
  await check('!!ed() && r0()[0].tmallPrice===28', 'IME');
  await run(
    "window.realUpdate=repo.updateProduct.bind(repo);repo.updateProduct=async()=>{throw Error('模拟拒写')};input(ed(),'32')",
  );
  await key('Enter');
  await check(
    "ed()?.value==='32'&&r0()[0].tmallPrice===28&&$('.pl-edit-status').dataset.state==='error'",
    'reject keeps draft',
  );
  await run('repo.updateProduct=realUpdate');
  await run("input(ed(),'36.50')");
  await key('Enter');
  await check(
    "$('.pl-edit-status').dataset.state==='saved' && r0()[0].tmallPrice===36.5&&td('天猫售价').textContent.includes('36.5')",
    'saved',
  );
  await check("onCell('天猫售价',1)", 'focus after Enter');
  await check("tbl===$('.pl-sheet')&&untouched===td('编码',8).parentElement", 'retained');
  await key('8');
  await check("ed()?.value==='8'", 'type replaces');
  await key('Tab');
  await check("r0()[1].tmallPrice===8&&onCell('成本',1)", 'tab');
  await key('Tab', 8);
  await check("onCell('天猫售价',1)", 'back tab');
  await key('Delete');
  await check('r0()[1].tmallPrice===null&&r0().length===3', 'clear value');
  await mouse('td("天猫售价",1)', 2);
  await check('!!ed()', 'double click');
  await run("input(ed(),'67')");
  await key('Escape');
  await check('!ed()&&r0()[1].tmallPrice===null', 'cancel');
  await edit('天猫售价', 1, '0');
  await check('r0()[1].tmallPrice===0', 'zero');
  await edit('件数', 0, '1.5');
  await check("ed()?.value==='1.5'&&r0()[0].qty===1", 'invalid qty');
  await run("input(ed(),'2')");
  await check("!ed().hasAttribute('aria-invalid')&&!$('.pl-grid-error').textContent", 'error cleared');
  await key('Escape');
  await edit('编码', 0, '00123');
  await check("td('编码',2).textContent==='00123'&&td('编码',3).textContent!=='00123'", 'sku');
  await mouse("td('产品').querySelector('button')");
  await key('F2');
  await run("input(ed(),'白桃乌龙')");
  await key('Enter');
  await check("td('产品',5).textContent.includes('白桃乌龙')&&repo.data.products[0].name==='白桃乌龙'", 'product');
  await mouse("td('天猫售价',2)");
  await key('F2');
  await run("input(ed(),'81.8')");
  await mouse("td('成本',3)");
  await check('r0()[2].tmallPrice===81.8', 'blur');
  await check("onCell('成本',3)", 'focus after blur');
  await run("$('#theme').click();$('#notice').textContent=''");
  await mouse("td('天猫售价',2)");
  await key('F2');
  await save('grid-dark112');
  await key('Escape');
  await run("$('.pl-sheet th:nth-child('+(col('天猫售价')+1)+') button').click()");
  await edit('天猫售价', 0, '888', 'Tab');
  await check('r0()[1].tmallPrice===888', 'sort exact record');
  await check("$('.pl-sheet th[aria-sort=ascending]')!==null", 'sort retained');
  await size(390, 844, true);
  await run("$('#theme').click();$('#notice').textContent=''");
  await mouse("td('天猫售价')", 2);
  await check(
    "$('.pl-open-settings').offsetWidth>0&&getComputedStyle($('.pl-open-settings span:last-child')).display==='none'",
    'mobile settings icon',
  );
  await save('grid-mobile112');
  await key('Escape');
  await run("td('天猫售价').dispatchEvent(new PointerEvent('click',{bubbles:true,pointerType:'touch'}))");
  await check('!!ed() && document.documentElement.scrollWidth<=innerWidth', 'touch edit');
  await key('Escape');
  await size(1280, 910);
  console.log(await run('checks'));
  await step(`window.bench=[];$(".pl-saved-views button").click();switchMode(1);await wait();switchMode(3);await wait();await frametime()
for(const n of [100,500,1000]){
 const data=Array.from({length:n},(_,i)=>{const p=structuredClone(products[i%4]);p.id='test-'+i;p.skus.forEach((s,j)=>{s.id=p.id+'s'+j;s.rows.forEach((r,k)=>r.id=s.id+'r'+k)});return p});
 const t0=performance.now();ok(await repo.refresh(async()=>({...initial,products:data,viewMode:'table'})),'refresh');await frametime();const t1=performance.now()
 if(!$('.pl-sheet-page button').disabled){$('.pl-sheet-page button').click();await frametime()}
 const visible=all('.pl-sheet tbody tr').length
 ok(visible===200,'page '+visible)
 const stable=td('编码',8).parentElement
 const sell=td('天猫售价');sell.click()
 const start=performance.now()
 sell.dispatchEvent(new KeyboardEvent('keydown',{key:'F2',bubbles:true}));ok(!!ed(),'begin')
 input(ed(),'123.45')
 ed().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))
 for(let i=0;i<500&&r0()[0].tmallPrice!==123.45;i++)await wait()
 await frametime();const end=performance.now();
 ok(r0()[0].tmallPrice===123.45,'saved large '+[n,sell.dataset.field,sell.parentElement.dataset.rowKey,$('.pl-edit-status').textContent,r0()[0].tmallPrice])
 ok(td('编码',8).parentElement===stable,'retained large')
 ok(onCell('天猫售价',1),'focus large')
 const page=all('.pl-sheet-page button').find(x=>x.textContent.includes('下一页')||x.title?.includes('下一页'))||all('.pl-sheet-page button').at(-1)
 const before=td('天猫售价').textContent;const ts=performance.now();page.click();await frametime();const te=performance.now()
 ok(td('天猫售价').textContent!==before,'next page')
 const go=async(i,shiftKey)=>{
   const cell=td('天猫售价',i);cell.click()
   cell.dispatchEvent(new KeyboardEvent('keydown',{key:'F2',bubbles:true}))
   ed().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',shiftKey,bubbles:true}))
   await frametime()
 }
 await go(0,true)
 ok(onCell('天猫售价',199)&&td('天猫售价').textContent===before,'previous boundary')
 await go(199,false)
 ok(onCell('天猫售价',0)&&td('天猫售价').textContent!==before,'next boundary')
 bench.push([n,n*6,visible,Math.round(t1-t0),Math.round(end-start),Math.round(te-ts)])
}
const openCell=(name,i=0)=>{
 const cell=td(name,i);cell.click()
 cell.dispatchEvent(new KeyboardEvent('keydown',{key:'F2',bubbles:true}))
}
openCell('编码')
ok(all('.pl-related').length===1&&$('.pl-edit-status').textContent.includes('3 行'),'sku split across pages')
ed().dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
const clip=new DataTransfer()
td('天猫售价').dispatchEvent(new ClipboardEvent('copy',{clipboardData:clip,bubbles:true,cancelable:true}))
ok(clip.getData('text/plain')===td('天猫售价').textContent,'copy one price')
openCell('天猫售价')
const snap=repo.data.products.find(p=>p.id===JSON.parse(td('天猫售价').parentElement.dataset.rowKey)[0])
input(ed(),'88')
ok(await realUpdate({...snap,name:'另一分栏修改'},snap),'another writer')
ed().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))
await frametime()
ok(ed()?.value==='88'&&$('.pl-edit-status').dataset.state==='error','conflict keeps draft')
ed().dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))
let submissions=0
repo.updateProduct=async(...args)=>{submissions++;await new Promise(r=>setTimeout(r,500));return realUpdate(...args)}
openCell('天猫售价')
input(ed(),'77')
ed().blur()
switchMode(1)
ok(!!ed()&&$('.pl-edit-status').dataset.state==='saving','defer view change')
await new Promise(r=>setTimeout(r,740))
ok(!ed()&&submissions===1&&!$('.pl-sheet')&&!!$('.pl-card'),'one write then switch')
switchMode(3)
await frametime()
ok($('.pl-sheet-page span').textContent.startsWith('2 /'),'return to page')
switchMode(1)
await frametime()
return [checks,bench]`);

  await run("repo.refresh(async()=>({...initial,viewMode:'grid'}))");
  await run("all('.pl-price-modes button')[0].click();frametime()");
  await save('cards-a');
  await check("$('.pl-matrix-wrap').scrollWidth<=$('.pl-matrix-wrap').clientWidth", 'three prices fit');
  await run("all('.pl-price-modes button')[1].click();frametime()");
  await save('cards-b');
  await check("!!$('.pl-qty-track')&&!$('.pl-matrix')", 'B segments');
  await check("$('.pl-refresh').nextElementSibling.matches('.pl-open-settings')", 'settings placement');
  await run("$('.pl-open-settings').click()");
  await check("all('.pl-settings-tabs button').length===6", 'settings tabs');
  await save('settings');
  if (process.argv.includes('--bench')) {
    await run("repo.updateProduct=realUpdate;$('#settings').click();switchMode(3);frametime()");
    console.log('产品 / 行 / 刷新 ms / 单格保存 ms / 翻页中位数 ms / 翻页 P95 ms');
    for (const n of [100, 500, 1000, 3000, 5000]) {
      console.log('测量', n);
      await step(`
        const data = Array.from({ length: ${n} }, (_, i) => {
          const p = structuredClone(products[i % 4])
          p.id = 'bench-' + i
          p.skus.push(structuredClone(p.skus[0]))
          p.skus.forEach((s, j) => {
            s.id = p.id + '-' + j
            s.spec = '规格' + j
            s.code = s.id
            s.rows.forEach((r, k) => r.id = s.id + '-' + k)
          })
          return p
        })
        const start = performance.now()
        ok(await repo.refresh(async () => ({...initial, products: data})), 'benchmark refresh')
        await frametime()
        const loaded = performance.now()
        ok(td('编码').textContent === 'bench-0-0', 'first page')
        const cell = td('天猫售价')
        cell.click()
        cell.dispatchEvent(new KeyboardEvent('keydown',{key:'F2',bubbles:true}))
        input(ed(),'123.45')
        ed().dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))
        await frametime()
        ok(r0()[0].tmallPrice === 123.45, 'benchmark save')
        const saved = performance.now()
        const pager = all('.pl-sheet-page button')
        const samples = []
        for(let i = 0; i < 33; i++){
          const t = performance.now()
          pager[1 - i % 2].click()
          await frametime()
          if (i >= 3) samples.push(performance.now() - t)
          ok(td('编码').textContent === (i % 2 ? 'bench-0-0' : 'bench-22-0'), 'page data')
          ok(all('.pl-sheet tbody tr').length === 200, 'mounted row limit')
        }
        pager[0].click()
        await frametime()
        samples.sort((a,b) => a - b)
        return [data.length, data.length * 9, loaded-start, saved-loaded, (samples[14]+samples[15])/2, samples[28]].map(Math.round)`);
    }
  }
  await step(`
    if (!$('aside').hidden) $('#settings').click()
    repo.updateProduct=realUpdate
    await repo.refresh(async()=>structuredClone(initial))
    switchMode(3);await frametime()
    $('#settings').click()
    const add=all('aside button').find(x=>x.textContent.includes('添加字段'))
    add.click()
    const change=(el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}
    input($('.pl-field-form input'),'渠道测试')
    change($('.pl-field-form select'),'multi')
    input(all('.pl-field-form input')[1],'甲，乙')
    $('.pl-field-form input[type=checkbox]').click()
    click('应用到草稿');await frametime()
    ok(!$('.pl-field-form'),'field draft '+$('.pl-field-form pre')?.textContent)
    click('保存设置');await frametime()
    const field=repo.data.fields?.find(f=>f.label==='渠道测试')
    ok(field?.format==='multi'&&field.options.length===2,'multi saved')
    $('#settings').click();await frametime()
    v.reviewData()
    ok(all('.pl-review-item').length===6,'missing required')
    return checks
  `);
  await save('review');
  await step(`
    const change=(el,v)=>{el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}
    const field = repo.data.fields.find(f=>f.label==='渠道测试')
    $('.pl-review-item').click()
    ok(document.activeElement.dataset.field===field.key,'focus missing')
    $('.pl-choices button').click()
    ok(document.querySelector('.pl-editor [data-field="'+field.key+'"]').value==='甲','choice tag')
    modals.at(-1).close();await frametime()
    $('.pl-sheet tbody input').click();click('批量修改')
    change($('.pl-batch [aria-label="要修改的字段"]'),'tmallPrice')
    change($('.pl-batch [aria-label="指定件数"]'),'2')
    input($('.pl-batch [aria-label="新值"]'),'27.5')
    ok(!$('.pl-batch .pl-btn-primary').disabled,'batch preview')
    return checks
  `);
  await save('batch');
  await step(`
    $('.pl-batch .pl-btn-primary').click()
    await frametime()
    ok(repo.data.products[0].skus.every(s=>s.rows.find(r=>r.qty===2).tmallPrice===27.5),'qty batch')
    $('[aria-label="导出 CSV"]').click()
    ok($('.pl-x-info').textContent.includes('当前筛选'),'export scope')
    modals.at(-1).close()
    return checks
  `);
  await step(`
v.openEditor(repo.data.products[0])
const panel=()=>$('.pl-sku-main>div:not([hidden])')
const row=()=>[...panel().querySelectorAll('tbody tr')]
const press=t=>[...panel().querySelectorAll('button')].find(el=>el.textContent===t).click()
const nav=()=>all('.pl-sku-nav button')
const prices=()=>row().map(tr=>tr.querySelector('[data-field="tmallPrice"]').value)
const summary=$('.pl-sku-editor summary')
summary.click();ok(!summary.parentElement.open,'collapse');summary.click()
ok(row().length===3&&nav().length===2,'initial')
const orig=prices()
press('仅复制件数')
ok(nav().length===3&&row().length===3&&prices().every(x=>!x),'copy')
press('复制')
ok(row().length===4,'dup')
window.confirm=()=>false;press('补齐其他 SKU 件数');nav()[0].click();ok(row().length===3,'cancel')
nav()[1].click();window.confirm=()=>true;press('补齐其他 SKU 件数')
nav()[0].click()
ok(row().length===4&&JSON.stringify(prices().slice(0,3))===JSON.stringify(orig)&&!prices()[3],'fill')
nav()[2].click();ok(row().length===4,'another')
ok(repo.data.products[0].skus.length===2,'draft')
modals.at(-1).close();await wait();return checks
`);
  await step(`
    await repo.refresh(async()=>structuredClone(initial))
    await frametime()
    const open=()=>v.openEditor(repo.data.products[0])
    const add=async(label,name)=>{
      document.querySelector('.pl-editor .pl-field-actions button[aria-label="'+label+'"]').click()
      input($('.pl-field-manager input'),name)
      $('.pl-field-manager .pl-fm-foot .mod-cta').click()
      await frametime()
      ok(!$('.pl-field-manager'),'add '+name+' '+$('.pl-field-manager pre')?.textContent)
    }
    open()
    await add('添加产品属性','草稿测试')
    ok($('.pl-editor').textContent.includes('草稿测试'),'draft render')
    modals.at(-1).close()
    await frametime()
    ok(!repo.data.fields?.some(f=>f.label==='草稿测试'),'cancel field')
    open()
    await add('添加产品属性','测试产品字段')
    await add('添加规格字段','测试规格字段')
    await add('添加价格档字段','测试档位字段')
    const attr=$('.pl-editor [aria-label="测试产品字段"]')
    input(attr,'试用值')
    $('.pl-editor-actions .pl-btn-primary').click()
    await frametime()
    const f=repo.data.fields?.find(x=>x.label==='测试产品字段')
    ok(f&&repo.data.products[0][f.key]==='试用值','atomic save '+$('#notice').textContent)
    ok(repo.data.skuFields.filter(f=>['测试规格字段','测试档位字段'].includes(f.label)).length===2,'sku definitions')
    $('.pl-sheet-tools [aria-label="添加或管理表格字段"]').click()
    click('添加产品属性')
    input($('.pl-field-manager input'),'表格新增')
    $('.pl-field-manager .pl-fm-foot .mod-cta').click()
    await frametime()
    ok(repo.data.fields.some(f=>f.label==='表格新增'),'table immediate '+$('.pl-field-manager pre')?.textContent)
    return checks
  `);
  await run('v.openEditor(repo.data.products[0]);frametime()');
  await save('field-editor');
  await run("$('.pl-editor [aria-label=管理产品属性]').click()");
  await save('field-list');
  await run("$('.pl-field-manager .mod-cta').click()");
  await check("$('.pl-field-manager select').options.length===13", '13 types');
  await size(390, 844, true);
  await save('field-mobile');
  await check(
    "Math.abs($('.pl-field-manager').closest('article').getBoundingClientRect().bottom-innerHeight)<2",
    'bottom sheet',
  );
  await run('modals.at(-1).close();modals.at(-1).close()');
  await size(1280, 910);
  await step(`
    const open=()=>{$('.pl-sheet-tools [aria-label=添加或管理表格字段]').click();click('管理产品属性')}
    const commit=async()=>{$('.pl-fm-foot .mod-cta').click();await frametime()}
    open()
    $('.pl-field-manager [aria-label=移除测试产品字段]').click()
    click('全库停用');await frametime();await commit()
    const field=()=>repo.data.fields.find(x=>x.label==='测试产品字段')
    ok(field().removed&&repo.data.products[0][field().key]==='试用值','remove preserves')
    open();const sel=$('.pl-field-manager select');sel.value='off';sel.dispatchEvent(new Event('change'))
    click('恢复');await commit()
    ok(!field().removed&&repo.data.products[0][field().key]==='试用值','restore')
    open();$('.pl-field-manager button:nth-child(2)').click()
    const names=all('.pl-fm-batch input:first-of-type')
    input(names[0],'测试批量甲');input(names[2],'测试批量乙');click('统一创建');await frametime();await commit()
    ok(repo.data.fields.filter(x=>x.label.startsWith('测试批量')).length===2,'batch fields')
    return checks
  `);
  console.log('PASS', await run('checks'));
  await call('Browser.close');
  await sleep(500);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 4 });
  process.exit();
})().catch(async (e) => {
  if (global.closeBrowser) await global.closeBrowser('Browser.close');
  console.error(e);
  p.kill();
  process.exit(1);
});
setTimeout(
  () => {
    p.kill();
    process.exit(2);
  },
  process.argv.includes('--bench') ? 240000 : 90000,
);
