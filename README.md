# Azure Database Proxy API

REST API pro připojení k Azure SQL Database a provádění SQL dotazů přes Postman.

## 🚀 Rychlý start

### 1. Instalace

```bash
npm install
```

### 2. Konfigurace `.env`

Upravte `.env` a zadejte údaje vaší Azure SQL Database:

#### Varianta 1: Azure AD s heslem
```env
DB_SERVER=your-server.database.windows.net
DB_NAME=your-database-name
AUTH_TYPE=password
DB_USER=your-email@domain.com
DB_PASSWORD=your-password
PORT=3000
```

**Poznámka:** Pokud vaše organizace používá Conditional Access policies, tento způsob nemusí fungovat.

#### Varianta 2: Azure AD přes MFA (doporučeno)
```env
DB_SERVER=your-server.database.windows.net
DB_NAME=your-database-name
AUTH_TYPE=mfa
PORT=3000
```

**Pro MFA:** Nejprve se přihlaste pomocí `az login --allow-no-subscriptions` v terminálu.

### 3. Spuštění

```bash
npm start
```

Server běží na `http://localhost:3000`

## 📮 API Endpointy

### 1. Health Check
**GET** `http://localhost:3000/`

Kontrola běhu serveru.

**Odpověď:**
```json
{
  "status": "running",
  "message": "Azure DB Proxy API",
  "endpoints": {
    "health": "GET /",
    "query": "POST /api/query",
    "test": "GET /api/test"
  }
}
```

### 2. Test připojení k databázi
**GET** `http://localhost:3000/api/test`

Ověření připojení k Azure SQL Database.

**Odpověď:**
```json
{
  "status": "success",
  "message": "Database connection successful",
  "data": [...]
}
```

### 3. Provedení SQL dotazu
**POST** `http://localhost:3000/api/query`

Spuštění libovolného SQL dotazu.

**Tělo požadavku:**
```json
{
  "query": "SELECT * FROM Users WHERE Age > @minAge",
  "params": {
    "minAge": 18
  }
}
```

**Příklad bez parametrů:**
```json
{
  "query": "SELECT TOP 10 * FROM Users"
}
```

**Odpověď (úspěch):**
```json
{
  "status": "success",
  "rowsAffected": [0],
  "data": [
    {
      "Id": 1,
      "Name": "John",
      "Age": 25
    }
  ],
  "recordsets": [[...]]
}
```

**Odpověď (chyba):**
```json
{
  "status": "error",
  "message": "Invalid object name 'Users'",
  "code": "EREQUEST"
}
```

## 📝 Příklady použití v Postman

### SELECT dotaz
```json
POST http://localhost:3000/api/query
Content-Type: application/json

{
  "query": "SELECT * FROM Products WHERE Price > 100"
}
```

### INSERT dotaz
```json
POST http://localhost:3000/api/query
Content-Type: application/json

{
  "query": "INSERT INTO Users (Name, Email, Age) VALUES (@name, @email, @age)",
  "params": {
    "name": "John Doe",
    "email": "john@example.com",
    "age": 30
  }
}
```

### UPDATE dotaz
```json
POST http://localhost:3000/api/query
Content-Type: application/json

{
  "query": "UPDATE Products SET Price = @newPrice WHERE Id = @id",
  "params": {
    "newPrice": 199.99,
    "id": 5
  }
}
```

### DELETE dotaz
```json
POST http://localhost:3000/api/query
Content-Type: application/json

{
  "query": "DELETE FROM Orders WHERE OrderDate < @date",
  "params": {
    "date": "2024-01-01"
  }
}
```

## 🔒 Bezpečnost

⚠️ **Důležité:** Tato aplikace je určena pro **lokální vývoj a testování**.

Pro produkční použití přidejte:
- Autentizaci (JWT, API klíče)
- Omezení typů SQL dotazů
- Rate limiting
- Validaci vstupních dat
- Logování požadavků
- Whitelist IP adres

## 🛠 Technologie

- **Node.js** - Runtime prostředí
- **Express** - Web framework
- **mssql** - Azure SQL Database driver
- **@azure/identity** - Azure AD autentizace
- **dotenv** - Správa proměnných prostředí
- **cors** - CORS middleware

## 📦 Struktura projektu

```
AzureDbProxy/
├── server.js          # Hlavní soubor serveru
├── package.json       # Závislosti projektu
├── .env               # Vaše nastavení (necommitovat!)
├── .gitignore         # Ignorované soubory
└── README.md          # Dokumentace
```

## 🔐 Nastavení Azure AD

Ujistěte se, že v Azure SQL Database je nastaven Azure AD administrátor a váš uživatel má přístup:

```sql
CREATE USER [user@domain.com] FROM EXTERNAL PROVIDER;
ALTER ROLE db_datareader ADD MEMBER [user@domain.com];
ALTER ROLE db_datawriter ADD MEMBER [user@domain.com];
```

## 🐛 Řešení problémů

**Chyba připojení:**
- Zkontrolujte údaje v `.env`
- Přidejte svou IP do Firewall Azure SQL
- Ověřte, že uživatel existuje v databázi

**"Cannot find module":**
```bash
npm install
```

**Port je obsazen:**
Změňte `PORT` v `.env`

**MFA nefunguje:**
Spusťte `az login --allow-no-subscriptions` a zkuste znovu

**Conditional Access blokuje přístup:**
Použijte metodu MFA (`AUTH_TYPE=mfa`) místo hesla

## 📄 Licence

ISC
# db-proxy
