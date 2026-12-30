import React from 'react';
import NewsSection from '../components/dashboard/NewsSection';
import RadarSection from '../components/dashboard/RadarSection';
import RiskIndexPanel from '../components/dashboard/RiskIndexPanel';

function DashboardPage() {
  return (
    <div className="p-4 sm:p-6 bg-gray-50 text-gray-900">
      <RiskIndexPanel />

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <NewsSection />
        <RadarSection />
      </div>
    </div>
  );
}

export default DashboardPage;
