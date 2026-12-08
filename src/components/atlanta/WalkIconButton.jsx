import React from 'react';

export default function WalkIconButton({ icon:Icon, label, className='', ...props }) {
  return <button type="button" className={`walk-button walk-icon-button ${className}`} aria-label={label} {...props}>
    <Icon size={19} aria-hidden="true"/>
    <span className="walk-icon-label" aria-hidden="true">{label}</span>
  </button>;
}
