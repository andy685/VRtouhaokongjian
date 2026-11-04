import {SCENARIOS,validateLead,buildLeadPayload,salesRequest} from './lead-api.mjs';
import {createLeadSelect,closeLeadSelects,hasOpenLeadSelect} from './lead-select.js';
const dialog=document.querySelector('#lead-dialog'),form=document.querySelector('#lead-form');
const status=document.querySelector('#lead-form-status'),submit=form.querySelector('[type="submit"]');
const scenario=form.elements.productName,budget=form.elements.budget,retry=document.querySelector('#lead-retry');
let returnFocus=null,budgetsReady=false,loadingBudget=null,submitting=false,toastTimer;
for(const value of SCENARIOS) scenario.add(new Option(value,value));
const scenarioPicker=createLeadSelect(scenario),budgetPicker=createLeadSelect(budget);
function refreshPickers(){scenarioPicker.refresh();budgetPicker.refresh();}
async function loadBudgets(){
  if(loadingBudget)return loadingBudget;
  loadingBudget=(async()=>{
    budget.disabled=true;retry.hidden=true;budgetsReady=false;
    try{
      const items=await salesRequest('/sales/budget');
      if(!Array.isArray(items)||!items.length)throw new Error('预算选项暂不可用');
      budget.replaceChildren(new Option('请选择预算范围（必填）',''));
      budget.options[0].disabled=true;
      for(const item of items)budget.add(new Option(item.budget,item.budget));
      budget.value='';budgetsReady=true;status.textContent='';
    }catch(error){status.textContent='预算选项加载失败，请重试。';retry.hidden=false;}
    finally{budget.disabled=!budgetsReady;loadingBudget=null;refreshPickers();}
  })();
  return loadingBudget;
}
function openLead(event){
  if(dialog.open)return;
  returnFocus=event.currentTarget;form.reset();scenario.value='';budget.value='';status.textContent='';
  for(const field of form.querySelectorAll('[aria-invalid]'))field.removeAttribute('aria-invalid');
  closeLeadSelects();refreshPickers();
  document.documentElement.classList.add('lead-modal-open');dialog.showModal();
  if(!budgetsReady)loadBudgets();
}
function closeLead(){if(!submitting)dialog.close();}
document.querySelectorAll('[data-lead-open]').forEach(el=>el.addEventListener('click',openLead));
dialog.querySelector('.lead-close').addEventListener('click',closeLead);
dialog.addEventListener('cancel',event=>{if(hasOpenLeadSelect()){event.preventDefault();closeLeadSelects();}else if(submitting)event.preventDefault();});
dialog.addEventListener('click',event=>{
  const r=dialog.getBoundingClientRect();
  if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))closeLead();
});
dialog.addEventListener('close',()=>{closeLeadSelects();document.documentElement.classList.remove('lead-modal-open');form.reset();scenario.value='';budget.value='';status.textContent='';refreshPickers();returnFocus?.focus({preventScroll:true});});
retry.addEventListener('click',loadBudgets);
form.elements.mobileOne.addEventListener('input',event=>{event.target.value=event.target.value.replace(/[^\d]/g,'');});
form.addEventListener('input',event=>event.target.removeAttribute('aria-invalid'));
form.addEventListener('change',event=>event.target.removeAttribute('aria-invalid'));
form.addEventListener('submit',async event=>{
  event.preventDefault();if(submitting)return;
  const data=Object.fromEntries(new FormData(form));
  const invalid=validateLead({...data,budget:data.budget||''});
  if(invalid){const[field,message]=invalid;status.textContent=message;form.elements[field].setAttribute('aria-invalid','true');refreshPickers();if(field==='productName')scenarioPicker.focus();else if(field==='budget')budgetPicker.focus();else form.elements[field].focus();return;}
  if(!budgetsReady||![...budget.options].some(option=>option.value===data.budget)){status.textContent='请重新加载预算选项';return;}
  submitting=true;submit.disabled=true;submit.textContent='提交中…';form.setAttribute('aria-busy','true');status.textContent='';
  try{
    window.uetq=window.uetq||[];window.uetq.push('event','submit lead form',{});
    await salesRequest('/sales/clue/add',{data:buildLeadPayload(data,location.href)});
    submitting=false;dialog.close();const toast=document.querySelector('#lead-toast');
    toast.textContent='添加成功';toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,4000);
  }catch(error){status.textContent=error.name==='AbortError'?'请求超时，请稍后重试。':error.message||'提交失败，请稍后重试。';}
  finally{submitting=false;submit.disabled=false;submit.textContent='提交';form.removeAttribute('aria-busy');}
});
const contactToggle=document.querySelector('#lead-contact-toggle'),contact=document.querySelector('#lead-contact');
contactToggle.addEventListener('click',()=>{contact.hidden=!contact.hidden;contactToggle.setAttribute('aria-expanded',String(!contact.hidden));});
document.addEventListener('click',event=>{if(!event.target.closest('.lead-dock')){contact.hidden=true;contactToggle.setAttribute('aria-expanded','false');}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'){contact.hidden=true;contactToggle.setAttribute('aria-expanded','false');}});
