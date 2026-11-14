
import { useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom';

import Navbar from './components/Navbar';
import ProductListPage from './pages/ProductListPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';

import './App.css';

function AppContent() {
  const [userId, setUserId] = useState(1);

  return (
    <>
      <Navbar
        userId={userId}
        onUserChange={setUserId}
      />

      <main className="container">
        <Routes>
          <Route
          path="/"
           element={<ProductListPage userId={userId} />}
         />
          <Route
            path="/products/:id"
            element={<ProductDetailPage userId={userId} />}
          />
          <Route
            path="/cart"
            element={<CartPage userId={userId} />}
          />
        </Routes>
      </main>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
