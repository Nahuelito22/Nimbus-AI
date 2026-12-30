import React from 'react';
import NewsSection from '../components/dashboard/NewsSection';
import RadarSection from '../components/dashboard/RadarSection';
import RiskIndexPanel from '../components/dashboard/RiskIndexPanel';

function DashboardPage() {
  return (
    <div className="p-4 sm:p-6 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <RiskIndexPanel />

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <RadarSection />
        </div>
        <NewsSection />
      </div>
    </div>
  );
}

export default DashboardPage;
