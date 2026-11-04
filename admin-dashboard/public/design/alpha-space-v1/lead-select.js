// Keep the original select as the form-data source; enhance its presentation.
const pickers = new Set();
export function closeLeadSelects() { for (const picker of pickers) picker.close(); }
export function hasOpenLeadSelect() { return [...pickers].some(picker => picker.isOpen()); }
export function createLeadSelect(select) {
  const wrapper = document.createElement('div');
  wrapper.className = 'lead-select';
  select.before(wrapper); wrapper.append(select); select.hidden = true;
  const label = document.querySelector(`label[for="${select.id}"]`);
  label.id = `${select.id}-label`;
  const control = document.createElement('button');
  control.type = 'button'; control.id = `${select.id}-control`;
  control.className = 'lead-select-control'; control.setAttribute('role','combobox');
  control.setAttribute('aria-labelledby',label.id); control.setAttribute('aria-haspopup','listbox');
  control.setAttribute('aria-expanded','false'); control.setAttribute('aria-required','true');
  label.htmlFor = control.id;
  const text = document.createElement('span');
  const arrow = document.createElementNS('http://www.w3.org/2000/svg','svg');
  arrow.setAttribute('viewBox','0 0 20 20'); arrow.setAttribute('aria-hidden','true');
  arrow.innerHTML = '<path d="m5.5 7.5 4.5 4.5 4.5-4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
  control.append(text,arrow); wrapper.append(control);
  const menu = document.createElement('div');
  menu.id = `${select.id}-options`; menu.className = 'lead-select-menu';
  menu.setAttribute('role','listbox'); menu.setAttribute('aria-labelledby',label.id);
  control.setAttribute('aria-controls',menu.id);
  menu.setAttribute('popover','manual'); wrapper.append(menu);
  const supportsPopover = typeof menu.showPopover === 'function';
  if (!supportsPopover) menu.hidden = true;
  let open = false, active = 0, options = [], items = [];
  function position() {
    if (!open) return;
    const r = control.getBoundingClientRect();
    const viewport = window.visualViewport;
    const bottom = viewport ? viewport.offsetTop + viewport.height : innerHeight;
    const top = viewport ? viewport.offsetTop : 0;
    const below = bottom-r.bottom-18, above = r.top-top-18;
    const flip = below < Math.min(210,options.length*44+12) && above > below;
    const height = Math.min(256,flip?above:below);
    menu.style.width = `${r.width}px`; menu.style.left = `${r.left}px`;
    menu.style.maxHeight = `${Math.max(44,height)}px`;
    menu.style.top = `${flip ? r.top-8-Math.min(height,menu.scrollHeight) : r.bottom+8}px`;
  }
  function setActive(index) {
    active = Math.max(0,Math.min(index,items.length-1));
    items.forEach((item,i) => item.classList.toggle('is-highlighted',i===active));
    if(items[active]){
      control.setAttribute('aria-activedescendant',items[active].id);
      const item=items[active];
      if(item.offsetTop<menu.scrollTop)menu.scrollTop=item.offsetTop;
      else if(item.offsetTop+item.offsetHeight>menu.scrollTop+menu.clientHeight)menu.scrollTop=item.offsetTop+item.offsetHeight-menu.clientHeight;
    }
  }
  function close() {
    if(!open)return;
    open=false; control.setAttribute('aria-expanded','false');
    control.removeAttribute('aria-activedescendant'); wrapper.classList.remove('is-open');
    if(supportsPopover)menu.hidePopover();else menu.hidden=true;
  }
  function choose(index) {
    if(!options[index])return;
    select.value=options[index].value; select.removeAttribute('aria-invalid');
    select.dispatchEvent(new Event('change',{bubbles:true})); refresh(); close(); control.focus({preventScroll:true});
  }
  function refresh() {
    const selected=select.selectedOptions[0];
    text.textContent=selected?.textContent||select.options[0]?.textContent||'请选择';
    control.classList.toggle('is-placeholder',!select.value); control.disabled=select.disabled;
    control.setAttribute('aria-invalid',select.getAttribute('aria-invalid')||'false');
    options=[...select.options].filter(option=>option.value&&!option.disabled);
    menu.replaceChildren(); items=options.map((option,index)=>{
      const item=document.createElement('div'); item.className='lead-select-option';
      item.id=`${select.id}-option-${index}`; item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(option.value===select.value));
      const caption=document.createElement('span'); caption.textContent=option.textContent;
      const check=document.createElement('span'); check.className='lead-select-check'; check.setAttribute('aria-hidden','true'); check.textContent='✓';
      item.append(caption,check);item.addEventListener('click',()=>choose(index));
      item.addEventListener('pointermove',()=>setActive(index)); menu.append(item); return item;
    });
    active=Math.max(0,options.findIndex(option=>option.value===select.value));
    if(open){setActive(active);position();}
  }
  function show() {
    if(control.disabled||!options.length)return;
    closeLeadSelects();open=true;control.setAttribute('aria-expanded','true');wrapper.classList.add('is-open');
    if(supportsPopover)menu.showPopover();else menu.hidden=false;
    position();setActive(active);
  }
  control.addEventListener('click',()=>open?close():show());
  control.addEventListener('keydown',event=>{
    if(['ArrowDown','ArrowUp','Home','End','Enter',' ','Escape'].includes(event.key)){
      if(event.key==='Escape'){if(open){event.preventDefault();event.stopPropagation();close();}return;}
      event.preventDefault();
      if(event.key==='Enter'||event.key===' '){if(open)choose(active);else show();return;}
      if(!open){show();if(event.key==='ArrowUp')setActive(options.length-1);return;}
      setActive(event.key==='Home'?0:event.key==='End'?options.length-1:active+(event.key==='ArrowDown'?1:-1));
    }else if(event.key==='Tab')close();
  });
  select.addEventListener('change',refresh);
  document.addEventListener('pointerdown',event=>{if(open&&!wrapper.contains(event.target))close();});
  window.addEventListener('resize',position);
  window.visualViewport?.addEventListener('resize',position);
  select.closest('dialog').addEventListener('scroll',()=>{if(open)position();},{passive:true});
  const picker={refresh,close,isOpen:()=>open,focus:()=>control.focus()};
  pickers.add(picker);refresh();return picker;
}
