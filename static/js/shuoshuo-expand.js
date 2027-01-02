function initShuoshuoExpand(container, relayout = () => {}) {
    const previewHeight = container.matches('.reading-book-standalone') ? 300 : 320;
    for (const content of container.querySelectorAll('.shuoshuo-content')) {
        if (content.nextElementSibling?.matches('.shuoshuo-expand-btn') || content.scrollHeight <= previewHeight) continue;
        const card = content.closest('.shuoshuo-card, .reading-excerpt-card');
        if (!card) continue;

        content.classList.add('is-collapsed');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'shuoshuo-expand-btn';
        button.setAttribute('aria-expanded', 'false');
        button.innerHTML = '<span>展开全文</span><div aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div>';
        content.after(button);

        let scrollBeforeExpand;
        button.addEventListener('click', () => {
            const top = card.getBoundingClientRect().top;
            const collapsed = content.classList.toggle('is-collapsed');
            content.classList.toggle('is-expanded', !collapsed);
            button.setAttribute('aria-expanded', String(!collapsed));
            button.querySelector('span').textContent = collapsed ? '展开全文' : '收起';
            button.querySelector('svg').style.transform = collapsed ? '' : 'rotate(180deg)';
            if (!collapsed) scrollBeforeExpand = window.scrollY;
            relayout();

            if (collapsed && scrollBeforeExpand !== undefined) {
                if (Math.abs(window.scrollY - scrollBeforeExpand) > 4) {
                    window.scrollTo({top: scrollBeforeExpand, behavior: 'smooth'});
                }
                scrollBeforeExpand = undefined;
            } else {
                window.scrollTo({top: window.scrollY + card.getBoundingClientRect().top - top, behavior: 'instant'});
            }
        });
    }
}

function createShuoshuoLayout(container, left, right, cards) {
    return () => {
        if (window.innerWidth <= 768) {
            left.append(...cards);
        } else {
            left.replaceChildren();
            right.replaceChildren();
            for (const card of cards) {
                (left.offsetHeight <= right.offsetHeight ? left : right).appendChild(card);
            }
        }
        container.style.opacity = 1;
    };
}

function updateShuoshuoTimes(container) {
    const now = new Date();
    container.querySelectorAll('.shuoshuo-time, .shuoshuo-updated-time').forEach(el => {
        const dateStr = el.getAttribute('datetime');
        if (!dateStr) return;
        const date = new Date(dateStr);
        const diff = (now - date) / 1000;

        if (!el.hasAttribute('title')) {
            const exactTime = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
            el.setAttribute('title', (el.classList.contains('shuoshuo-updated-time') ? "更新于 " : "发布于 ") + exactTime);
        }

        let text = '刚刚';
        if (diff >= 31536000) text = Math.floor(diff / 31536000) + ' 年前';
        else if (diff >= 2592000) text = Math.floor(diff / 2592000) + ' 个月前';
        else if (diff >= 86400) text = Math.floor(diff / 86400) + ' 天前';
        else if (diff >= 3600) text = Math.floor(diff / 3600) + ' 小时前';
        else if (diff >= 60) text = Math.floor(diff / 60) + ' 分钟前';

        (el.querySelector('span') || el).innerText = text;
    });
}
