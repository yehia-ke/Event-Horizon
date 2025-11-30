import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export default function Hero() {
  return (
    <Box
      id="hero"
      sx={(theme) => ({
        width: '100%',
        backgroundRepeat: 'no-repeat',
        backgroundImage: 'url(https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&q=80)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          zIndex: 1,
        },
      })}
    >
      <Container
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          pt: { xs: 14, sm: 20 },
          pb: { xs: 8, sm: 12 },
          position: 'relative',
          zIndex: 2,
        }}
      >
        <Stack
          spacing={2}
          useFlexGap
          sx={{ alignItems: 'center', width: { xs: '100%', sm: '70%' } }}
        >
          <Typography
            variant="h1"
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: 'center',
              fontSize: 'clamp(3.5rem, 10vw, 4rem)',
              fontWeight: 800,
              color: 'white',
            }}
          >
            Discover&nbsp;
            <Typography
              component="span"
              variant="h1"
              sx={(theme) => ({
                fontSize: 'inherit',
                fontWeight: 'inherit',
                background: 'linear-gradient(to right, #64b5f6, #ba68c8)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              })}
            >
              Campus Events
            </Typography>
          </Typography>
          <Typography
            sx={{
              textAlign: 'center',
              color: 'grey.300',
              width: { sm: '100%', md: '80%' },
              fontSize: '1.2rem',
            }}
          >
            Join the vibrant university community. Explore academic workshops, social gatherings, career fairs, and more. Never miss out on what's happening on campus.
          </Typography>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            useFlexGap
            sx={{ pt: 2, width: { xs: '100%', sm: 'auto' } }}
          >
            <Button
              variant="contained"
              color="primary"
              size="large"
            >
              Explore Events
            </Button>
            <Button
              variant="outlined"
              color="primary"
              size="large"
              sx={{ color: 'white', borderColor: 'white' }}
            >
              Join Now
            </Button>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
