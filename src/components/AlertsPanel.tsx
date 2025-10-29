import React from 'react';
import { X, AlertTriangle, Package, Clock, CheckCircle } from 'lucide-react';
import { Alert } from '../types';

interface AlertsPanelProps {
  alerts: Alert[];
  onClose: () => void;
  onAlertResolve: () => void;
}

const AlertsPanel: React.FC<AlertsPanelProps> = ({ alerts, onClose, onAlertResolve }) => {
  const handleResolveAlert = async (alertId: number) => {
    try {
      const response = await fetch(`/api/alerts/${alertId}/resolve`, {
        method: 'PUT'
      });
      if (response.ok) {
        onAlertResolve();
      }
    } catch (error) {
      console.error('Error al resolver alerta:', error);
    }
  };

  const getAlertIcon = (alertType: string) => {
    switch (alertType) {
      case 'stock_bajo':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'producto_nuevo':
        return <Package className="w-5 h-5 text-blue-500" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-red-600 to-red-700">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">Alertas del Sistema</h2>
              <p className="text-red-100 text-sm">{alerts.length} alertas activas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Alerts List */}
        <div className="overflow-y-auto max-h-[calc(90vh-120px)]">
          {alerts.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">¡Sin alertas activas!</h3>
              <p className="text-gray-600">Tu inventario está funcionando correctamente.</p>
            </div>
          ) : (
            <div className="p-6 space-y-4">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      {getAlertIcon(alert.alert_type)}
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-semibold text-gray-900">
                            {alert.product_name}
                          </h4>
                          <span className="text-xs text-gray-500">
                            SKU: {alert.sku}
                          </span>
                        </div>
                        
                        <p className="text-sm text-gray-700 mb-3">
                          {alert.message}
                        </p>

                        {alert.alert_type === 'stock_bajo' && (
                          <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-3">
                            <div className="flex justify-between text-sm">
                              <span className="text-red-800">
                                <strong>Stock actual:</strong> {alert.current_stock} unidades
                              </span>
                              <span className="text-red-800">
                                <strong>Stock mínimo:</strong> {alert.minimum_stock} unidades
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <div className="flex items-center text-xs text-gray-500">
                            <Clock className="w-3 h-3 mr-1" />
                            {formatDate(alert.created_at)}
                          </div>
                          
                          <button
                            onClick={() => handleResolveAlert(alert.id)}
                            className="px-3 py-1 bg-green-600 text-white text-xs rounded-md hover:bg-green-700 transition-colors"
                          >
                            Resolver
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {alerts.length > 0 && (
          <div className="border-t border-gray-200 p-4 bg-gray-50">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Resuelve las alertas para mantener tu inventario optimizado
              </p>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AlertsPanel;