import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';

export default function About() {
    return (
        <Box id="about" sx={{ py: { xs: 8, sm: 16 }, bgcolor: 'background.paper' }}>
            <Container>
                <Grid container spacing={6} alignItems="center">
                    <Grid item xs={12} md={6}>
                        <Box
                            component="img"
                            src="https://images.unsplash.com/photo-1551818255-e6e10975bc17?auto=format&fit=crop&q=80"
                            alt="About Event Horizon Media"
                            sx={{
                                width: '100%',
                                borderRadius: 4,
                                boxShadow: 3,
                            }}
                        />
                    </Grid>
                    <Grid item xs={12} md={6}>
                        <Typography
                            component="h2"
                            variant="h4"
                            gutterBottom
                            sx={{ fontWeight: 'bold', color: 'text.primary' }}
                        >
                            Who We Are
                        </Typography>
                        <Typography variant="body1" paragraph sx={{ color: 'text.secondary', fontSize: '1.1rem' }}>
                            Event Horizon Media is a premier media production agency dedicated to capturing the essence of your events. We specialize in high-quality photography, videography, and live streaming services that bring your vision to life.
                        </Typography>
                        <Typography variant="body1" paragraph sx={{ color: 'text.secondary', fontSize: '1.1rem' }}>
                            Our team of experienced professionals uses state-of-the-art equipment to ensure every moment is preserved with clarity and creativity. Whether it's a corporate conference, a music festival, or a private gathering, we are here to tell your story.
                        </Typography>
                        <Button
                            variant="outlined"
                            size="large"
                            sx={{
                                mt: 2,
                                borderRadius: '50px',
                                borderColor: '#FFD700',
                                color: '#FFD700',
                                '&:hover': {
                                    borderColor: '#FFA500',
                                    color: '#FFA500',
                                    bgcolor: 'rgba(255, 215, 0, 0.05)',
                                },
                            }}
                        >
                            Learn More
                        </Button>
                    </Grid>
                </Grid>
            </Container>
        </Box>
    );
}
