const shelf=document.querySelector('.reading-shelf');
const groups=[...shelf.querySelectorAll('.reading-group')];
const cards=[...shelf.querySelectorAll('.reading-card')];
const empty=shelf.querySelector('.reading-empty');
function filter(items, matches){
  for(const item of items)item.hidden=!matches(item);
  empty.hidden=items.some(item=>!item.hidden);
}
const buttons=[...shelf.querySelectorAll('.reading-filters button')];
for(const button of buttons)button.addEventListener('click',()=>{
  for(const item of buttons)item.setAttribute('aria-pressed',String(item===button));
  filter(cards,card=>button.textContent==='全部'||card.dataset.status===button.textContent);
});
const search=shelf.querySelector('input[type=search]');
search?.addEventListener('input',()=>filter(groups,group=>group.dataset.search.toLowerCase().includes(search.value.trim().toLowerCase())));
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
