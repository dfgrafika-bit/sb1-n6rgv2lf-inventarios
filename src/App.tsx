import React, { useState, useEffect } from 'react';
import { Package2, AlertTriangle, TrendingUp, DollarSign, MessageSquare, Bell, Search, Plus } from 'lucide-react';
import ChatAssistant from './components/ChatAssistant';
import Dashboard from './components/Dashboard';
import ProductModal from './components/ProductModal';
import AlertsPanel from './components/AlertsPanel';
import { Product, Supplier, Alert, DashboardStats } from './types';

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    lowStockCount: 0,
    totalValue: 0,
    topSelling: []
  });
  const [showProductModal, setShowProductModal] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cargar datos iniciales
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Verificar que el servidor esté funcionando
      const healthCheck = await fetch('/api/health');
      if (!healthCheck.ok) {
        throw new Error('Servidor no disponible');
      }

      const [productsRes, suppliersRes, alertsRes, statsRes] = await Promise.all([
        fetch('/api/products').catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/suppliers').catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/alerts').catch(() => ({ ok: false, json: () => Promise.resolve([]) })),
        fetch('/api/products/dashboard/stats').catch(() => ({ 
          ok: false, 
          json: () => Promise.resolve({ totalProducts: 0, lowStockCount: 0, totalValue: 0, topSelling: [] }) 
        }))
      ]);

      const [productsData, suppliersData, alertsData, statsData] = await Promise.all([
        productsRes.ok ? productsRes.json() : [],
        suppliersRes.ok ? suppliersRes.json() : [],
        alertsRes.ok ? alertsRes.json() : [],
        statsRes.ok ? statsRes.json() : { totalProducts: 0, lowStockCount: 0, totalValue: 0, topSelling: [] }
      ]);

      setProducts(Array.isArray(productsData) ? productsData : []);
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
      setStats(statsData);
    } catch (error) {
      console.error('Error al cargar datos:', error);
      setError('Error al conectar con el servidor. Verifique que el backend esté funcionando.');
    } finally {
      setLoading(false);
    }
  };

  const handleProductSave = async (productData: any) => {
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      const result = await response.json();

      if (response.ok) {
        await loadData(); // Recargar datos
        setShowProductModal(false);
      } else {
        alert(`Error al guardar producto: ${result.error || 'Error desconocido'}`);
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Error de conexión al guardar el producto');
    }
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Package2 className="w-16 h-16 text-blue-600 mx-auto animate-pulse mb-4" />
          <p className="text-xl font-semibold text-gray-700">Cargando Sistema de Inventarios...</p>
          <p className="text-sm text-gray-500 mt-2">Conectando con el servidor...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error de Conexión</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={loadData}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
          >
            Reintentar Conexión
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <Package2 className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">Inventarios Inteligentes</h1>
                <p className="text-sm text-gray-500">Sistema para PYMES Chile</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar productos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <button
                onClick={() => setShowAlerts(true)}
                className="relative p-2 text-gray-600 hover:text-blue-600 transition-colors"
              >
                <Bell className="w-6 h-6" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>
              
              <button
                onClick={() => setShowProductModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Producto</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Split Screen Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-140px)]">
          {/* Left Panel - Chat Assistant */}
          <div className="lg:col-span-1">
            <ChatAssistant products={products} stats={stats} />
          </div>

          {/* Right Panel - Dashboard */}
          <div className="lg:col-span-2">
            <Dashboard 
              products={filteredProducts}
              stats={stats}
              onProductUpdate={loadData}
            />
          </div>
        </div>
      </div>

      {/* Modals */}
      {showProductModal && (
        <ProductModal
          suppliers={suppliers}
          onSave={handleProductSave}
          onClose={() => setShowProductModal(false)}
        />
      )}

      {showAlerts && (
        <AlertsPanel
          alerts={alerts}
          onClose={() => setShowAlerts(false)}
          onAlertResolve={loadData}
        />
      )}
    </div>
  );
}

export default App;