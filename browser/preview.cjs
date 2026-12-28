const fs = require('fs'),
  es = require('esbuild');
fs.mkdirSync('.smoke', { recursive: true });
const code = es.buildSync({
  stdin: {
    contents:
      "import {ProductSettings} from './src/ui/settings'; import {ProductLibraryView} from './src/ui/library';import {Repository} from './src/storage/repository';import {emptyProduct,emptySku,emptyRow} from './src/domain/product';Object.assign(window,{ProductSettings,ProductLibraryView,Repository,emptyProduct,emptySku,emptyRow})",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  external: ['obsidian'],
  format: 'iife',
}).outputFiles[0].text;
fs.writeFileSync(
  '.smoke/preview.html',
  `<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:"><title>产品库 · v1.17.1 交互预览</title><style>*{box-sizing:border-box}body{--text-normal:#223;--background-primary:white;--background-secondary:#eee;--interactive-accent:teal;--text-on-accent:white;--background-modifier-border:#ccc;--font-ui-smaller:12px;--font-ui-medium:16px;--font-ui-small:14px}
body,button,input,select,textarea{font-family:"Segoe UI","Microsoft YaHei",sans-serif;font-size:14px;color:var(--text-normal);line-height:1.45}
body{margin:0;overflow:hidden;--text-normal:#1b1c22;--background-primary:#fff;--background-secondary:#f3f4f8;--background-secondary-alt:#f1f1f4;--background-modifier-form-field:var(--background-primary);--text-muted:#626773;--text-faint:#828996;--interactive-accent:#087bea;--interactive-accent-hover:#056dd8;--text-accent:#0766ca;--text-error:#c63035;--text-warning:#ab5b00;--background-modifier-border:#dcdee4;--background-modifier-hover:#e8ebf0;--background-primary-alt:#f5f7fc;background:var(--background-secondary);--shadow-s:0 2px 5px #0001;}
body.dark{--text-normal:#f2f2f3;--background-primary:#1e1e23;--background-secondary:#101014;--background-primary-alt:#25262a;--background-secondary-alt:#28282e;--text-muted:#adafb8;--text-accent:#61abff;--text-warning:#ffb761;--text-error:#ff716c;--background-modifier-border:#35353c;--background-modifier-hover:#34353b;--background-modifier-form-field:#25252a}
header #settings[hidden]{display:none}button{display:inline-flex;align-items:center;justify-content:center;padding:4px 9px;background:var(--background-primary);border:0;box-shadow:inset 0 0 0 1px var(--background-modifier-border);border-radius:6px;color:var(--text-normal)}
button.mod-cta{background:var(--interactive-accent);color:white}
input,textarea,select{background:var(--background-primary);min-width:0;border:1px solid var(--background-modifier-border);border-radius:5px}
svg{width:var(--icon-size,16px);height:var(--icon-size,16px)}
main{height:100vh;overflow-y:auto} ::-webkit-scrollbar{width:6px;height:6px}::-webkit-scrollbar-thumb{background:var(--background-modifier-border);border-radius:8px}
body:has(article)::before{content:'';position:fixed;inset:0;z-index:99;background:#02021065}
article{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);padding:20px;z-index:110;width:min(94vw,520px);max-height:95vh;overflow:auto;background:var(--background-primary);border-radius:16px}
article h1{font-size:19px;margin:0 0 12px}
aside{width:100%;padding:18px;background:var(--background-primary)}
.setting-item{display:flex;align-items:center;gap:8px;border-top:1px solid}
.setting-item:first-child{border-top:0}
.setting-item>span:nth-child(2){margin-right:auto; font-size:12px;color:var(--text-muted)}
${fs.readFileSync('styles.css')}body{display:flex;flex-direction:column;height:100vh;height:100dvh;overflow:hidden}main,aside{flex:1;min-height:0;height:auto;overflow:auto}main[hidden],aside[hidden]{display:none}aside{width:100%;max-width:1080px;margin:0 auto;background:var(--background-primary);padding:14px}header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 16px;color:var(--text-muted);background:var(--background-primary);border-bottom:1px solid var(--background-modifier-border);font-size:13px}
header strong{color:var(--text-accent)}header span{margin-right:auto}header button{background:var(--background-secondary);box-shadow:none;border-radius:12px;color:var(--text-accent);cursor:pointer}
header button:hover{background:var(--background-modifier-hover)}
.closeDemo{position:absolute;top:14px;right:16px;background:var(--background-secondary);color:var(--text-muted);border-radius:50%;font-size:20px;line-height:1;width:32px;height:32px;box-shadow:none;cursor:pointer}
article h1{padding-right:32px} article.pl-float{transform:none} article:not(:last-of-type){visibility:hidden}
#notice{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);padding:10px 14px;max-width:90vw;border-radius:12px;background:var(--text-normal);color:var(--background-primary);z-index:200;pointer-events:none}#notice:empty{display:none}
@media(max-width:640px){header{gap:6px;padding:8px 10px;}header strong{margin-right:auto}header span{width:100%;font-size:11px;order:4}article{padding:12px}header button{padding:5px 8px}}
.setting-item-name{font-weight:550}.setting-item-description{font-size:12px;color:var(--text-muted)}.setting-item-control{display:flex;margin-left:auto}.setting-item button{cursor:pointer}.pl-settings-tabs{position:sticky;top:0;z-index:1;background:var(--background-modifier-hover)}</style><body><header><strong>v1.17.1 交互预览</strong><span>仅使用示例数据 · 刷新浏览器恢复初始状态</span><button id="settings">字段设置</button><button id="theme">深色</button><button id="reset">重置</button></header><main></main><div role="status" id="notice"></div><script>
let timer
function notify(text){clearTimeout(timer);const message=document.getElementById('notice');message.textContent=text;timer=setTimeout(()=>message.textContent='',2600)}
function unavailable(){notify('此操作需在 Obsidian 插件中使用')}
document.addEventListener('click',e=>{if(e.target.type==='file'&&e.target.accept!=='.json'){e.preventDefault();unavailable()}},true)
document.addEventListener('contextmenu',e=>{if(e.target.closest('.pl-card'))e.preventDefault()})
document.addEventListener('keydown',e=>{
const top=modals.at(-1)
if(!top||e.isComposing)return
if(e.key==='Escape'){e.preventDefault();top.close()}
if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))top.contentEl.querySelector('.pl-editor-actions .pl-btn-primary')?.click()
})

let files=[],warnings=[],writes=0,backups=0,modals=[]
const app={vault:{adapter:{exists:async()=>false},getAbstractFileByPath:()=>null,createFolder:async()=>{},createBinary:async(path)=>files.push(path)}}
window.require=()=>({
PluginSettingTab:class{constructor(a){this.app=a;this.containerEl=document.body.createEl('aside')}},
Setting:class{
constructor(parent){this.item=parent.createEl('div',{cls:'setting-item'});this.info=this.item.createEl('div',{cls:'setting-item-info'});this.row=this.item.createEl('div',{cls:'setting-item-control'})}
setName(t){this.info.createEl('div',{cls:'setting-item-name',text:t});return this}
setDesc(t){this.info.createEl('div',{cls:'setting-item-description',text:t});return this}
addButton(fn){const el=this.row.createEl('button');fn({setButtonText(t){el.textContent=t;return this},onClick(cb){el.onclick=cb;return this},setWarning(){return this},setCta(){el.addClass('mod-cta');return this},setDisabled(v){el.disabled=v;return this}});return this}
},
ItemView:class{contentEl=document.querySelector('main');app=app},Modal:class{
constructor(a){this.app=a;this.modalEl=document.createElement('article');this.modalEl.className='modal';this.titleEl=this.modalEl.createEl('h1');this.contentEl=this.modalEl.createEl('section');this.scope={register(){}};const close=this.modalEl.createEl('button',{text:'×',cls:'closeDemo',attr:{'aria-label':'关闭'}});close.onclick=()=>this.close()}
open(){document.querySelector('main').inert=true;document.querySelector('header').inert=true;document.querySelector('aside').inert=true;modals.push(this);document.body.append(this.modalEl);this.onOpen?.()}
close(){modals.pop();if(!modals.length){document.querySelector('main').inert=false;document.querySelector('header').inert=false;document.querySelector('aside').inert=false}this.onClose?.();this.modalEl.remove()}
},Menu:class{items=[];addItem(cb){const item={setTitle(t){this.label=t;return this},setIcon(){return this},onClick(fn){this.run=fn;return this}};cb(item);this.items.push(item);return this}showAtMouseEvent(){const el=document.body.createEl('article');el.className='modal';for(const x of this.items)el.createEl('button',{text:x.label}).onclick=()=>{el.remove();x.run()};el.createEl('button',{text:'关闭'}).onclick=()=>el.remove()}},FuzzySuggestModal:class{setPlaceholder(){} open(){unavailable()}},TFile:class{},normalizePath:s=>s,Notice:class{constructor(s){notify(s)}},setIcon(e,id){
const paths={settings:'M10 2h4l.6 2.4 2 .9 2.1-1.2 2.8 3-1.2 2.1.9 2 1.8.5v3.4l-2.3.5-.9 1.9 1 1.6-2.7 2.2-2-1.2-2 .7L14 23h-4l-.6-2.4-2-.8-2 1.2-2.8-2.8 1.2-2-.8-2L1 14v-4l2.2-.6.8-2-1-2 2.8-2.5 2 1.2 1.8-.6Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0','library-big':'M4 4v16 M8 4v16 M12 4v16 M16 4l4 16','search':'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10 M15 15l6 6','plus':'M12 4v16M4 12h16','refresh-cw':'M20 10A8 8 0 0 0 5 7M20 4v6h-6M4 14A8 8 0 0 0 19 17M4 20v-6h6','sliders-horizontal':'M3 6h8m4 0h6M13 4v4M3 12h3m4 0h11M8 10v4M3 18h12m4 0h2M17 16v4','panels-top-left':'M3 3h18v18H3zM12 3v18M3 11h9m0 3h9','layout-grid':'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','list':'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13','table-2':'M3 3h18v18H3zM3 9h18M3 15h18M10 9v12','more-horizontal':'M4 12h1m6 0h1m6 0h1','download':'M12 3v12m-5-5l5 5 5-5M4 15v5h16v-5','copy':'M9 9h12v12H9zM5 15H3V3h12v2',pencil:'M3 21l1-5L17 3l4 4-13 13zM14 6l4 4','trash-2':'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v6M14 10v6',package:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5'}
e.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="'+(paths[id]||paths.package)+'"/></svg>'}})
Object.assign(HTMLElement.prototype,{createEl(t,o={}){let e=document.createElement(t);this.append(e);e.className=o.cls||'';e.textContent=o.text||'';if(o.value!=null)e.value=o.value;if(o.type)e.type=o.type;for(let k in o.attr)e.setAttribute(k,o.attr[k]);return e},addClass(c){this.classList.add(c)},removeClass(c){this.classList.remove(c)},toggleClass(c,v){this.classList.toggle(c,v)},empty(){this.replaceChildren()},setText(t){this.textContent=t}});
${code}
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),click=t=>all('button').find(b=>b.textContent===t).click(),input=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},wait=()=>new Promise(r=>setTimeout(r,10))
const products = ['白桃乌龙茶','茉莉花茶','桂花红茶','冻顶乌龙茶','云南普洱茶','西湖龙井茶'].map((name,i)=>({
 ...emptyProduct(),name,brand:['喜蛙','青岚','青岚','谷雨','南山','南山'][i],category:['乌龙茶','花茶','红茶','乌龙茶','黑茶','绿茶'][i],status:i===5?'下架':'在售',priority:i>1?'B':'A',description:'独立袋装，密封保存。',skus: [0,1].map(j=>({...emptySku(),spec:j?'礼盒装':'标准装',code:'T0'+(i+1)+'0'+j,rows:[1,2,3].map(q=>({...emptyRow(),qty:q,tmallPrice:(i*6+28+j*20)*q,AF:i===2&&j===0&&q===2?-2:6*q}))}))
}))
products[4].skus[1].rows.splice(1,1);products[5].skus[0].rows.push({...emptyRow(),qty:1,tmallPrice:50});
const initial={viewMode:'table',products,schemaVersion:7}
let disk=structuredClone(initial),readCount=0
const repo=new Repository(initial,async data=>{writes++;disk=structuredClone(data)},async()=>backups++)
const host={repository:repo,openLibrarySettings:()=>$("#settings").click(),loadData:async()=>{readCount++;await wait();return disk}}
const v=new ProductLibraryView(null,host)
const openPanel=()=>$('.pl-toolbar-actions button').click()
const switchMode=(i)=>all('main .pl-mode-btn')[i].click()
const frametime=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
const vis=(sel)=>all(sel).filter(e=>e.getClientRects().length>0)
const options=()=>all('.pl-option-list button').map(b=>b.textContent)
const checkButton=(label)=>all('.pl-panel button').find(b=>b.textContent===label).click()
let checks=0
const ok=(cond,m)=>{checks++;if(!cond)throw Error(m)}
const overflow=(width,sels)=>{for(const el of vis(sels)){ok(el.clientWidth+2>=el.scrollWidth,width+'px overflow '+el.className+' '+el.clientWidth+'/'+el.scrollWidth)}}
v.onOpen().then(async()=>{
app.workspace={getLeavesOfType:()=>[{view:v}]}
const settings=new ProductSettings({app,repository:repo})
$("aside").hidden=true
$("#settings").before($(".pl-price-modes"))
$("#settings").hidden=true
$("#settings").onclick=()=>{const main=$("main");main.hidden=!main.hidden;$("#settings").hidden=!main.hidden;$(".pl-price-modes").style.display=main.hidden?"none":"";$("aside").hidden=!main.hidden;if(main.hidden)settings.display();else settings.hide();$("#settings").textContent=main.hidden?"返回产品库":"字段设置"}
$("#theme").onclick=()=>{$("#theme").textContent=document.body.classList.toggle("dark")?"浅色":"深色"}
$("#reset").onclick=()=>{localStorage.removeItem('product-library.csv.preview');location.reload()}
}).catch(e=>notify(e.message))
</script>`,
);
