const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Crear conexión a la base de datos
const dbPath = path.join(__dirname, 'inventario_pymes.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error al conectar con la base de datos:', err.message);
  } else {
    console.log('✅ Conectado a la base de datos SQLite');
  }
});

// Configurar WAL mode para mejor rendimiento
db.run('PRAGMA journal_mode = WAL;');
db.run('PRAGMA synchronous = NORMAL;');
db.run('PRAGMA cache_size = 1000;');
db.run('PRAGMA temp_store = MEMORY;');

// Inicializar esquema de base de datos
const initDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Tabla de proveedores
      db.run(`CREATE TABLE IF NOT EXISTS suppliers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        contact_info TEXT,
        website_link TEXT,
        payment_terms TEXT DEFAULT '30 días',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`, (err) => {
        if (err) {
          console.error('Error creando tabla suppliers:', err);
          reject(err);
          return;
        }
      });

      // Tabla de productos
      db.run(`CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        sku TEXT UNIQUE NOT NULL,
        supplier_id INTEGER,
        current_stock INTEGER DEFAULT 0,
        minimum_stock INTEGER DEFAULT 0,
        unit_price REAL NOT NULL,
        unit_price_with_iva REAL NOT NULL,
        category TEXT DEFAULT 'General',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL
      )`, (err) => {
        if (err) {
          console.error('Error creando tabla products:', err);
          reject(err);
          return;
        }
      });

      // Tabla de historial de ventas
      db.run(`CREATE TABLE IF NOT EXISTS sales_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        quantity_sold INTEGER NOT NULL,
        sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        unit_price REAL NOT NULL,
        total_amount REAL NOT NULL,
        FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
      )`, (err) => {
        if (err) {
          console.error('Error creando tabla sales_history:', err);
          reject(err);
          return;
        }
      });

      // Tabla de alertas
      db.run(`CREATE TABLE IF NOT EXISTS alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        alert_type TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
      )`, (err) => {
        if (err) {
          console.error('Error creando tabla alerts:', err);
          reject(err);
          return;
        }
      });

      // Crear índices para mejor rendimiento
      db.run('CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);');
      db.run('CREATE INDEX IF NOT EXISTS idx_products_supplier ON products(supplier_id);');
      db.run('CREATE INDEX IF NOT EXISTS idx_sales_product ON sales_history(product_id);');
      db.run('CREATE INDEX IF NOT EXISTS idx_sales_date ON sales_history(sale_date);');
      db.run('CREATE INDEX IF NOT EXISTS idx_alerts_product ON alerts(product_id);');
      db.run('CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);');

      // Insertar datos de ejemplo solo si no existen
      db.get('SELECT COUNT(*) as count FROM suppliers', [], (err, row) => {
        if (err) {
          console.error('Error verificando suppliers:', err);
          reject(err);
          return;
        }
        
        if (row.count === 0) {
          const suppliersData = [
            [1, 'Proveedor Central Chile', '+56 2 2345 6789', 'https://proveedorcentral.cl', '30 días'],
            [2, 'Distribuidora Santiago', '+56 9 8765 4321', 'https://distsantiago.cl', '15 días'],
            [3, 'Comercial Sur', '+56 41 234 5678', 'https://comercialsur.cl', '45 días']
          ];

          const stmt = db.prepare(`INSERT INTO suppliers (id, name, contact_info, website_link, payment_terms) VALUES (?, ?, ?, ?, ?)`);
          suppliersData.forEach(supplier => {
            stmt.run(supplier);
          });
          stmt.finalize();

          // Insertar productos de ejemplo
          const productsData = [
            ['Notebook HP Pavilion', 'NB-HP-001', 1, 15, 5, 420000, 499800, 'Tecnología'],
            ['Mouse Logitech', 'MOU-LOG-001', 2, 25, 10, 15000, 17850, 'Accesorios'],
            ['Monitor Samsung 24"', 'MON-SAM-001', 1, 8, 3, 180000, 214200, 'Tecnología'],
            ['Teclado Mecánico', 'TEC-MEC-001', 3, 12, 5, 45000, 53550, 'Accesorios'],
            ['Impresora Canon', 'IMP-CAN-001', 2, 4, 2, 85000, 101150, 'Tecnología']
          ];

          const productStmt = db.prepare(`INSERT INTO products (name, sku, supplier_id, current_stock, minimum_stock, unit_price, unit_price_with_iva, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
          productsData.forEach(product => {
            productStmt.run(product);
          });
          productStmt.finalize();

          console.log('✅ Datos de ejemplo insertados correctamente');
        }

        resolve();
      });
    });
  });
};

// Función para cerrar la base de datos
const closeDatabase = () => {
  return new Promise((resolve) => {
    db.close((err) => {
      if (err) {
        console.error('Error cerrando la base de datos:', err.message);
      } else {
        console.log('✅ Conexión a la base de datos cerrada');
      }
      resolve();
    });
  });
};

module.exports = { db, initDatabase, closeDatabase };