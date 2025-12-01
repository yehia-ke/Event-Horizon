import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import { motion } from 'framer-motion';

const logos = [
    'https://eventhorizonmedia.in/wp-content/uploads/2025/07/image-1685087874-removebg-preview-e1751726316628.png',
    'https://bitsmungoa.co.in/assets/img/sponsors_25/ixigo_logo.png',
    'https://eventhorizonmedia.in/wp-content/uploads/2025/07/1636390736396.abhibus-logo__1_-removebg-preview.png',
    'https://eventhorizonmedia.in/wp-content/uploads/2025/07/OIP__1_-removebg-preview-e1751726602361.png',
    'https://eventhorizonmedia.in/wp-content/uploads/2025/07/iykarxk1i8qhlbrtuwas-e1751728160149.avif',
    'https://eventhorizonmedia.in/wp-content/uploads/2025/07/BMW-Logo-PNG-150x150.png',
    'https://bikanervala.com/cdn/shop/files/logo_footer_630488c3-eec9-4f24-a6f9-1aa9346c0083.png?v=1686633966',
    'https://eventhorizonmedia.in/wp-content/uploads/2025/07/The_Polaris_Store_logo_e39b1034-9d1e-4cc0-9252-75b80d81c53e-e1751727016930.webp',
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
