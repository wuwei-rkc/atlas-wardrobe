/* 设计衣橱 · 独立版在线图库
 * 数据源：anhao/ai-pose-gallery-zh（公开 GitHub 仓库）。
 * 仅读取公开 JSON 索引与图片，过滤敏感标记条目；不含本地路径或私有数据。
 */
(() => {
  'use strict';

  const BASE = 'https://raw.githubusercontent.com/anhao/ai-pose-gallery-zh/main/';
  const CATALOGS = {
    poses: ['pose', '姿势名称', 'ポーズ名'],
    clothes: ['costume', '服装名称', '衣装名'],
    portraits: ['portrait', '标题', 'タイトル']
  };
  // 黑名单：命中任一即剔除（含来源仓库安全模式排除的成人向分类）
  const EXCLUDE = /nsfw|sexy|性感|セクシー|成人|内衣|下着|lingerie|nude|18\+|挤胸|事业线|泳装|水着|缠绵|couple|特殊/i;
  // 姿势安全白名单：仅放行来源仓库「全身单人・标准系」的 9 类姿势
  const POSE_SAFE = /侧坐・女孩坐|前倾|后仰・挺背|坐姿|扭身|站姿|趴卧|跪立|蹲姿/;
  const cache = new Map();

  function imagePath(value, folder) {
    if (typeof value !== 'string' || !value.startsWith(folder + '/')) return '';
    const parts = value.split('/');
    if (!parts.every(p => /^[a-z\d_.-]+$/i.test(p) && p !== '.' && p !== '..')) return '';
    return /\.(png|jpe?g|webp)$/i.test(value) ? value : '';
  }

  async function list(kind) {
    if (!Object.prototype.hasOwnProperty.call(CATALOGS, kind)) {
      return { ok: false, error: '未知图库分类' };
    }
    if (cache.has(kind)) return { ok: true, entries: cache.get(kind) };
    const [key, nameKey, originalNameKey] = CATALOGS[kind];
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      let response;
      try {
        response = await fetch(BASE + 'data/' + key + '-zh.json', {
          signal: controller.signal, redirect: 'error'
        });
      } finally {
        clearTimeout(timer);
      }
      if (!response.ok) return { ok: false, error: '在线索引读取失败（HTTP ' + response.status + '）' };
      const rows = await response.json();
      if (!Array.isArray(rows)) return { ok: false, error: '图库索引格式不受支持' };

      const entries = [];
      // 白名单失效保护：若上游分类重命名导致零匹配，退化为仅用黑名单，避免图库被清空
      const useWhitelist = kind === 'poses' && rows.some(r => r && POSE_SAFE.test(String(r['分类'] || '')));
      for (const row of rows) {
        if (!row || typeof row.id !== 'string') continue;
        const tags = [row[originalNameKey], row.id, row['体系'], row['系統'], row['分类'], row['分区'], row['标签'], row['检索'], row[nameKey]].flat().join(' ');
        if (row.nsfw === true || row['成人向'] === true || EXCLUDE.test(tags)) continue;
        // 姿势库额外用安全分类白名单，杜绝成人向分类混入
        if (useWhitelist && !POSE_SAFE.test(String(row['分类'] || ''))) continue;
        const thumb = imagePath(row['缩略图'] || row['サムネ'], 'thumbs');
        const image = imagePath(row['原图'] || row['原寸'] || row['预览图'], 'img');
        if (!thumb || !image) continue;
        entries.push({
          id: row.id,
          name: String(row[nameKey] || row[originalNameKey] || row.id),
          detail: [row['分类'] || row['分類'] || row['分区'], row['角度'] || row['アングル'], row['发型名称']].filter(Boolean).join(' · '),
          search: tags,
          thumb: BASE + thumb,
          image: BASE + image
        });
      }
      cache.set(kind, entries);
      return { ok: true, entries };
    } catch (e) {
      return { ok: false, error: '连接在线图库失败：' + (e.message || e) };
    }
  }

  window.DesignGalleryOnline = { list };
})();
