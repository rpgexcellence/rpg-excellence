'use client';

import { useState } from 'react';
import styles from './tasks.module.css';

export default function TaskMultiSelect({ name, label, placeholder, options, selected }) {
  const [checked, setChecked] = useState(selected);
  const [search, setSearch] = useState('');
  const summary = options.find(([value]) => value === checked[0])?.[1];
  const matches = options.filter(([, text]) => text.toLowerCase().includes(search.trim().toLowerCase()));

  function toggle(value, isChecked) {
    setChecked(current => isChecked ? [...current, value] : current.filter(item => item !== value));
  }

  return <details className={styles.select} name="task-filter-menu" onKeyDown={event => {
    if (event.key === 'Escape' && event.currentTarget.open) {
      event.preventDefault();
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }
  }}>
    <summary aria-label={label + (checked.length ? ', ' + checked.length + ' selected' : '')}>
      <span>{checked.length > 1 ? checked.length + ' selected' : summary || placeholder}</span>
    </summary>
    <div className={styles.options}>
      {options.length > 8 && <input type="search" aria-label={'Find ' + label.toLowerCase()} placeholder="Find an option" value={search} onChange={event => setSearch(event.target.value)}/>}
      <fieldset aria-label={label}>
        {options.map(([value, text]) => <label hidden={!matches.some(([option]) => option === value)} key={value}>
          <input type="checkbox" name={name} value={value} checked={checked.includes(value)} onChange={event => toggle(value, event.target.checked)}/>
          <span>{text}</span>
        </label>)}
      </fieldset>
      {!matches.length && <p>No matching options</p>}
      {checked.length > 0 && <button type="button" onClick={() => setChecked([])}>Clear selection</button>}
    </div>
  </details>;
}
