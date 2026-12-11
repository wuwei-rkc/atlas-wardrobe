'use strict';

window.bindDesignGallery = function bindDesignGallery(onSelect) {
  const $ = id => document.getElementById('dw-gallery-' + id);
  const dialog = document.getElementById('dw-gallery');
  const cache = new Map();
  let entries = [];
  let visible = 24;
  let request = 0;
  let localName = '';
  let loading = false;

  function render() {
    const query = $('search').value.trim().toLowerCase();
    const matches = entries.filter(item => (item.name + ' ' + item.search).toLowerCase().includes(query));
    const grid = $('grid');
    grid.replaceChildren();
    for (const item of matches.slice(0, visible)) {
      const button = document.createElement('button');
      button.type = 'button';
      const img = document.createElement('img');
      img.src = item.thumb;
      img.loading = 'lazy';
      img.alt = '';
      const title = document.createElement('strong');
      title.textContent = item.name;
      const detail = document.createElement('small');
      detail.textContent = item.detail;
      button.append(img, title, detail);
      button.addEventListener('click', () => {
        onSelect($('kind').value, { ...item, source: $('source').value });
        dialog.close();
      });
      grid.append(button);
    }
    $('more').hidden = matches.length <= visible;
    return matches.length;
  }

  async function load() {
    const id = ++request;
    const source = $('source').value;
    const kind = $('kind').value;
    if ($('pick')) $('pick').hidden = true;
    $('search').value = '';
    $('search').disabled = true;
    entries = [];
    visible = 24;
    render();
    if (source === 'local' && !localName) {
      $('status').textContent = '请选择含 data、img 和 thumbs 的图库目录。';
      return;
    }
    $('status').textContent = '正在读取索引…';
    const key = source + ':' + kind;
    try {
      if (!cache.has(key)) {
        // 独立版：直接读取公开在线图库，无 window.api / 本地目录依赖
        const result = await window.DesignGalleryOnline.list(kind);
        if (id !== request) return;
        if (!result.ok) throw new Error(result.error || '无法读取图库');
        cache.set(key, result.entries);
      }
      entries = cache.get(key);
      $('search').disabled = false;
      $('status').textContent = (source === 'local' ? localName + ' · ' : '') + render() + ' 条可选素材';
    } catch (error) {
      if (id === request) $('status').textContent = error.message;
    }
  }

  $('open').addEventListener('click', () => { dialog.showModal(); load(); });
  $('close').addEventListener('click', () => dialog.close());
  $('source').addEventListener('change', load);
  $('kind').addEventListener('change', load);
  $('search').addEventListener('input', () => {
    visible = 24;
    $('status').textContent = render() + ' 条匹配素材';
  });
  $('more').addEventListener('click', () => {
    visible += 24;
    render();
    $('grid').children[visible - 24]?.focus();
  });
  // 独立版仅使用在线图库，无本地目录选择入口
};
