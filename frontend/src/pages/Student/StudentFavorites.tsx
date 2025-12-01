import * as React from 'react';
import Stack from '@mui/material/Stack';
import PageContainer from './components/PageContainer';
import MyFavorites from '../../components/MyFavorites/MyFavorites';

export default function StudentFavorites() {
  return (
    <PageContainer
    >
      <Stack spacing={2}>
        <MyFavorites />
      </Stack>
    </PageContainer>
  );
}
