export interface Product {
  id: number;
  name: string;
  sku: string;
  supplier_id: number;
  supplier_name?: string;
  contact_info?: string;
  website_link?: string;
  current_stock: number;
  minimum_stock: number;
  unit_price: number;
  unit_price_with_iva: number;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact_info: string;
  website_link: string;
  payment_terms: string;
  created_at: string;
  updated_at: string;
}

export interface Alert {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  current_stock: number;
  minimum_stock: number;
  alert_type: string;
  message: string;
  status: string;
  created_at: string;
}

export interface DashboardStats {
  totalProducts: number;
  lowStockCount: number;
  totalValue: number;
  topSelling: Array<{
    name: string;
    sku: string;
    total_sold: number;
  }>;
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  message: string;
  timestamp: Date;
}