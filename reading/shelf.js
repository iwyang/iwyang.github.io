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
  updateShuoshuoTimes(shelf);
  function prepareBook(){
    const group=groups.find(item=>'#'+item.id===location.hash);
    if(!group)return;
    const pages=[...group.querySelectorAll('.reading-excerpt-page')];
    const number=Number(new URLSearchParams(location.search).get('page'));
    const selected=pages[Number.isInteger(number)&&number>0&&number<=pages.length?number-1:0];
    for(const page of pages)page.hidden=page!==selected;
    initShuoshuoExpand(selected);
  }
  window.addEventListener('hashchange',prepareBook);
  window.addEventListener('popstate',prepareBook);
  shelf.addEventListener('click',event=>{
    const link=event.target.closest('.shuoshuo-pagination a');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const url=new URL(link.href);
    if(url.origin!==location.origin||url.pathname!==location.pathname||url.hash!==location.hash)return;
    event.preventDefault();
    history.pushState(null,'',url);
    prepareBook();
    window.scrollTo(0,0);
  });
  window.addEventListener('resize',prepareBook);
  window.addEventListener('load',prepareBook,{once:true});
  prepareBook();
  document.documentElement.classList.remove('reading-excerpts-loading');
}
for(const image of shelf.querySelectorAll('.reading-cover img')){
  image.addEventListener('error',()=>{image.hidden=true;});
  if(image.complete&&!image.naturalWidth)image.hidden=true;
}
