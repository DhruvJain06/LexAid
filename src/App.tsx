import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { routes } from './routes';
import { LanguageProvider } from '@/contexts/LanguageContext';

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <Router>
        <Routes>
          {routes.map((route, index) => {
            const Component = route.component;
            return <Route key={index} path={route.path} element={<Component />} />;
          })}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster />
      </Router>
    </LanguageProvider>
  );
};

export default App;
