const express = require('express');
const router = express.Router();
const { db } = require('../database');

// Debug: Verificar que el router se está creando correctamente
console.log('🔍 alerts.js: Router creado:', !!router);

// Obtener alertas activas
router.get('/', (req, res) => {
  const query = `
    SELECT a.*, p.name as product_name, p.sku, p.current_stock, p.minimum_stock
    FROM alerts a
    JOIN products p ON a.product_id = p.id
    WHERE a.status = 'active'
    ORDER BY a.created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: 'Error al obtener alertas' });
      return;
    }
    res.json(rows);
  });
});

// Marcar alerta como vista/resuelta
router.put('/:id/resolve', (req, res) => {
  db.run('UPDATE alerts SET status = "resolved" WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      res.status(500).json({ error: 'Error al resolver alerta' });
      return;
    }
    res.json({ message: 'Alerta resuelta' });
  });
});

// Generar alertas automáticas para stock bajo
router.post('/check-stock', (req, res) => {
  const query = `
    SELECT id, name, current_stock, minimum_stock 
    FROM products 
    WHERE current_stock <= minimum_stock
  `;
  
  db.all(query, [], (err, products) => {
    if (err) {
      res.status(500).json({ error: 'Error al verificar stock' });
      return;
    }
    
    let alertsCreated = 0;
    
    products.forEach(product => {
      // Verificar si ya existe una alerta activa para este producto
      db.get('SELECT id FROM alerts WHERE product_id = ? AND status = "active" AND alert_type = "stock_bajo"', 
        [product.id], (err, existingAlert) => {
          if (err || existingAlert) return;
          
          const message = `Stock crítico: ${product.name} (${product.current_stock} disponibles, mínimo: ${product.minimum_stock})`;
          
          db.run('INSERT INTO alerts (product_id, alert_type, message) VALUES (?, "stock_bajo", ?)', 
            [product.id, message], (err) => {
              if (!err) alertsCreated++;
            });
        });
    });
    
    setTimeout(() => {
      res.json({ message: `${alertsCreated} nuevas alertas creadas` });
    }, 1000);
  });
});

module.exports = router;