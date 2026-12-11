(() => {
  function parse(text, categories, types) {
    if (text.length > 300000) throw new Error('设计包超过大小限制');
    const blocks = [...text.matchAll(/^```(?:design-pack|json)[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gm)];
    const value = JSON.parse(blocks.length === 1 ? blocks[0][1] : text);
    const string = (input, limit) => typeof input === 'string' && input.trim().length <= limit && input.trim();
    const id = input => typeof input === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(input);
    if (!id(value?.id) || !string(value.name, 100) || !Array.isArray(value.items) || !value.items.length || value.items.length > 200) {
      throw new Error('设计包需要 id、name 和 1–200 个 items');
    }
    const seen = new Map();
    const items = value.items.map(item => {
      if (!id(item?.id) || seen.has(item.id) || !categories.includes(item.category) ||
          !string(item.name, 100) || !string(item.detail, 2000)) throw new Error('条目 ID 重复或分类、名称、说明无效');
      const constraints = [];
      if (item.constraints != null) {
        if (!Array.isArray(item.constraints) || item.constraints.length > 15) throw new Error('约束必须是数组');
        for (const rule of item.constraints) {
          if (!id(rule?.key) || !string(rule.value, 100)) throw new Error('约束需要有效的 key 和 value');
          constraints.push({ key: rule.key, value: rule.value.trim() });
        }
      }
      const result = { id: item.id, category: item.category, name: item.name.trim(), detail: item.detail.trim(), constraints };
      if (item.category === 'palettes' && item.tokens != null) {
        result.tokens = {};
        for (const key of ['primary', 'secondary', 'accent', 'background', 'foreground']) {
          if (item.tokens[key] == null) continue;
          if (typeof item.tokens[key] !== 'string' || !/^#[0-9a-f]{6}$/i.test(item.tokens[key])) throw new Error('配色 token 必须是六位十六进制色值');
          result.tokens[key] = item.tokens[key];
        }
      }
      seen.set(item.id, result);
      return result;
    });
    const presets = value.presets ?? [];
    if (!Array.isArray(presets) || presets.length > 50) throw new Error('presets 必须是数组');
    return { id: value.id, name: value.name.trim(), items, presets: presets.map(preset => {
      if (!string(preset?.name, 100) || !Object.hasOwn(types, preset.type) ||
          !Array.isArray(preset.items) || !preset.items.length) throw new Error('预设缺少名称、类型或条目');
      const slots = new Set();
      for (const ref of preset.items) {
        const item = seen.get(ref);
        if (!item || !types[preset.type].slots.includes(item.category) || slots.has(item.category)) throw new Error('预设引用了无效条目或重复槽位');
        slots.add(item.category);
      }
      return { name: preset.name.trim(), type: preset.type, items: preset.items };
    }) };
  }

  function conflict(items) {
    const seen = new Map();
    for (const item of items) {
      for (const rule of item.constraints || []) {
        const previous = seen.get(rule.key);
        if (previous && previous.value !== rule.value) return `「${previous.name}」与「${item.name}」的 ${rule.key} 冲突（${previous.value} / ${rule.value}）`;
        seen.set(rule.key, { name: item.name, value: rule.value });
      }
    }
    return '';
  }

  window.DesignPacks = { parse, conflict };
})();
