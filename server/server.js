const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./database');

// Debug: Verificar NODE_ENV
console.log('NODE_ENV en server.js:', process.env.NODE_ENV);

// Importar rutas
const productsRoutes = require('./routes/products');
const suppliersRoutes = require('./routes/suppliers');
const alertsRoutes = require('./routes/alerts');

// Verificar que todos los routers estén correctamente importados
if (!productsRoutes) {
  console.error('❌ Error: productsRoutes is undefined. Check server/routes/products.js for correct module.exports.');
  process.exit(1);
}

if (!suppliersRoutes) {
  console.error('❌ Error: suppliersRoutes is undefined. Check server/routes/suppliers.js for correct module.exports.');
  process.exit(1);
}

if (!alertsRoutes) {
  console.error('❌ Error: alertsRoutes is undefined. Check server/routes/alerts.js for correct module.exports.');
  process.exit(1);
}

console.log('✅ Todos los routers importados correctamente');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rutas de la API
app.use('/api/products', productsRoutes);
app.use('/api/suppliers', suppliersRoutes);
app.use('/api/alerts', alertsRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Sistema de Inventarios PYMES Chile funcionando correctamente' });
});

// Servir archivos estáticos del build
app.use(express.static(path.join(__dirname, '../dist')));

// Catch-all handler: enviar back to React app
app.get(/.*/, (req, res) => {
  // Solo servir index.html para rutas que no son de API
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.resolve(__dirname, '../dist/index.html'));
  } else {
    res.status(404).json({ error: 'API endpoint not found' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({ 
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Algo salió mal'
  });
});

// Inicializar base de datos y servidor
initDatabase()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
      console.log(`📊 API disponible en http://localhost:${PORT}/api`);
      console.log(`🏪 Sistema de Inventarios PYMES Chile iniciado correctamente`);
      console.log(`🌐 Frontend disponible en http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ Error al inicializar la base de datos:', err);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 Cerrando servidor...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 Cerrando servidor...');
  process.exit(0);
});

module.exports = app;