import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import TermsNotice from './components/layout/TermsNotice';
import RoleRequestNotice from './components/layout/RoleRequestNotice';
import AppRoutes from './router/AppRoutes';

function App() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <TermsNotice />
      <RoleRequestNotice />
      <main className="flex-grow">
        <AppRoutes />
      </main>
      <Footer />
    </div>
  );
}

export default App;

