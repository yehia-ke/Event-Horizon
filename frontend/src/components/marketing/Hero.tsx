import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { motion } from 'framer-motion';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';

export default function Hero() {
  return (
    <Box
      id="hero"
      sx={{
        width: '100%',
        height: '100vh',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)', // Slightly darker for better text contrast
          zIndex: 1,
        },
      }}
    >
      {/* Video Background */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '100vw',
          height: '100vh',
          transform: 'translate(-50%, -50%)',
          zIndex: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        <iframe
          width="100%"
          height="100%"
          src="https://www.youtube.com/embed/P68V3iH4TeE?controls=0&rel=0&playsinline=1&autoplay=1&mute=1&loop=1&playlist=P68V3iH4TeE&enablejsapi=1&origin=http://localhost:5000"
          title="Event Horizon Background"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          style={{
            width: '100vw',
            height: '56.25vw', // 16:9 aspect ratio
            minHeight: '100vh',
            minWidth: '177.77vh',
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        />
      </Box>

      <Container
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start', // Align left as per design
          position: 'relative',
          zIndex: 2,
          pt: 10,
        }}
      >
        <Stack
          spacing={4}
          sx={{ width: { xs: '100%', md: '70%' } }}
        >
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <Typography
              variant="h1"
              sx={{
                fontSize: 'clamp(2.5rem, 8vw, 4.5rem)',
                fontWeight: 800,
                color: 'white',
                lineHeight: 1.2,
                textAlign: 'left',
              }}
            >
              Discover Events,{' '}
              <Typography
                component="span"
                variant="h1"
                sx={{
                  fontSize: 'inherit',
                  fontWeight: 'inherit',
                  color: '#FFD700', // Gold highlight
                }}
              >
                Meet People
              </Typography>{' '}
              Make Memories
            </Typography>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <Typography
              sx={{
                textAlign: 'left',
                color: 'grey.300',
                fontSize: '1.25rem',
                fontWeight: 400,
                maxWidth: '600px',
              }}
            >
              Your gateway to the best experiences in your city. Join a vibrant community, find events that match your passions, and have fun in new places.
            </Typography>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={3}
              alignItems="center"
              sx={{ pt: 2 }}
            >
              <Button
                variant="contained"
                size="large"
                href="/events"
                sx={{
                  borderRadius: '50px',
                  px: 5,
                  py: 1.5,
                  fontSize: '1.1rem',
                  fontWeight: 'bold',
                  backgroundColor: (theme) => theme.palette.mode === 'light' ? '#ffffff' : '#0b0f14',
                  color: (theme) => theme.palette.mode === 'light' ? '#4da3ff' : '#ffffff',
                  border: 'none',
                  textTransform: 'none',
                  '&:hover': {
                    backgroundColor: '#FFD24D',
                  },
                }}
              >
                Explore Events
              </Button>

              <Stack direction="row" alignItems="center" spacing={1} sx={{ cursor: 'pointer', color: 'white' }}>
                <Box
                  sx={{
                    width: 50,
                    height: 50,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255,255,255,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: '0.3s',
                    '&:hover': { bgcolor: '#FFD700', color: 'black' }
                  }}
                >
                  <PlayCircleOutlineIcon sx={{ fontSize: 30 }} />
                </Box>
                <Typography fontWeight="bold">Join Community</Typography>
              </Stack>
            </Stack>
          </motion.div>
        </Stack>
      </Container>
    </Box>
  );
}
