import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import { motion } from 'framer-motion';

const logos = [
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Coachella_Valley_Music_and_Arts_Festival_logo.svg/2560px-Coachella_Valley_Music_and_Arts_Festival_logo.svg.png',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Tomorrowland_logo.svg/2560px-Tomorrowland_logo.svg.png',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/TED_three_letter_logo.svg/1200px-TED_three_letter_logo.svg.png',
    'https://upload.wikimedia.org/wikipedia/en/thumb/a/a2/Glastonbury_Festival_Logo.svg/1200px-Glastonbury_Festival_Logo.svg.png',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/SXSW_logo.svg/2560px-SXSW_logo.svg.png',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/San_Diego_Comic-Con_logo.svg/2560px-San_Diego_Comic-Con_logo.svg.png',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Burning_Man_logo.svg/1200px-Burning_Man_logo.svg.png',
    'https://upload.wikimedia.org/wikipedia/en/thumb/e/e7/Festival_de_Cannes_Logo.svg/1200px-Festival_de_Cannes_Logo.svg.png',
];

export default function Partners() {
    return (
        <Box sx={{ py: 10, bgcolor: 'background.default' }}>
            <Container>
                <Box sx={{ textAlign: 'center', mb: 8 }}>
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8 }}
                        viewport={{ once: true }}
                    >
                        <Typography variant="h4" fontWeight="bold" gutterBottom>
                            Top Event Organizers
                        </Typography>
                        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 700, mx: 'auto' }}>
                            We partner with the best venues and organizers to bring you world-class experiences. From local clubs to international festivals, we have it all.
                        </Typography>
                    </motion.div>
                </Box>

                <Grid container spacing={4} alignItems="center" justifyContent="center">
                    {logos.map((logo, index) => (
                        <Grid item xs={6} sm={4} md={3} key={index}>
                            <motion.div
                                initial={{ opacity: 0, scale: 0.8 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.5, delay: index * 0.1 }}
                                viewport={{ once: true }}
                            >
                                <Box
                                    sx={{
                                        display: 'flex',
                                        justifyContent: 'center',
                                        alignItems: 'center',
                                        height: 100,
                                        p: 2,
                                        backgroundColor: 'white',
                                        borderRadius: 2,
                                        opacity: 0.9,
                                        transition: 'all 0.3s ease',
                                        '&:hover': {
                                            opacity: 1,
                                            transform: 'scale(1.05)',
                                            boxShadow: 3,
                                        },
                                    }}
                                >
                                    <img
                                        src={logo}
                                        alt={`Partner ${index + 1}`}
                                        style={{
                                            maxWidth: '100%',
                                            maxHeight: '100%',
                                            objectFit: 'contain',
                                        }}
                                    />
                                </Box>
                            </motion.div>
                        </Grid>
                    ))}
                </Grid>
            </Container>
        </Box>
    );
}
