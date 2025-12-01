import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import { motion } from 'framer-motion';

const logos = [
    // Coachella
    'https://internationaljournalofresearch.com/wp-content/uploads/2020/06/olympics-1200x675-1.jpg?w=863&h=1&crop=1',
    // Tomorrowland
    'https://platform.starsandstripesfc.com/wp-content/uploads/sites/151/chorus/uploads/chorus_asset/file/24665790/FWC26_Official_Emblem_1.jpg?quality=90&strip=all&crop=0%2C16.666666666667%2C100%2C66.666666666667&w=1080',
    // Glastonbury (Official Domain)
    'https://cdn.brandfetch.io/glastonburyfestivals.co.uk/w/800/h/800',
    // Burning Man
    'https://cdn.brandfetch.io/burningman.org/w/800/h/800',
    // SXSW
    'https://cdn.brandfetch.io/sxsw.com/w/800/h/800',
    // Comic-Con International
    'https://cdn.brandfetch.io/comic-con.org/w/800/h/800',
    // TED
    'https://cdn.brandfetch.io/ted.com/w/800/h/800',
    // Cannes Film Festival
    'https://cdn.brandfetch.io/festival-cannes.com/w/800/h/800',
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
                                        height: 120,
                                        p: 2,
                                        filter: 'grayscale(100%)',
                                        opacity: 0.7,
                                        transition: 'all 0.3s ease',
                                        '&:hover': {
                                            filter: 'grayscale(0%)',
                                            opacity: 1,
                                            transform: 'scale(1.1)',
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
