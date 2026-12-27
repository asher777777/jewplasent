import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.tsx';
import Home from './pages/Home.tsx';
import ScrollToTop from './components/ScrollToTop.tsx';
import { Workshop } from './types.ts';
import { AdminProvider } from './contexts/AdminContext.tsx';
import { FirestoreService } from './services/FirestoreService.ts';

// Lazy-loaded pages & heavy admin tools (split out of the initial JS bundle)
const About = lazy(() => import('./components/About.tsx'));
const Contact = lazy(() => import('./components/Contact.tsx'));
const WorkshopDetail = lazy(() => import('./pages/WorkshopDetail.tsx'));
const CategoryPage = lazy(() => import('./pages/CategoryPage.tsx'));
const AdminToolbar = lazy(() => import('./components/AdminToolbar.tsx'));

const WORKSHOPS_CACHE_KEY = 'jewplasent_workshops_cache_v1';

const getCachedWorkshops = (): Workshop[] => {
  try {
    const raw = localStorage.getItem(WORKSHOPS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const PageFallback: React.FC = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center bg-[#f8fbfe]">
    <div className="w-12 h-12 border-4 border-[#ff1b5a] border-t-transparent rounded-full animate-spin mb-3"></div>
    <p className="text-blue-900 font-black font-creative text-2xl">טוען...</p>
  </div>
);

const App: React.FC = () => {
  // Hydrate immediately from localStorage for 0ms perceived load on repeat visits
  const [workshops, setWorkshops] = useState<Workshop[]>(() => getCachedWorkshops());
  const [loading, setLoading] = useState<boolean>(() => getCachedWorkshops().length === 0);

  useEffect(() => {
    let cancelled = false;
    const fetchWorkshops = async () => {
      try {
        const data = await FirestoreService.getAllWorkshops();
        if (cancelled) return;

        let activeData: Workshop[] = [];
        if (data.length === 0) {
          const res = await fetch('/workshopsData.json');
          activeData = await res.json();
        } else {
          activeData = data.filter((w: any) => !w.isDeleted);
        }

        setWorkshops(activeData);
        try {
          localStorage.setItem(WORKSHOPS_CACHE_KEY, JSON.stringify(activeData));
        } catch {
          // Ignore storage quota errors
        }
      } catch (err) {
        console.error("Error loading workshops:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchWorkshops();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AdminProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Layout workshops={workshops}>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<Home workshops={workshops} />} />
              <Route path="/category/:category" element={<CategoryPage workshops={workshops} />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/workshop/:id" element={<WorkshopDetail workshops={workshops} loading={loading} />} />
            </Routes>
          </Suspense>
        </Layout>
        <Suspense fallback={null}>
          <AdminToolbar />
        </Suspense>
      </BrowserRouter>
    </AdminProvider>
  );
};

export default App;
