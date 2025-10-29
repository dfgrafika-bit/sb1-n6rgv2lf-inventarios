const express = require('express');
const router = express.Router();
const { db } = require('../database');

// Debug: Verificar que el router se está creando correctamente
console.log('🔍 products.js: Router creado:', !!router);

// Obtener todos los productos con información del proveedor
router.get('/', (req, res) => {
  const query = `
    SELECT p.*, s.name as supplier_name, s.contact_info, s.website_link
    FROM products p
    LEFT JOIN suppliers s ON p.supplier_id = s.id
    ORDER BY p.created_at DESC
  `;
  
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error('Error obteniendo productos:', err);
      res.status(500).json({ error: 'Error al obtener productos', details: err.message });
      return;
    }
    res.json(rows || []);
  });
});

// Obtener un producto específico
router.get('/:id', (req, res) => {
  const query = `
    SELECT p.*, s.name as supplier_name, s.contact_info, s.website_link
    FROM products p
    LEFT JOIN suppliers s ON p.supplier_id = s.id
    WHERE p.id = ?
  `;
  
  db.get(query, [req.params.id], (err, row) => {
    if (err) {
      console.error('Error obteniendo producto:', err);
      res.status(500).json({ error: 'Error al obtener producto' });
      return;
    }
    if (!row) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }
    res.json(row);
  });
});

// Crear nuevo producto
router.post('/', (req, res) => {
  const { name, sku, supplier_id, current_stock, minimum_stock, unit_price, category } = req.body;
  
  // Validaciones
  if (!name || !sku || !unit_price) {
    res.status(400).json({ error: 'Faltan campos obligatorios: name, sku, unit_price' });
    return;
  }

  if (unit_price <= 0) {
    res.status(400).json({ error: 'El precio debe ser mayor a 0' });
    return;
  }
  
  // Calcular precio con IVA (19%)
  const unit_price_with_iva = Math.round(unit_price * 1.19);
  
  const query = `
    INSERT INTO products (name, sku, supplier_id, current_stock, minimum_stock, unit_price, unit_price_with_iva, category)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  db.run(query, [
    name, 
    sku, 
    supplier_id || null, 
    current_stock || 0, 
    minimum_stock || 0, 
    unit_price, 
    unit_price_with_iva, 
    category || 'General'
  ], function(err) {
    if (err) {
      console.error('Error creando producto:', err);
      if (err.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'El SKU ya existe. Use un código único.' });
      } else {
        res.status(500).json({ error: 'Error al crear producto', details: err.message });
      }
      return;
    }
    
    // Crear alerta si el stock actual está por debajo del mínimo
    if ((current_stock || 0) <= (minimum_stock || 0)) {
      const alertQuery = `
        INSERT INTO alerts (product_id, alert_type, message)
        VALUES (?, 'stock_bajo', ?)
      `;
      const alertMessage = `Producto con stock crítico: ${name} (${current_stock || 0} disponibles, mínimo: ${minimum_stock || 0})`;
      
      db.run(alertQuery, [this.lastID, alertMessage], (alertErr) => {
        if (alertErr) {
          console.error('Error creando alerta:', alertErr);
        }
      });
    }
    
    res.status(201).json({ 
      id: this.lastID, 
      message: 'Producto creado exitosamente',
      product: {
        id: this.lastID,
        name,
        sku,
        supplier_id,
        current_stock: current_stock || 0,
        minimum_stock: minimum_stock || 0,
        unit_price,
        unit_price_with_iva,
        category: category || 'General'
      }
    });
  });
});

// Actualizar producto
router.put('/:id', (req, res) => {
  const { name, sku, supplier_id, current_stock, minimum_stock, unit_price, category } = req.body;
  
  if (!name || !sku || !unit_price) {
    res.status(400).json({ error: 'Faltan campos obligatorios' });
    return;
  }

  if (unit_price <= 0) {
    res.status(400).json({ error: 'El precio debe ser mayor a 0' });
    return;
  }
  
  const unit_price_with_iva = Math.round(unit_price * 1.19);
  
  const query = `
    UPDATE products 
    SET name = ?, sku = ?, supplier_id = ?, current_stock = ?, minimum_stock = ?, 
        unit_price = ?, unit_price_with_iva = ?, category = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;
  
  db.run(query, [
    name, 
    sku, 
    supplier_id || null, 
    current_stock || 0, 
    minimum_stock || 0, 
    unit_price, 
    unit_price_with_iva, 
    category || 'General', 
    req.params.id
  ], function(err) {
    if (err) {
      console.error('Error actualizando producto:', err);
      if (err.message.includes('UNIQUE constraint failed')) {
        res.status(400).json({ error: 'El SKU ya existe. Use un código único.' });
      } else {
        res.status(500).json({ error: 'Error al actualizar producto' });
      }
      return;
    }
    
    if (this.changes === 0) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }
    
    res.json({ message: 'Producto actualizado exitosamente' });
  });
});

