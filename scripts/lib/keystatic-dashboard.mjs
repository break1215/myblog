// Keystatic exposes no dashboard card extension. This runs only in local CMS mode.
export function addDashboardLinks() {
  function update() {
    if (!/^\/keystatic\/?$/.test(window.location.pathname)) {
      document.getElementById('local-file-management')?.remove();
      return;
    }
    if (document.getElementById('local-file-management')) return;
    const card = document.querySelector('h3 a[href="/keystatic/collection/blog"]');
    const section = card?.closest('section');
    if (!section) return;
    const area = document.createElement('section');
    area.id = 'local-file-management';
    area.style.cssText = 'margin-top:2rem;padding:1rem 0;color:inherit';
    const heading = document.createElement('h2');
    heading.textContent = '文章文件管理';
    heading.style.cssText = 'font-size:1.25rem;font-weight:600;margin:0 0 .75rem';
    const links = document.createElement('div');
    links.style.cssText = 'display:flex;flex-wrap:wrap;gap:.75rem';
    for (const [label, href] of [['导出文章', '/local-content/'], ['导入文章', '/local-content/import'], ['本地 Markdown 上传', '/local-content/publish']]) {
      const link = document.createElement('a');
      link.textContent = label;
      link.href = href;
      link.style.cssText = 'color:inherit;border:1px solid currentColor;border-radius:.5rem;padding:.5rem .85rem;text-decoration:underline;text-underline-offset:3px';
      links.append(link);
    }
    area.append(heading, links);
    section.after(area);
  }
  new MutationObserver(update).observe(document.documentElement, { childList: true, subtree: true });
  update();
}
