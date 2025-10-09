import React from 'react'
import './Dropdown.css'

type Option = { value: string; label: string }

interface Props {
  value: string
  onChange: (value: string) => void
  options: Option[]
  id?: string
  ariaLabel?: string
  className?: string
}

const Dropdown: React.FC<Props> = ({ value, onChange, options, id, ariaLabel, className }) => {
  return (
    <div className={`dropdown-wrapper ${className || ''}`}>
      <select
        id={id}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="dropdown-select"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export default Dropdown
