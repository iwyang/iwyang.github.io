const shelf=document.querySelector('.reading-shelf');
const groups=[...shelf.querySelectorAll('.reading-group')];
const cards=[...shelf.querySelectorAll('.reading-card')];
const empty=shelf.querySelector('.reading-empty');
function filter(items, matches){
  for(const item of items)item.hidden=!matches(item);
  empty.hidden=items.some(item=>!item.hidden);
}
const buttons=[...shelf.querySelectorAll('.reading-state-tabs button')];
const search=shelf.querySelector('input[type=search]');
let status='全部';
function updateFilter(){
  const query=search.value.trim().toLowerCase();
  filter(cards,card=>(status==='全部'||card.dataset.status===status)&&
    card.dataset.search.toLowerCase().includes(query));
}
for(const button of buttons)button.addEventListener('click',()=>{
  for(const item of buttons){
    item.setAttribute('aria-pressed',String(item===button));
    item.classList.toggle('active',item===button);
  }
  status=button.dataset.filter;
  updateFilter();
});
search?.addEventListener('input',updateFilter);
if(groups.length){
  function prepareBook(){
    const group=groups.find(item=>'#'+item.id===location.hash);
    if(group)initShuoshuoExpand(group);
  }
  window.addEventListener('hashchange',prepareBook);
  window.addEventListener('resize',prepareBook);
  prepareBook();
}
for(const image of shelf.querySelectorAll('.reading-cover img')){
  image.addEventListener('error',()=>{image.hidden=true;});
  if(image.complete&&!image.naturalWidth)image.hidden=true;
}
