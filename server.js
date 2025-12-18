require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sql = require('mssql');
const { UsernamePasswordCredential, DefaultAzureCredential } = require('@azure/identity');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Azure SQL Database configuration
async function getDbConfig() {
  const authType = process.env.AUTH_TYPE || 'password';
  
  const baseConfig = {
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: {
      encrypt: true,
      trustServerCertificate: false
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    }
  };

  // Azure AD Password Authentication
  if (authType === 'password') {
    if (!process.env.DB_USER || !process.env.DB_PASSWORD) {
      throw new Error('DB_USER and DB_PASSWORD are required for password authentication');
    }
    
    const credential = new UsernamePasswordCredential(
      'organizations', // или ваш Tenant ID
      '1950a258-227b-4e31-a9cf-717495945fc2', // Azure PowerShell Client ID
      process.env.DB_USER,
      process.env.DB_PASSWORD
    );
    
    const tokenResponse = await credential.getToken('https://database.windows.net/.default');
    
    return {
      ...baseConfig,
      authentication: {
        type: 'azure-active-directory-access-token',
        options: {
          token: tokenResponse.token
        }
      }
    };
  }
  
  // Azure AD Default (uses Azure CLI - requires 'az login')
  if (authType === 'mfa') {
    const credential = new DefaultAzureCredential();
    const tokenResponse = await credential.getToken('https://database.windows.net/.default');
    
    return {
      ...baseConfig,
      authentication: {
        type: 'azure-active-directory-access-token',
        options: {
          token: tokenResponse.token
        }
      }
    };
  }

  throw new Error(`Unsupported AUTH_TYPE: ${authType}. Use 'password' or 'mfa'`);
}

// Connection pool
let pool = null;

// Initialize database connection
async function initializeDb() {
  try {
    const dbConfig = await getDbConfig();
    console.log('Connecting to:', dbConfig.server);
    console.log('Database:', dbConfig.database);
    pool = await sql.connect(dbConfig);
    console.log('✓ Connected to Azure SQL Database');
  } catch (err) {
    console.error('✗ Database connection failed:', err.message);
    throw err;
  }
}

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'running',
    message: 'Azure DB Proxy API',
    authType: process.env.AUTH_TYPE || 'password',
    endpoints: {
      health: 'GET /',
      query: 'POST /api/query',
      test: 'GET /api/test'
    }
  });
});

// Test database connection
app.get('/api/test', async (req, res) => {
  try {
    const result = await pool.request().query('SELECT @@VERSION AS Version');
    res.json({
      status: 'success',
      message: 'Database connection successful',
      data: result.recordset
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      message: err.message
    });
  }
});

// Execute SQL query endpoint
app.post('/api/query', async (req, res) => {
  const { query, params } = req.body;

  if (!query) {
    return res.status(400).json({
      status: 'error',
      message: 'SQL query is required'
    });
  }

  try {
    const request = pool.request();

    // Add parameters if provided
    if (params && typeof params === 'object') {
      Object.keys(params).forEach(key => {
        request.input(key, params[key]);
      });
    }

    const result = await request.query(query);

    res.json({
      status: 'success',
      rowsAffected: result.rowsAffected,
      data: result.recordset || [],
      recordsets: result.recordsets
    });
  } catch (err) {
    console.error('Query error:', err.message);
    res.status(500).json({
      status: 'error',
      message: err.message,
      code: err.code
    });
  }
});

// Start server
async function startServer() {
  try {
    console.log(`Authentication: ${process.env.AUTH_TYPE || 'password'}`);
    await initializeDb();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📮 Ready to accept queries via Postman`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  if (pool) {
    await pool.close();
  }
  process.exit(0);
});

startServer();
