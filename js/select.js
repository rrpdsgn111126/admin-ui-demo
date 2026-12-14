'use strict';
// One presentation layer for ordinary single-value selects; native controls retain form state.
const uiSelectBindings=new WeakMap();
let uiSelectSerial=0,uiSelectOpen=null,uiSelectSearch='',uiSelectSearchAt=0;
function uiSelectLabel(s){return s.getAttribute('aria-label')||[...s.labels||[]].map(l=>l.textContent.trim()).join(' ')||'Выберите значение';}
function uiSelectSync(s){
 const b=uiSelectBindings.get(s);if(!b)return;
 const value=s.selectedOptions[0]?.textContent.trim()||'Выберите значение';
 b.trigger.querySelector('.ui-select-value').textContent=value;
 b.trigger.setAttribute('aria-label',uiSelectLabel(s)+': '+value);
 b.trigger.disabled=s.disabled;
 const invalid=s.getAttribute('aria-invalid');if(invalid===null)b.trigger.removeAttribute('aria-invalid');else b.trigger.setAttribute('aria-invalid',invalid);
}
function uiEnhanceSelects(root=document){
 for(const s of root.querySelectorAll('select:not([multiple])')){
  if(s.size>1||uiSelectBindings.has(s))continue;
  const trigger=document.createElement('button'),id='ui-select-'+(++uiSelectSerial);
  trigger.type='button';trigger.className=s.className+' ui-select-trigger';if(!trigger.matches('.field,.select'))trigger.classList.add('field');trigger.dataset.selectFor=s.id||id;
  trigger.setAttribute('role','combobox');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
  trigger.innerHTML='<span class="ui-select-value"></span><svg class="ui-select-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  uiSelectBindings.set(s,{trigger,id});trigger._uiSelect=s;s.classList.add('ui-select-native');s.tabIndex=-1;s.setAttribute('aria-hidden','true');s.after(trigger);uiSelectSync(s);
 }
}
function uiSelectFocus(s){if(!s)return;uiEnhanceSelects(s.parentElement);(uiSelectBindings.get(s)?.trigger||s).focus();}
function uiSelectClose(focus=false){
 const o=uiSelectOpen;if(!o)return;uiSelectOpen=null;
 o.trigger.setAttribute('aria-expanded','false');o.trigger.removeAttribute('aria-controls');o.trigger.removeAttribute('aria-activedescendant');
 if(o.panel.matches(':popover-open'))o.panel.hidePopover();o.panel.remove();
 if(focus&&o.trigger.isConnected)o.trigger.focus({preventScroll:true});
}
function uiSelectPosition(){
 const o=uiSelectOpen;if(!o)return;
 if(!o.trigger.isConnected||!o.trigger.getClientRects().length){uiSelectClose();return;}
 const r=o.trigger.getBoundingClientRect(),margin=8,gap=6;
 if(r.bottom<=0||r.top>=innerHeight){uiSelectClose();return;}
 const width=Math.min(innerWidth-2*margin,Math.max(r.width,o.rich?340:180));
 const below=innerHeight-r.bottom-gap-margin,above=r.top-gap-margin;
 const down=below>=Math.min(o.panel.scrollHeight+2,320)||below>=above;
 const height=Math.max(0,Math.min(420,down?below:above));
 o.panel.style.width=width+'px';o.panel.style.maxHeight=height+'px';
 o.panel.style.left=Math.max(margin,Math.min(r.right-width,innerWidth-width-margin))+'px';
 o.panel.style.top=(down?r.bottom+gap:Math.max(margin,r.top-gap-o.panel.offsetHeight))+'px';
}
function uiSelectActive(index,scroll=true){
 const o=uiSelectOpen;if(!o)return;const el=o.items[index];if(!el||el.getAttribute('aria-disabled')==='true')return;
 o.items.forEach(x=>x.classList.toggle('is-active',x===el));o.index=index;o.trigger.setAttribute('aria-activedescendant',el.id);
 if(scroll)el.scrollIntoView({block:'nearest'});
}
function uiSelectShow(s){
 if(!s||s.disabled)return;uiSelectClose();const {trigger,id}=uiSelectBindings.get(s);
 trigger.focus({preventScroll:true});
 const panel=document.createElement('div');panel.id=id+'-list';panel.className='ui-select-panel';panel.setAttribute('popover','manual');panel.setAttribute('role','listbox');panel.setAttribute('aria-label',uiSelectLabel(s));
 let rich=false;const items=[...s.options].map((opt,i)=>{
  const row=document.createElement('div');row.className='ui-select-option';row.id=id+'-option-'+i;row.dataset.optionIndex=i;row.setAttribute('role','option');
  const disabled=opt.disabled||opt.parentElement.disabled===true;row.setAttribute('aria-disabled',String(disabled));row.setAttribute('aria-selected',String(opt.selected));
  const content=document.createElement('div');content.className='ui-select-optioncopy';
  const title=document.createElement('span');title.className='ui-select-optiontitle';title.textContent=opt.textContent.trim();content.append(title);
  if(opt.dataset.description){rich=true;const desc=document.createElement('span');desc.className='ui-select-optiondesc';desc.textContent=opt.dataset.description;content.append(desc);}
  row.append(content);
  if(opt.selected){const mark=document.createElement('span');mark.className='ui-select-check';mark.setAttribute('aria-hidden','true');mark.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>';row.append(mark);}
  panel.append(row);return row;
 });
 (trigger.closest('dialog[open]')||document.body).append(panel);
 uiSelectOpen={s,trigger,panel,items,rich,index:-1};
 trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',panel.id);
 panel.showPopover();uiSelectPosition();
 const i=items.findIndex(el=>el.getAttribute('aria-selected')==='true'&&el.getAttribute('aria-disabled')!=='true');uiSelectActive(i>=0?i:items.findIndex(el=>el.getAttribute('aria-disabled')!=='true'));
 uiSelectSearch='';uiSelectSearchAt=0;
}
function uiSelectChoose(index){
 const o=uiSelectOpen;if(!o||o.items[index]?.getAttribute('aria-disabled')!=='false')return;
 const s=o.s,changed=s.selectedIndex!==index;s.selectedIndex=index;uiSelectSync(s);uiSelectClose(true);
 if(changed){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));}
}
function uiSelectMove(step,edge=false){
 const o=uiSelectOpen;if(!o)return;const enabled=o.items.map((x,i)=>x.getAttribute('aria-disabled')==='false'?i:-1).filter(i=>i>=0);if(!enabled.length)return;
 const old=enabled.indexOf(o.index);uiSelectActive(edge?(step>0?enabled.at(-1):enabled[0]):enabled[Math.max(0,Math.min(enabled.length-1,old+step))]);
}
document.addEventListener('click',e=>{
 const trigger=e.target.closest('.ui-select-trigger'),row=e.target.closest('.ui-select-option');
 if(trigger){e.preventDefault();e.stopImmediatePropagation();if(uiSelectOpen?.trigger===trigger)uiSelectClose();else uiSelectShow(trigger._uiSelect);return;}
 if(row&&uiSelectOpen?.panel.contains(row)){e.preventDefault();e.stopImmediatePropagation();uiSelectChoose(Number(row.dataset.optionIndex));return;}
 const label=e.target.closest('label');if(label?.control?.matches('select.ui-select-native')){e.preventDefault();uiSelectFocus(label.control);}
},true);
document.addEventListener('pointerdown',e=>{
 const o=uiSelectOpen;if(!o)return;
 if(o.panel.contains(e.target)){if(e.target.closest('.ui-select-option'))e.preventDefault();return;}
 if(!o.trigger.contains(e.target))uiSelectClose();
},true);
document.addEventListener('focusin',e=>{const o=uiSelectOpen;if(o&&e.target!==o.trigger&&!o.panel.contains(e.target))uiSelectClose();});
document.addEventListener('keydown',e=>{
 const b=e.target.closest('.ui-select-trigger'),o=uiSelectOpen;
 if(o&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();uiSelectClose(true);return;}
 if(!b)return;
 if(e.key==='Tab'){uiSelectClose();return;}
 if(!['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(e.key)&&!(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(!o||o.trigger!==b){uiSelectShow(b._uiSelect);if(['Home','End'].includes(e.key))uiSelectMove(e.key==='End'?1:-1,true);return;}
 if(e.key==='ArrowDown'||e.key==='ArrowUp')uiSelectMove(e.key==='ArrowDown'?1:-1);
 else if(e.key==='Home'||e.key==='End')uiSelectMove(e.key==='End'?1:-1,true);
 else if(e.key==='Enter'||e.key===' ')uiSelectChoose(o.index);
 else{const now=Date.now();uiSelectSearch=(now-uiSelectSearchAt>650?'':uiSelectSearch)+e.key.toLocaleLowerCase('ru');uiSelectSearchAt=now;const index=o.items.findIndex(x=>x.getAttribute('aria-disabled')==='false'&&x.querySelector('.ui-select-optiontitle').textContent.toLocaleLowerCase('ru').startsWith(uiSelectSearch));if(index>=0)uiSelectActive(index);}
},true);
document.addEventListener('change',e=>{if(e.target.matches('select.ui-select-native'))uiSelectSync(e.target);},true);
document.addEventListener('scroll',e=>{if(uiSelectOpen&&!uiSelectOpen.panel.contains(e.target))uiSelectPosition();},true);
window.addEventListener('resize',uiSelectPosition);
document.addEventListener('close',e=>{if(uiSelectOpen&&e.target.contains(uiSelectOpen.trigger))uiSelectClose();},true);
new MutationObserver(()=>{if(uiSelectOpen&&!uiSelectOpen.trigger.isConnected)uiSelectClose();uiEnhanceSelects();}).observe(document.body,{childList:true,subtree:true});
