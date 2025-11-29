import SvgIcon from '@mui/material/SvgIcon';

export default function EventHorizonIcon() {
  return (
    <SvgIcon sx={{ height: 32, width: 32, mr: 1 }}>
      <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" />
        <circle cx="12" cy="12" r="6" fill="currentColor" opacity="0.3" />
        <path 
          d="M12 2 L12 8" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round"
        />
        <path 
          d="M12 16 L12 22" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round"
        />
        <path 
          d="M2 12 L8 12" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round"
        />
        <path 
          d="M16 12 L22 12" 
          stroke="currentColor" 
          strokeWidth="2" 
          strokeLinecap="round"
        />
      </svg>
    </SvgIcon>
  );
}
