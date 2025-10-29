export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

export const formatDate = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleDateString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

export const formatDateTime = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleString('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const calculateIVA = (price: number): number => {
  return Math.round(price * 1.19);
};

export const removeIVA = (priceWithIVA: number): number => {
  return Math.round(priceWithIVA / 1.19);
};

// Chilean business terminology
export const businessTerms = {
  supplier: 'Proveedor',
  invoice: 'Factura Electrónica',
  receipt: 'Boleta',
  warehouse: 'Bodega',
  stock: 'Existencias',
  reorder: 'Reabastecimiento',
  sku: 'Código SKU',
  unitPrice: 'Precio Unitario',
  totalValue: 'Valor Total',
  lowStock: 'Stock Crítico',
  outOfStock: 'Sin Existencias',
  category: 'Categoría',
  product: 'Producto'
};