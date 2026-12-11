/* 设计衣橱 · API 设置面板
 * 用户在此填写自己的 OpenAI 兼容服务地址、密钥与模型名。
 * 配置仅存本机 localStorage，不随仓库分发。
 */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);

  function ensureDialog() {
    if ($('aw-settings')) return $('aw-settings');
    const dlg = document.createElement('dialog');
    dlg.id = 'aw-settings';
    dlg.className = 'aw-settings';
    dlg.innerHTML = `
      <form method="dialog" class="aw-set-head">
        <div><b>API 设置</b><small>填写你自己的模型服务，配置仅保存在本机浏览器</small></div>
        <button class="dw-btn sm" value="close" aria-label="关闭">关闭</button>
      </form>
      <div class="aw-set-body">
        <div class="dw-field">
          <label for="aw-base">服务地址 Base URL</label>
          <input id="aw-base" type="url" placeholder="https://your-api.com/v1" autocomplete="off">
          <small>OpenAI 兼容地址，通常形如 https://xxx/v1</small>
        </div>
        <div class="dw-field">
          <label for="aw-key">API Key</label>
          <input id="aw-key" type="password" placeholder="sk-..." autocomplete="off">
          <small>密钥只存在本机 localStorage，不会上传到任何地方</small>
        </div>
        <div class="aw-set-grid">
          <div class="dw-field"><label for="aw-chat">文字模型</label><input id="aw-chat" placeholder="如 qwen-plus / gpt-4o-mini"></div>
          <div class="dw-field"><label for="aw-image">图像模型</label><input id="aw-image" placeholder="如 wanx2.1-t2i-turbo"></div>
          <div class="dw-field"><label for="aw-video">视频模型</label><input id="aw-video" placeholder="选填"></div>
          <div class="dw-field"><label for="aw-audio">音频模型</label><input id="aw-audio" placeholder="选填"></div>
        </div>
        <div class="aw-set-actions">
          <button class="dw-primary" id="aw-test" type="button">测试连接</button>
          <button class="dw-btn" id="aw-save" type="button">保存设置</button>
          <span id="aw-status" role="status"></span>
        </div>
        <p class="aw-set-note">提示：浏览器直连要求服务商支持 CORS。若测试失败，通常是服务商未开放跨域，可改用本地部署的中转服务。</p>
      </div>`;
    document.body.appendChild(dlg);
    return dlg;
  }

  function fill() {
    const c = window.WardrobeAPI.readConfig();
    $('aw-base').value = c.baseUrl || '';
    $('aw-key').value = c.apiKey || '';
    $('aw-chat').value = c.chatModel || '';
    $('aw-image').value = c.imageModel || '';
    $('aw-video').value = c.videoModel || '';
    $('aw-audio').value = c.audioModel || '';
  }

  function collect() {
    return {
      baseUrl: $('aw-base').value.trim(),
      apiKey: $('aw-key').value.trim(),
      chatModel: $('aw-chat').value.trim(),
      imageModel: $('aw-image').value.trim(),
      videoModel: $('aw-video').value.trim(),
      audioModel: $('aw-audio').value.trim()
    };
  }

  function status(msg, ok) {
    const el = $('aw-status');
    el.textContent = msg;
    el.style.color = ok === true ? 'var(--dw-accent)' : ok === false ? '#c0392b' : 'inherit';
  }

  function init() {
    const dlg = ensureDialog();
    const originalBtn = $('dw-back');
    if (originalBtn) {
      originalBtn.title = 'API 设置';
      originalBtn.setAttribute('aria-label', 'API 设置');
      originalBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.94 19.3a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.57 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.94a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.57a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.06 4.7a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.43 9c.13.4.5.7.94.7H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.3z"/></svg>';
      originalBtn.onclick = () => { fill(); dlg.showModal(); };
    }
    // 没有返回按钮时，往顶栏补一个设置入口
    else {
      const top = document.querySelector('.dw-top');
      if (top) {
        const btn = document.createElement('button');
        btn.className = 'dw-btn';
        btn.id = 'dw-api-settings';
        btn.textContent = 'API 设置';
        btn.onclick = () => { fill(); dlg.showModal(); };
        top.insertBefore(btn, top.firstChild);
      }
    }

    $('aw-save').onclick = () => {
      const patch = collect();
      if (!patch.baseUrl) { status('请填写服务地址', false); return; }
      window.WardrobeAPI.saveConfig(patch);
      window.WardrobeAPI.saveModels([
        patch.chatModel && { id: patch.chatModel, name: patch.chatModel, category: 'chat', enabled: true, fields: [{ key: 'prompt', type: 'textarea', required: true }], billing: { priceText: '按服务商计费' } },
        patch.imageModel && { id: patch.imageModel, name: patch.imageModel, category: 'text-to-image', enabled: true, fields: [{ key: 'prompt', type: 'textarea', required: true }], billing: { priceText: '按服务商计费' } },
        patch.videoModel && { id: patch.videoModel, name: patch.videoModel, category: 'text-to-video', enabled: true, fields: [{ key: 'prompt', type: 'textarea', required: true }], billing: { priceText: '按服务商计费' } },
        patch.audioModel && { id: patch.audioModel, name: patch.audioModel, category: 'text-to-audio', enabled: true, fields: [{ key: 'prompt', type: 'textarea', required: true }], billing: { priceText: '按服务商计费' } }
      ].filter(Boolean));
      status('已保存到本机', true);
      setTimeout(() => location.reload(), 500);
    };

    $('aw-test').onclick = async () => {
      const patch = collect();
      window.WardrobeAPI.saveConfig(patch);
      status('测试连接中…', null);
      const r = await window.WardrobeAPI.testConnection();
      status(r.ok ? '连接成功：' + r.model : '失败：' + r.error, r.ok);
    };

    // 首次使用且未配置时自动弹出
    const c = window.WardrobeAPI.readConfig();
    if (!c.baseUrl || !c.apiKey) {
      fill();
      dlg.showModal();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
