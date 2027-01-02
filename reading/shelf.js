const shelf=document.querySelector('.reading-shelf, .reading-book-page');
const groups=[...shelf.querySelectorAll('.reading-group')];
if(shelf.matches('.reading-shelf')){
  const cards=[...shelf.querySelectorAll('.reading-card')];
  const buttons=[...shelf.querySelectorAll('.reading-state-tabs button')];
  const search=shelf.querySelector('input[type=search]');
  const empty=shelf.querySelector('.reading-empty');
  const summary=shelf.querySelector('.reading-search-summary');
  const pagination=shelf.querySelector('.reading-pagination');
  const nav=pagination.querySelector('nav');
  const [previousIcon,dotsIcon,nextIcon]=pagination.querySelector('template').content.children;
  const pageSize=10;
  let status=buttons.find(button=>button.getAttribute('aria-pressed')==='true').dataset.filter;
  let currentPage=1;

  function pageLink(number,label,icon,disabled=false){
    const link=document.createElement('a');
    link.className='page-link';
    link.setAttribute('aria-label',label);
    link.append(icon ? icon.cloneNode(true) : String(number));
    if(disabled){
      link.classList.add('disabled');
      link.setAttribute('aria-disabled','true');
    }else if(number===currentPage){
      link.classList.add('current');
      link.setAttribute('aria-current','page');
    }else{
      link.href='#';
      link.dataset.page=number;
    }
    return link;
  }

  function renderPagination(total){
    pagination.hidden=total<=1;
    nav.replaceChildren();
    if(total<=1)return;
    nav.append(pageLink(currentPage-1,'上一页',previousIcon,currentPage===1));
    let previous=0;
    const numbers=[...new Set([1,currentPage-1,currentPage,currentPage+1,total])]
      .filter(number=>number>=1&&number<=total).sort((a,b)=>a-b);
    for(const number of numbers){
      if(number-previous>1){
        const dots=document.createElement('span');
        dots.className='page-link pagination-link';
        dots.setAttribute('aria-hidden','true');
        dots.append(dotsIcon.cloneNode(true));
        nav.append(dots);
      }
      nav.append(pageLink(number,'第 '+number+' 页'));
      previous=number;
    }
    nav.append(pageLink(currentPage+1,'下一页',nextIcon,currentPage===total));
  }

  function updateFilter(){
    const query=search.value.trim().toLowerCase();
    const matches=cards.filter(card=>query
      ? card.dataset.search.toLowerCase().includes(query)
      : card.dataset.status===status);
    for(const button of buttons){
      const active=!query&&button.dataset.filter===status;
      button.setAttribute('aria-pressed',String(active));
      button.classList.toggle('active',active);
    }
    summary.hidden=!query;
    summary.textContent=query ? '搜索结果 · '+matches.length+' 本' : '';
    const offset=(currentPage-1)*pageSize;
    const visible=new Set(matches.slice(offset,offset+pageSize));
    for(const card of cards)card.hidden=!visible.has(card);
    empty.hidden=matches.length>0;
    renderPagination(Math.ceil(matches.length/pageSize));
  }

  function resetPage(){
    currentPage=1;
    updateFilter();
  }

  for(const button of buttons)button.addEventListener('click',()=>{
    status=button.dataset.filter;
    search.value='';
    resetPage();
  });
  search.addEventListener('input',resetPage);
  nav.addEventListener('click',event=>{
    const link=event.target.closest('[data-page]');
    if(!link)return;
    event.preventDefault();
    currentPage=Number(link.dataset.page);
    updateFilter();
    shelf.scrollIntoView({block:'start'});
  });
  updateFilter();
}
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
  document.addEventListener('DOMContentLoaded', () => {
    prepareBook();
    document.documentElement.classList.remove('reading-excerpts-preparing');
  }, {once:true});
}
for(const image of shelf.querySelectorAll('.reading-cover img')){
  image.addEventListener('error',()=>{image.hidden=true;});
  if(image.complete&&!image.naturalWidth)image.hidden=true;
}
