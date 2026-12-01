let nextListId = 0;

export function puzzlePicker(control, { label, toggleLabel, options, onPick, openOnFocus }) {
  const root = document.createElement('div');
  root.className = 'puzzle-picker';
  const list = document.createElement('ul');
  list.className = 'puzzle-options';
  list.id = `puzzle-options-${++nextListId}`;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', label);
  const editable = control.tagName === 'INPUT';
  const maxListHeight = editable ? 240 : 280;
  let choices = [];
  let active = -1;

  control.setAttribute('role', 'combobox');
  control.setAttribute('aria-controls', list.id);
  if (editable) control.setAttribute('aria-autocomplete', 'list');
  root.append(control, list);

  function close() {
    list.hidden = true;
    active = -1;
    control.setAttribute('aria-expanded', 'false');
    control.removeAttribute('aria-activedescendant');
  }

  function positionList() {
    const rect = control.getBoundingClientRect();
    const frame = window.frameElement;
    const top = frame?.getBoundingClientRect().top ?? 0;
    const view = frame?.ownerDocument.defaultView ?? window;
    const viewTop = view.visualViewport?.offsetTop ?? 0;
    const viewBottom = viewTop + (view.visualViewport?.height ?? view.innerHeight);
    const above = Math.min(rect.top, top + rect.top - viewTop);
    const below = Math.min(window.innerHeight - rect.bottom, viewBottom - top - rect.bottom);
    const openUp = below < Math.min(list.scrollHeight, maxListHeight) + 6 && above > below;
    root.classList.toggle('opens-up', openUp);
    list.style.maxHeight = `${Math.max(72, Math.min(maxListHeight, (openUp ? above : below) - 6))}px`;
  }

  function show(items = options()) {
    close();
    choices = items;
    list.replaceChildren(...items.map((choice, i) => {
      const item = document.createElement('li');
      item.className = 'puzzle-option';
      item.id = `${list.id}-${i}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');
      const caption = document.createElement('span');
      caption.textContent = choice.label;
      if (choice.detail) {
        const detail = document.createElement('small');
        detail.textContent = choice.detail;
        caption.append(detail);
      }
      if (choice.icon) item.append(choice.icon());
      item.append(caption);
      item.onmousedown = event => event.preventDefault();
      item.onclick = () => pick(choice);
      return item;
    }));
    if (!items.length) return;
    list.hidden = false;
    list.scrollTop = 0;
    control.setAttribute('aria-expanded', 'true');
    positionList();
    const selected = items.findIndex(choice => choice.selected);
    if (selected >= 0) highlight(selected);
  }

  function pick(choice) {
    onPick(choice);
    control.focus({ preventScroll: true });
    close();
  }

  function highlight(index) {
    if (active >= 0) list.children[active].setAttribute('aria-selected', 'false');
    active = index;
    const item = list.children[index];
    item.setAttribute('aria-selected', 'true');
    control.setAttribute('aria-activedescendant', item.id);
    const offset = item.offsetTop;
    const bottom = offset + item.offsetHeight;
    if (offset < list.scrollTop) list.scrollTop = offset;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }

  function toggle() {
    if (!list.hidden) close();
    else {
      control.focus({ preventScroll: true });
      show();
    }
  }

  control.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if ((event.key === 'Enter' || (!editable && event.key === ' ')) && !list.hidden && active >= 0) {
      event.preventDefault();
      pick(choices[active]);
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      if (list.hidden) show();
      if (list.hidden) return;
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      highlight(active < 0 ? (delta > 0 ? 0 : choices.length - 1) : (active + delta + choices.length) % choices.length);
    } else if (!editable && !list.hidden && ['Home', 'End'].includes(event.key)) {
      event.preventDefault();
      highlight(event.key === 'Home' ? 0 : choices.length - 1);
    }
  });
  if (editable) {
    const arrow = document.createElement('button');
    arrow.type = 'button';
    arrow.className = 'puzzle-picker-arrow';
    arrow.tabIndex = -1;
    arrow.setAttribute('aria-label', toggleLabel);
    arrow.onmousedown = event => event.preventDefault();
    arrow.onclick = toggle;
    root.append(arrow);
    control.addEventListener('input', () => show());
    control.addEventListener('focus', () => { if (list.hidden && openOnFocus?.()) show(); });
  } else {
    control.classList.add('puzzle-picker-choice');
    control.onclick = toggle;
  }
  root.onfocusout = event => { if (!root.contains(event.relatedTarget)) close(); };
  close();
  return { root, show, close };
}
