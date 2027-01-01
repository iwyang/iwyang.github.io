const shelf=document.querySelector('.reading-shelf, .reading-book-page');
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
  const layouts=new Map();
  updateShuoshuoTimes(shelf);
  function prepareBook(){
    const group=groups.find(item=>'#'+item.id===location.hash);
    if(!group)return;
    const pages=[...group.querySelectorAll('.reading-excerpt-page')];
    const number=Number(new URLSearchParams(location.search).get('page'));
    const selected=pages[Number.isInteger(number)&&number>0&&number<=pages.length?number-1:0];
    for(const page of pages)page.hidden=page!==selected;
    const list=selected.querySelector('.shuoshuo-list');
    if(!layouts.has(list)){
      const [left,right]=list.querySelectorAll('.waterfall-column');
      const cards=[...left.querySelectorAll('.shuoshuo-card')];
      const layout=createShuoshuoLayout(list,left,right,cards);
      layouts.set(list,layout);
      for(const image of list.querySelectorAll('img')){
        if(!image.complete){
          image.addEventListener('load',prepareBook,{once:true});
          image.addEventListener('error',prepareBook,{once:true});
        }
      }
    }
    const layout=layouts.get(list);
    initShuoshuoExpand(list,layout);
    layout();
  }
  window.addEventListener('hashchange',()=>{
    prepareBook();
    window.scrollTo(0,0);
  });
  window.addEventListener('resize',prepareBook);
  window.addEventListener('load',prepareBook,{once:true});
  requestAnimationFrame(prepareBook);
}
for(const image of shelf.querySelectorAll('.reading-cover img')){
  image.addEventListener('error',()=>{image.hidden=true;});
  if(image.complete&&!image.naturalWidth)image.hidden=true;
}
