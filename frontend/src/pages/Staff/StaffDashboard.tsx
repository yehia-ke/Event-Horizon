import * as React from 'react';
import { Outlet } from 'react-router-dom';
import DashboardLayout from './components/DashboardLayout';

export default function StaffDashboard() {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
}
