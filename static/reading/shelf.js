const shelf=document.querySelector('.reading-shelf');
const groups=[...shelf.querySelectorAll('.reading-group')];
const cards=[...shelf.querySelectorAll('.reading-card')];
const empty=shelf.querySelector('.reading-empty');
function filter(items, matches){
  for(const item of items)item.hidden=!matches(item);
  empty.hidden=items.some(item=>!item.hidden);
}
const buttons=[...shelf.querySelectorAll('.reading-filters button')];
const search=shelf.querySelector('input[type=search]');
let status='全部';
function updateFilter(){
  const query=search.value.trim().toLowerCase();
  if(buttons.length){
    filter(cards,card=>(status==='全部'||card.dataset.status===status)&&
      card.dataset.search.toLowerCase().includes(query));
  }else{
    filter(groups,group=>group.dataset.search.toLowerCase().includes(query));
  }
}
for(const button of buttons)button.addEventListener('click',()=>{
  for(const item of buttons)item.setAttribute('aria-pressed',String(item===button));
  status=button.textContent;
  updateFilter();
});
search?.addEventListener('input',updateFilter);
function openGroup(){
  const group=groups.find(item=>'#'+item.id===location.hash);
  if(group){
    group.open=true;
    group.scrollIntoView({block:'start'});
  }
}
window.addEventListener('hashchange',openGroup);
openGroup();
for(const image of shelf.querySelectorAll('.reading-cover img')){
  image.addEventListener('error',()=>{image.hidden=true;});
  if(image.complete&&!image.naturalWidth)image.hidden=true;
}
for(const detail of shelf.querySelectorAll('.reading-excerpt-expand')){
  let openedByHover=false;
  detail.addEventListener('pointerenter',event=>{
    if(event.pointerType==='mouse'&&!detail.open){
      openedByHover=true;
      detail.open=true;
    }
  });
  detail.addEventListener('pointerleave',()=>{
    if(openedByHover){
      openedByHover=false;
      detail.open=false;
    }
  });
  detail.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&detail.open){
      detail.open=false;
      openedByHover=false;
      detail.querySelector('summary').focus();
    }
  });
}
