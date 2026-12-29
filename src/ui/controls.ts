export const flex = (el: HTMLElement) => el.createEl('div', { cls: 'pl-flex' });
export const group = (el: HTMLElement, title: string) => {
  el.createEl('h4', { text: title });
  return el.createEl('section', { cls: 'pl-settings-group' });
};
export function button(el: HTMLElement, text: string, fn: () => void, cls = '') {
  const b = el.createEl('button', { text, cls });
  b.type = 'button';
  b.onclick = fn;
  return b;
}
export function line(el: HTMLElement, text: string) {
  const l = el.createEl('label', { cls: 'pl-setting-row' });
  l.createEl('span', { text });
  return l;
}
export function input(
  el: HTMLElement,
  title: string,
  value: string | number | undefined,
  change: (s: string) => void,
  num = false,
) {
  const i = line(el, title).createEl('input', { type: num ? 'number' : 'text' });
  i.value = String(value ?? '');
  i.oninput = () => change(i.value);
  return i;
}
export function check(el: HTMLElement, title: string, on: boolean, fn: (on: boolean) => void) {
  const b = line(el, title).createEl('input', { type: 'checkbox' });
  b.checked = on;
  b.onchange = () => fn(b.checked);
  return b;
}
export function select(
  el: HTMLElement,
  title: string,
  items: Record<string, string>,
  current: string,
  fn: (s: string) => void,
) {
  const s = line(el, title).createEl('select');
  for (const [v, label] of Object.entries(items)) s.add(new Option(label, v));
  s.value = current;
  s.onchange = () => fn(s.value);
  return s;
}
export function reorder(
  el: HTMLElement,
  items: string[],
  key: string,
  apply: (items: string[], from: string) => void,
) {
  const move = (from: string, to: number) => {
    const old = items.indexOf(from);
    if (old < 0 || old === to || to < 0 || to >= items.length) return;
    const next = items.slice();
    next.splice(old, 1);
    next.splice(to, 0, from);
    apply(next, from);
  };
  const pos = items.indexOf(key);
  el.draggable = true;
  if (el.classList.contains('pl-fm-row')) {
    el.dataset.orderKey = key;
    const grip = el.createEl('span', { cls: 'pl-touch-sort', text: '≡', attr: { title: '拖动排序' } });
    grip.onpointerdown = (e) => {
      if (e.pointerType === 'mouse') return;
      grip.setPointerCapture(e.pointerId);
      let over: HTMLElement | null = null;
      grip.onpointermove = (ev) => {
        over?.classList.remove('pl-drop');
        over =
          el.ownerDocument.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-order-key]') ??
          null;
        over?.classList.add('pl-drop');
      };
      grip.onlostpointercapture = () => {
        over?.classList.remove('pl-drop');
        grip.onpointermove = null;
      };
      grip.onpointerup = () => {
        if (over) move(key, items.indexOf(over.dataset.orderKey!));
      };
    };
  }
  el.ondragstart = (e) => {
    e.stopPropagation();
    e.dataTransfer?.setData('text/plain', key);
  };
  el.ondragover = (e) => e.preventDefault();
  el.ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    move(e.dataTransfer?.getData('text/plain') ?? '', pos);
  };
  for (const [symbol, d] of [
    ['↑', -1],
    ['↓', 1],
  ] as const) {
    const b = button(el, symbol, () => move(key, pos + d));
    b.disabled = pos + d < 0 || pos + d >= items.length;
    b.title = d === 1 ? '下移' : '上移';
  }
}

export function attributeInput(
  host: HTMLElement,
  input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  f: import('../domain/config').Field,
  grid = false,
  optionAdded?: () => void,
) {
  if (!f.format || input.tagName !== 'INPUT') return;
  const el = input as HTMLInputElement;
  if (f.format === 'number') el.inputMode = 'decimal';
  if (f.format === 'url') el.inputMode = 'url';
  const choices = f.format === 'toggle' ? ['是', '否'] : f.options?.filter((v) => !f.inactive?.includes(v));
  if (choices && f.format !== 'multi') {
    const list = host.createEl('datalist');
    list.id = 'pl-' + crypto.randomUUID();
    for (const v of choices) list.createEl('option').value = v;
    el.setAttribute('list', list.id);
  }
  if (f.format === 'multi') {
    const tags = host.createEl('span', { cls: 'pl-choices' });
    if (grid) tags.onmousedown = (e) => e.preventDefault();
    const sync = () => {
      for (const b of tags.querySelectorAll('button:not(.mod-cta)'))
        b.setAttribute('aria-pressed', String(el.value.split('、').includes(b.textContent!)));
    };
    for (const v of choices ?? [])
      button(tags, v, () => {
        const set = new Set(el.value.split('、').filter(Boolean));
        if (set.has(v)) set.delete(v);
        else set.add(v);
        el.value = [...set].join('、');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
    for (const b of tags.querySelectorAll('button')) b.style.color = f.optionColors?.[b.textContent!] ?? '';
    el.addEventListener('input', sync);
    sync();
  }
  if (!grid && ['color', 'date', 'month', 'datetime'].includes(f.format)) {
    const picker = host.createEl('input', {
      type: f.format === 'datetime' ? 'datetime-local' : f.format,
      attr: { 'aria-label': '选择' + f.label },
    });
    const sync = () => {
      picker.value = el.value || (f.format === 'color' ? '#000000' : '');
    };
    sync();
    el.addEventListener('input', sync);
    picker.onchange = () => {
      el.value = picker.value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
  }
  if (optionAdded && f.options && (f.format === 'multi' || f.format === 'single')) {
    const add = button(
      host,
      '＋ 新选项',
      () => {
        add.hidden = true;
        const box = host.createEl('div', { cls: 'pl-choices' });
        const name = box.createEl('input', { type: 'text', attr: { placeholder: '新选项名称' } });
        const cancel = () => {
          box.remove();
          add.hidden = false;
        };
        const submit = () => {
          const value = name.value.trim();
          if (!value || /[,，、\r\n]/.test(value) || f.options!.includes(value)) {
            name.setCustomValidity('请输入不重复的有效选项');
            name.reportValidity();
            return;
          }
          f.options!.push(value);
          optionAdded();
          const current = f.format === 'multi' ? el.value.split('、').filter(Boolean) : [];
          el.value = [...new Set([...current, value])].join('、');
          el.dispatchEvent(new Event('input', { bubbles: true }));
          cancel();
          el.focus();
        };
        name.oninput = () => name.setCustomValidity('');
        name.onkeydown = (e) => {
          if (!e.isComposing && ['Enter', 'Escape'].includes(e.key)) {
            e.preventDefault();
            e.stopPropagation();
            if (e.key === 'Enter') submit();
            else cancel();
          }
        };
        button(box, '创建并选中', submit);
        button(box, '取消', cancel);
        name.focus();
      },
      'pl-field-more',
    );
  }
  const hint = {
    image: '仓库内图片路径',
    images: '每行一张仓库图片',
    month: 'YYYY-MM',
    datetime: 'YYYY-MM-DDTHH:mm',
    percent: '输入 15 或 15%',
    multi: '用顿号分隔 · ' + choices?.join('、'),
    date: 'YYYY-MM-DD',
    color: '#RRGGBB',
    url: 'https://',
    number: '输入数字',
    single: '请选择',
    toggle: '是 / 否',
  }[f.format];
  if (!el.placeholder || el.placeholder === '手动填写') el.placeholder = hint;
  el.title = hint;
}
