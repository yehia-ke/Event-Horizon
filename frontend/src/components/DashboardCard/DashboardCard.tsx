import React from 'react'
import Paper from '@mui/material/Paper'
import { SxProps } from '@mui/system'
import { useTheme } from '@mui/material/styles'

export interface DashboardCardProps {
  children?: React.ReactNode
  sx?: SxProps
  className?: string
}

export default function DashboardCard({ children, sx, className }: DashboardCardProps) {
  const theme = useTheme()
  const bg = theme.palette.mode === 'dark'
    ? 'rgba(26, 22, 41, 0.9)'
    : 'rgba(255, 255, 255, 0.85)'
  const border = theme.palette.mode === 'dark' ? '#271E37' : 'rgba(167,139,250,0.12)'

  return (
    <Paper
      elevation={theme.palette.mode === 'dark' ? 8 : 3}
      square={false}
      className={className}
      sx={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 2,
        p: 2,
        transition: 'all 0.25s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: theme.palette.mode === 'dark' ? '0 14px 40px rgba(167,139,250,0.12)' : '0 12px 36px rgba(0,0,0,0.12)'
        },
        backdropFilter: 'blur(8px)',
        ...sx,
      }}
    >
      {children}
    </Paper>
  )
}
