import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, Bot, User } from 'lucide-react';
import { Product, DashboardStats, ChatMessage } from '../types';

interface ChatAssistantProps {
  products: Product[];
  stats: DashboardStats;
}

const ChatAssistant: React.FC<ChatAssistantProps> = ({ products, stats }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      message: '¡Hola! Soy tu asistente inteligente de inventarios. Te puedo ayudar con consultas sobre tu stock, productos en riesgo, recomendaciones de pedidos y análisis de ventas. ¿En qué te puedo ayudar hoy?',
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateResponse = (userMessage: string): string => {
    const message = userMessage.toLowerCase();
    
    // Stock bajo y crítico
    if (message.includes('stock') && (message.includes('bajo') || message.includes('crítico') || message.includes('mínimo'))) {
      const lowStockProducts = products.filter(p => p.current_stock <= p.minimum_stock);
      if (lowStockProducts.length === 0) {
        return '¡Excelente! No tienes productos con stock crítico en este momento. Tu inventario está bien abastecido.';
      }
      const productList = lowStockProducts.map(p => 
        `• ${p.name} (${p.sku}): ${p.current_stock} disponibles, mínimo ${p.minimum_stock}`
      ).join('\n');
      return `Tienes ${lowStockProducts.length} productos con stock crítico:\n\n${productList}\n\nTe recomiendo contactar a los proveedores para realizar pedidos urgentes.`;
    }

    // Productos más vendidos
    if (message.includes('ventas') || message.includes('vendidos') || message.includes('mejor')) {
      if (stats.topSelling.length === 0) {
        return 'No hay datos de ventas disponibles para los últimos 30 días.';
      }
      const topProducts = stats.topSelling.map((p, index) => 
        `${index + 1}. ${p.name} - ${p.total_sold || 0} unidades vendidas`
      ).join('\n');
      return `Estos son tus productos más vendidos en los últimos 30 días:\n\n${topProducts}`;
    }

    // Valor del inventario
    if (message.includes('valor') || message.includes('dinero') || message.includes('inversión')) {
      const totalValue = new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP'
      }).format(stats.totalValue);
      return `El valor total de tu inventario actual es de ${totalValue} (incluye IVA del 19%). Tienes ${stats.totalProducts} productos registrados.`;
    }

    // Recomendaciones de pedidos
    if (message.includes('pedido') || message.includes('comprar') || message.includes('proveedor')) {
      const reorderProducts = products.filter(p => p.current_stock <= p.minimum_stock * 1.5);
      if (reorderProducts.length === 0) {
        return 'Tu stock está bien abastecido. No necesitas hacer pedidos urgentes en este momento.';
      }
      const recommendations = reorderProducts.map(p => {
        const suggestedQuantity = Math.max(p.minimum_stock * 3 - p.current_stock, p.minimum_stock);
        const totalCost = new Intl.NumberFormat('es-CL', {
          style: 'currency',
          currency: 'CLP'
        }).format(suggestedQuantity * p.unit_price_with_iva);
        return `• ${p.name}: Pedir ${suggestedQuantity} unidades - ${totalCost} (Proveedor: ${p.supplier_name})`;
      }).join('\n');
      return `Recomendaciones de pedidos:\n\n${recommendations}`;
    }

    // Productos por categoría
    if (message.includes('categoría') || message.includes('tipo')) {
      const categories = [...new Set(products.map(p => p.category))];
      const categoryStats = categories.map(cat => {
        const catProducts = products.filter(p => p.category === cat);
        return `• ${cat}: ${catProducts.length} productos`;
      }).join('\n');
      return `Tienes productos en estas categorías:\n\n${categoryStats}`;
    }

    // Consulta específica de producto
    if (message.includes('producto') && message.length > 15) {
      const searchTerm = message.replace(/producto|buscar|información/g, '').trim();
      const foundProduct = products.find(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        p.sku.toLowerCase().includes(searchTerm)
      );
      
      if (foundProduct) {
        const price = new Intl.NumberFormat('es-CL', {
          style: 'currency',
          currency: 'CLP'
        }).format(foundProduct.unit_price_with_iva);
        
        const stockStatus = foundProduct.current_stock <= foundProduct.minimum_stock ? 
          '🔴 Stock crítico' : 
          foundProduct.current_stock <= foundProduct.minimum_stock * 2 ? 
          '🟡 Stock bajo' : '🟢 Stock saludable';
        
        return `Información del producto "${foundProduct.name}":\n\n• SKU: ${foundProduct.sku}\n• Stock actual: ${foundProduct.current_stock} unidades\n• Stock mínimo: ${foundProduct.minimum_stock} unidades\n• Precio: ${price}\n• Estado: ${stockStatus}\n• Categoría: ${foundProduct.category}\n• Proveedor: ${foundProduct.supplier_name}`;
      }
      return `No encontré ningún producto que coincida con "${searchTerm}". Verifica el nombre o código SKU.`;
    }

    // Respuestas predeterminadas
    const defaultResponses = [
      'Puedo ayudarte con consultas sobre stock, ventas, proveedores y recomendaciones. ¿Qué necesitas saber específicamente?',
      'Te puedo mostrar información sobre productos con stock bajo, los más vendidos, valor del inventario y recomendaciones de pedidos. ¿Qué te interesa?',
      'Como tu asistente de inventarios, puedo analizar tus datos y darte insights útiles para tu negocio. ¿En qué área necesitas ayuda?'
    ];
    
    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      message: inputMessage.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simular tiempo de procesamiento del asistente
    setTimeout(() => {
      const assistantResponse: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        message: generateResponse(userMessage.message),
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantResponse]);
      setIsTyping(false);
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700 rounded-t-lg">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Asistente IA</h3>
            <p className="text-blue-100 text-sm">Experto en inventarios</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex items-start space-x-2 max-w-xs lg:max-w-sm`}>
              {message.type === 'assistant' && (
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-blue-600" />
                </div>
              )}
              
              <div
                className={`px-4 py-2 rounded-lg whitespace-pre-line ${
                  message.type === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-gray-100 text-gray-800 rounded-bl-none'
                }`}
              >
                {message.message}
              </div>

              {message.type === 'user' && (
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-gray-600" />
                </div>
              )}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="flex items-start space-x-2">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <Bot className="w-4 h-4 text-blue-600" />
              </div>
              <div className="bg-gray-100 px-4 py-2 rounded-lg rounded-bl-none">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Pregunta sobre tu inventario..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isTyping}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isTyping}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatAssistant;