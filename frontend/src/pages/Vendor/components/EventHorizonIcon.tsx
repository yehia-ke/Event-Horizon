import Box from '@mui/material/Box';
import { useColorScheme } from '@mui/material/styles';

export default function EventHorizonIcon() {
  const { mode } = useColorScheme();
  const logoSrc = mode === 'dark' ? '/logodark.png' : '/logolight.png';
  
  return (
    <Box
      component="img"
      src={logoSrc}
      alt="Event Horizon Logo"
      sx={{ height: 32, width: 'auto', mr: 1 }}
    />
  );
}