// Eliminar producto
router.delete('/:id', (req, res) => {
  // Primero verificar si el producto existe
  db.get('SELECT name FROM products WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      console.error('Error verificando producto:', err);
      res.status(500).json({ error: 'Error al verificar producto' });
      return;
    }
    
    if (!row) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }
    
    // Eliminar producto (las alertas y ventas se eliminan automáticamente por CASCADE)
    db.run('DELETE FROM products WHERE id = ?', [req.params.id], function(err) {
      if (err) {
        console.error('Error eliminando producto:', err);
        res.status(500).json({ error: 'Error al eliminar producto' });
        return;
      }
      
      res.json({ message: `Producto "${row.name}" eliminado exitosamente` });
    });
  });
});

// Obtener estadísticas del dashboard
router.get('/dashboard/stats', (req, res) => {
  const queries = {
    totalProducts: 'SELECT COUNT(*) as count FROM products',
    lowStockCount: 'SELECT COUNT(*) as count FROM products WHERE current_stock <= minimum_stock',
    totalValue: 'SELECT COALESCE(SUM(current_stock * unit_price_with_iva), 0) as total FROM products',
    topSelling: `
      SELECT p.name, p.sku, COALESCE(SUM(sh.quantity_sold), 0) as total_sold
      FROM products p
      LEFT JOIN sales_history sh ON p.id = sh.product_id
      WHERE sh.sale_date >= date('now', '-30 days') OR sh.sale_date IS NULL
      GROUP BY p.id, p.name, p.sku
      ORDER BY total_sold DESC
      LIMIT 5
    `
  };
  
  const stats = {};
  let completed = 0;
  const total = Object.keys(queries).length;
  
  Object.entries(queries).forEach(([key, query]) => {
    db.all(query, [], (err, rows) => {
      if (err) {
        console.error(`Error en query ${key}:`, err);
        stats[key] = key === 'topSelling' ? [] : 0;
      } else {
        if (key === 'topSelling') {
          stats[key] = rows || [];
        } else {
          stats[key] = rows[0]?.count || rows[0]?.total || 0;
        }
      }
      
      completed++;
      if (completed === total) {
        res.json(stats);
      }
    });
  });
});

// Actualizar stock de producto
router.patch('/:id/stock', (req, res) => {
  const { current_stock } = req.body;
  
  if (current_stock === undefined || current_stock < 0) {
    res.status(400).json({ error: 'Stock debe ser un número mayor o igual a 0' });
    return;
  }
  
  db.run('UPDATE products SET current_stock = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', 
    [current_stock, req.params.id], function(err) {
      if (err) {
        console.error('Error actualizando stock:', err);
        res.status(500).json({ error: 'Error al actualizar stock' });
        return;
      }
      
      if (this.changes === 0) {
        res.status(404).json({ error: 'Producto no encontrado' });
        return;
      }
      
      res.json({ message: 'Stock actualizado exitosamente' });
    });
});

module.exports = router;