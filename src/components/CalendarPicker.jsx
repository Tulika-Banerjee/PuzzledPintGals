import React, { useEffect, useRef, useState } from 'react';

const pickerUrl = new URL(import.meta.env.BASE_URL + 'puzzles/puzzle-picker.js', location.origin).href;

export default function CalendarPicker({ label, value, choices, onChange, placeholder = '' }) {
  const host = useRef(null);
  const control = useRef(null);
  const config = useRef(null);
  const selectedLabel = choices.find(choice => choice.value === value)?.label ?? placeholder;
  config.current = { label, value, choices, onChange, selectedLabel };
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let disposed = false;
    const mount = host.current;
    import(/* @vite-ignore */ pickerUrl).then(({ puzzlePicker }) => {
      if (disposed) return;
      const node = document.createElement('button');
      node.type = 'button';
      node.setAttribute('aria-label', config.current.label);
      node.textContent = config.current.selectedLabel;
      const { root } = puzzlePicker(node, {
        label: config.current.label,
        options: () => config.current.choices.map(choice => ({ ...choice, selected: choice.value === config.current.value })),
        onPick: choice => config.current.onChange(choice.value),
      });
      control.current = node;
      mount.append(root);
      setReady(true);
    }).catch(() => {});
    return () => {
      disposed = true;
      mount.replaceChildren();
      control.current = null;
    };
  }, []);

  useEffect(() => {
    if (control.current) {
      control.current.textContent = selectedLabel;
      control.current.setAttribute('aria-label', label + ', ' + selectedLabel);
    }
  }, [label, selectedLabel, ready]);

  return (
    <div className="calendar-picker">
      {!ready && <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {choices.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>}
      <div ref={host} hidden={!ready}/>
    </div>
  );
}
