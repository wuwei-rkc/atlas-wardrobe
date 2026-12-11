/* 设计衣橱 · 独立版 API 客户端
 * 提供与工作台 window.api 同名的接口，但改为浏览器直连用户自填的 OpenAI 兼容服务。
 * 所有配置存在 localStorage，密钥只在本机浏览器内使用，不上传、不写入仓库。
 */
(() => {
  'use strict';

  const CFG_KEY = 'wardrobe.api.config';
  const MODELS_KEY = 'wardrobe.api.models';

  const DEFAULT_CONFIG = {
    baseUrl: '',
    apiKey: '',
    imageModel: '',
    videoModel: '',
    audioModel: '',
    chatModel: ''
  };

  function readConfig() {
    try {
      return { ...DEFAULT_CONFIG, ...JSON.parse(localStorage.getItem(CFG_KEY) || '{}') };
    } catch (_) {
      return { ...DEFAULT_CONFIG };
    }
  }

  function saveConfig(patch) {
    const next = { ...readConfig(), ...patch };
    localStorage.setItem(CFG_KEY, JSON.stringify(next));
    return next;
  }

  function trimBase(base) {
    return String(base || '').trim().replace(/\/+$/, '');
  }

  function headers(cfg) {
    const h = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) h.Authorization = 'Bearer ' + cfg.apiKey;
    return h;
  }

  function friendlyError(status, text) {
    if (status === 401) return 'API Key 无效或已过期（401）';
    if (status === 403) return '没有权限访问该模型（403）';
    if (status === 429) return '请求过于频繁，请稍后重试（429）';
    if (status >= 500) return `服务暂时不可用（${status}）`;
    return String(text || '请求失败');
  }

  async function requestJson(path, body, timeoutMs = 180000) {
    const cfg = readConfig();
    const base = trimBase(cfg.baseUrl);
    if (!base) throw new Error('请先在「API 设置」中填写服务地址');
    if (!cfg.apiKey) throw new Error('请先在「API 设置」中填写 API Key');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(base + path, {
        method: 'POST',
        headers: headers(cfg),
        body: JSON.stringify(body),
        signal: controller.signal
      });
      let data = null;
      try { data = await res.json(); } catch (_) {}
      if (!res.ok) throw new Error(friendlyError(res.status, data?.error?.message || data?.error || res.statusText));
      if (data?.error) throw new Error(data.error.message || data.error);
      return data;
    } catch (e) {
      if (e.name === 'AbortError') throw new Error('请求超时，请检查服务地址或稍后重试');
      if (e.message && /Failed to fetch|NetworkError/i.test(e.message)) throw new Error('无法连接服务，请检查地址、网络与 CORS 设置');
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- 模型列表 ----------
  // 独立版不自动拉取远程模型（多数服务不提供列表接口且会带来 CORS 问题），
  // 改为读取用户在设置面板里填写/保存的模型清单。
  function defaultModels() {
    const cfg = readConfig();
    const model = (id, category, name) => id ? {
      id, name: name || id, category, enabled: true,
      fields: [{ key: 'prompt', type: 'textarea', required: true }],
      billing: { priceText: '按服务商计费' }
    } : null;
    return [
      model(cfg.chatModel, 'chat', cfg.chatModel),
      model(cfg.imageModel, 'text-to-image', cfg.imageModel),
      model(cfg.videoModel, 'text-to-video', cfg.videoModel),
      model(cfg.audioModel, 'text-to-audio', cfg.audioModel)
    ].filter(Boolean);
  }

  function getModels() {
    try {
      const saved = JSON.parse(localStorage.getItem(MODELS_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (_) {}
    return defaultModels();
  }

  function saveModels(models) {
    localStorage.setItem(MODELS_KEY, JSON.stringify(models));
  }

  async function canvasListModels() {
    return { ok: true, models: getModels() };
  }

  function canvasDefaultValues() {
    return { ok: true, values: {} };
  }

  // ---------- 文字生成 ----------
  async function modelChat(params) {
    const cfg = readConfig();
    const model = params.modelId || cfg.chatModel;
    if (!model) return { ok: false, error: '请在「API 设置」中填写文字模型' };
    try {
      const data = await requestJson('/chat/completions', {
        model,
        messages: params.messages || [],
        stream: false
      });
      const text = data?.choices?.[0]?.message?.content;
      if (!text) return { ok: false, error: '模型未返回正文' };
      return { ok: true, text, modelName: model };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  // ---------- 图像生成 ----------
  // 优先使用 /images/generations（OpenAI 标准）。若服务返回任务 id，则进入轮询。
  async function canvasSubmitJob(params) {
    const cfg = readConfig();
    const modelId = params.modelId || cfg.imageModel;
    const prompt = extractPrompt(params.values);
    if (!modelId) return { ok: false, error: '请在「API 设置」中填写图像/视频/音频模型' };
    try {
      const body = { model: modelId, prompt };
      const image = pickImage(params.values);
      if (image) body.image = image;
      const data = await requestJson('/images/generations', body, 300000);

      // 情况 A：直接返回图片 URL
      const direct = normalizeFiles(data);
      if (direct.length) {
        jobs.set('local-' + Date.now(), { status: 'succeeded', pct: 100, results: direct });
        const id = 'local-' + Date.now();
        return { ok: true, jobId: id };
      }

      // 情况 B：返回任务 id，需要轮询 /images/jobs/{id} 或 /tasks/{id}
      const jobId = data?.id || data?.task_id || data?.taskId || data?.job_id;
      if (jobId) {
        jobs.set(jobId, {
          status: data.status === 'succeeded' || data.status === 'success' ? 'succeeded' : 'queued',
          pct: 0, results: [], remote: true, modelId
        });
        return { ok: true, jobId };
      }

      return { ok: false, error: '服务未返回图片或任务编号，请检查模型是否支持图像生成' };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  function extractPrompt(values) {
    if (!values) return '';
    for (const key of ['prompt', 'text', 'text_prompt']) {
      if (typeof values[key] === 'string' && values[key].trim()) return values[key];
    }
    return Object.values(values).find(v => typeof v === 'string' && v.length > 20) || '';
  }

  function pickImage(values) {
    if (!values) return '';
    for (const key of ['image', 'images', 'input_image']) {
      const v = values[key];
      if (typeof v === 'string') return v;
      if (Array.isArray(v) && v.length) return v[0];
    }
    return '';
  }

  function normalizeFiles(data) {
    const out = [];
    const push = item => {
      if (typeof item === 'string') out.push({ type: 'file', url: item });
      else if (item?.url) out.push({ type: 'file', url: item.url });
      else if (item?.b64_json) out.push({ type: 'file', url: 'data:image/png;base64,' + item.b64_json });
    };
    const list = data?.data || data?.images || data?.results || [];
    if (Array.isArray(list)) list.forEach(push);
    return out;
  }

  const jobs = new Map();

  async function canvasGetJob(jobId) {
    const job = jobs.get(jobId);
    if (!job) return { ok: false, error: '任务不存在' };
    if (!job.remote || job.status === 'succeeded') return { ok: true, job };
    try {
      const cfg = readConfig();
      const base = trimBase(cfg.baseUrl);
      const res = await fetch(base + '/images/jobs/' + encodeURIComponent(jobId), { headers: headers(cfg) });
      if (!res.ok) throw new Error('查询任务失败（' + res.status + '）');
      const data = await res.json();
      const status = String(data.status || '').toLowerCase();
      job.status = ['succeeded', 'success', 'completed'].includes(status) ? 'succeeded'
        : ['failed', 'cancelled'].includes(status) ? status : 'running';
      job.pct = Number(data.pct || data.progress || 0) || 0;
      job.step = data.step || status;
      job.message = data.message || '';
      job.error = data.error || '';
      const files = normalizeFiles(data);
      if (files.length) job.results = files;
      return { ok: true, job };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  // ---------- 结果下载 ----------
  async function canvasOpenResult(pathOrUrl) {
    if (!pathOrUrl) return;
    const url = String(pathOrUrl);
    if (/^data:/.test(url) || /^https?:/.test(url)) {
      window.open(url, '_blank', 'noopener');
      return;
    }
    // 本地画布路径在独立版中无意义，忽略即可
  }

  // ---------- 设计包：改为浏览器 fetch ----------
  async function designReadPack(url) {
    const value = String(url || '').trim();
    if (!/^https?:\/\//i.test(value)) throw new Error('请填写 http(s) 开头的设计包地址');
    const res = await fetch(value, { mode: 'cors' });
    if (!res.ok) throw new Error('读取失败（' + res.status + '）');
    const text = await res.text();
    if (text.length > 300000) throw new Error('设计包超过大小限制');
    return { source: value, text };
  }

  // ---------- 图库：独立版禁用本地目录能力，使用纯前端公开图库 ----------
  async function designListGallery(source, kind) {
    if (source !== 'online') {
      return { ok: false, error: '独立网页版不支持读取本地图库，请使用在线图库或上传参考图' };
    }
    if (!window.DesignGalleryOnline) {
      return { ok: false, error: '在线图库模块未加载' };
    }
    return window.DesignGalleryOnline.list(kind);
  }

  async function designPickGallery() {
    return { canceled: true, error: '独立网页版不支持选择本地目录' };
  }

  // ---------- 设置：改为 localStorage ----------
  async function getSettings() {
    let theme = 'light';
    try { theme = localStorage.getItem('wardrobe.theme') || 'light'; } catch (_) {}
    return { theme };
  }

  async function saveSettings(patch) {
    if (patch && patch.theme) localStorage.setItem('wardrobe.theme', patch.theme);
    return { ok: true };
  }

  // 暴露给用户设置面板
  window.WardrobeAPI = {
    readConfig, saveConfig, getModels, saveModels,
    testConnection: async () => {
      const cfg = readConfig();
      const model = cfg.chatModel || cfg.imageModel || cfg.textModel;
      if (!model) return { ok: false, error: '请先填写至少一个模型名称' };
      try {
        const data = await requestJson('/chat/completions', {
          model, messages: [{ role: 'user', content: 'ping' }], stream: false, max_tokens: 4
        }, 20000);
        return { ok: true, model };
      } catch (e) {
        return { ok: false, error: e.message };
      }
    }
  };

  // 与工作台 window.api 同名接口，design.js 无需感知差异
  window.api = {
    getSettings,
    saveSettings,
    canvasListModels,
    canvasDefaultValues,
    modelChat,
    canvasSubmitJob,
    canvasGetJob,
    canvasOpenResult,
    designReadPack,
    designListGallery,
    designPickGallery
  };
})();
