const express = require('express');
const router = express.Router();
const { db } = require('../database');

// Debug: Verificar que el router se está creando correctamente
console.log('🔍 suppliers.js: Router creado:', !!router);

// Obtener todos los proveedores
router.get('/', (req, res) => {
  db.all('SELECT * FROM suppliers ORDER BY name ASC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: 'Error al obtener proveedores' });
      return;
    }
    res.json(rows);
  });
});

// Crear nuevo proveedor
router.post('/', (req, res) => {
  const { name, contact_info, website_link, payment_terms } = req.body;
  
  const query = `
    INSERT INTO suppliers (name, contact_info, website_link, payment_terms)
    VALUES (?, ?, ?, ?)
  `;
  
  db.run(query, [name, contact_info, website_link, payment_terms], function(err) {
    if (err) {
      res.status(500).json({ error: 'Error al crear proveedor' });
      return;
    }
    res.json({ id: this.lastID, message: 'Proveedor creado exitosamente' });
  });
});

module.exports = router;