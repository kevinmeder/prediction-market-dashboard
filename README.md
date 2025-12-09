# Prediction Market Dashboard

A Next.js dashboard for tracking and analyzing your Kalshi prediction market portfolio. View your positions, trading history, balance over time, and portfolio performance metrics.

## Features

- 📊 **Portfolio Overview** - Real-time balance, P&L, and position tracking
- 📈 **Balance Charts** - Visualize your account balance over time
- 📋 **Trading History** - View all fills and settlements with detailed metrics
- 💼 **Open Positions** - Track current positions with market data
- 🎯 **Portfolio Analytics** - Win rate, volume, and performance metrics
- 🔐 **Secure Authentication** - File-based RSA key authentication for Kalshi API

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI, Lucide Icons
- **Charts**: Recharts
- **Testing**: Vitest
- **API**: Kalshi Trading API

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- A Kalshi account with API access
- Kalshi API key and private key

### Installation

1. **Clone the repository**:

   ```bash
   git clone <repository-url>
   cd prediction-market-dashboard
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Set up environment variables** (see [Kalshi API Setup](#kalshi-api-setup) below)

4. **Run the development server**:

   ```bash
   npm run dev
   ```

5. **Open your browser**:

   Navigate to [http://localhost:3000](http://localhost:3000)

## Kalshi API Setup

This project uses file-based authentication for the Kalshi API, which is more secure than storing private keys in environment variables.

### Why File-Based Authentication?

✅ **More Secure** - Private key never stored in environment variables  
✅ **Easier to Manage** - Single file to backup and rotate  
✅ **Industry Standard** - Follows RSA private key best practices  
✅ **Git-Friendly** - Easy to exclude from version control

### Step 1: Generate Your API Key

1. **Log in to Kalshi**

   - Go to https://kalshi.com/account/profile

2. **Navigate to API Keys Section**

   - Look for "API Keys" on your profile settings page

3. **Create New API Key**

   - Click "Create New API Key"
   - Give it a descriptive name (e.g., "Dashboard Production Key")
   - Click generate

4. **Save Your Credentials**
   - **API Key ID**: Copy this (e.g., `a952bcbe-ec3b-4b5b-b8f9-11dae589608c`)
   - **Private Key**: This will be downloaded as a `.key` or `.txt` file
   - ⚠️ **Important**: The private key is shown **only once**!

### Step 2: Store Your Private Key

#### Option A: Using the `secrets/` Directory (Recommended)

1. **Create the secrets directory** (if it doesn't exist):

   ```bash
   mkdir -p secrets
   ```

2. **Save your private key**:

   - Move the downloaded key file: `mv ~/Downloads/kalshi-key.key secrets/private-key.pem`
   - Or create manually: `nano secrets/private-key.pem`
   - Paste your private key (should look like this):
     ```
     -----BEGIN RSA PRIVATE KEY-----
     MIIEpAIBAAKCAQEA...
     ...your key content...
     -----END RSA PRIVATE KEY-----
     ```

3. **Set proper permissions** (security best practice):

   ```bash
   chmod 600 secrets/private-key.pem
   ```

4. **Verify `.gitignore` excludes secrets**:
   ```bash
   echo "secrets/" >> .gitignore
   ```

#### Option B: Custom Location

You can store the key anywhere, just update the path in your environment variables.

### Step 3: Configure Environment Variables

Create or update your `.env.local` file:

```env
# Your API Key ID from Kalshi
KALSHI_API_KEY_ID=a952bcbe-ec3b-4b5b-b8f9-11dae589608c

# Path to your private key file
KALSHI_PRIVATE_KEY_PATH=secrets/private-key.pem

# Optional: Use demo environment for testing
KALSHI_USE_DEMO=false
```

**Alternative:** You can also use `KALSHI_PRIVATE_KEY` with the file path:

```env
KALSHI_API_KEY_ID=your-key-id
KALSHI_PRIVATE_KEY=secrets/private-key.pem
```

### Step 4: Test Your Setup

Run the test script:

```bash
npm run test:kalshi
```

Expected output:

```
🔍 Testing Kalshi API Connection...

📝 Creating client from environment variables...
✅ Client created successfully

1️⃣  Testing public endpoint (Exchange Status)...
✅ Exchange Status:
   - Exchange Active: true
   - Trading Active: true

2️⃣  Testing authenticated endpoint (Balance)...
✅ Balance:
   - Balance: $240.72
   - Payout: $0.00

🎉 All tests passed successfully!
```

### Using the API Client

#### Method 1: Environment Variables (Easiest)

```typescript
import { createKalshiClientFromEnv } from '@/lib/kalshi-api-client';

// Automatically loads from secrets/private-key.pem via environment
const client = createKalshiClientFromEnv();

const balance = await client.getBalance();
```

#### Method 2: Direct File Path

```typescript
import { createKalshiClientFromFile } from '@/lib/kalshi-api-client';

const client = createKalshiClientFromFile(
	'your-api-key-id',
	'secrets/private-key.pem'
);

const balance = await client.getBalance();
```

#### Method 3: Manual Loading

```typescript
import {
	loadPrivateKeyFromFile,
	createKalshiClient,
} from '@/lib/kalshi-api-client';

// Load key from file
const privateKey = await loadPrivateKeyFromFile('secrets/private-key.pem');

// Create client
const client = createKalshiClient({
	apiKey: {
		apiKeyId: 'your-api-key-id',
		privateKey,
	},
});
```

## Testing

This project includes comprehensive unit tests using Vitest.

### Run Tests

```bash
# Run tests in watch mode
npm test

# Run tests once
npm run test:run

# Run tests with coverage
npm run test:coverage
```

### Test Coverage

Tests cover:

- ✅ Portfolio aggregation and calculations
- ✅ Fill and settlement tracking
- ✅ Daily balance calculations
- ✅ Color utilities
- ✅ Market data caching
- ✅ Marked losses tracking

### Test Files

- `tests/lib/portfolio-aggregation.test.ts` - Portfolio calculations
- `tests/lib/fill-settlement-tracking.test.ts` - Fill/settlement matching
- `tests/lib/daily-balance-tracking.test.ts` - Balance tracking
- `tests/lib/colors.test.ts` - Color utilities
- `tests/lib/marked-losses.test.ts` - Loss tracking
- `tests/lib/market-data-cache.test.ts` - Cache management

### Integration Tests

```bash
# Test Kalshi API connection
npm run test:kalshi

# Debug API authentication
npx tsx tests/test-kalshi-debug.ts

# Test RSA signing
npx tsx tests/test-signing.ts
```

## Project Structure

```
prediction-market-dashboard/
├── .env.local                          # Your environment config
├── .gitignore                          # Must include secrets/
├── secrets/                            # Private keys (git-ignored)
│   ├── private-key.pem                # Your production key
│   └── README.md                       # Instructions for team
├── src/
│   ├── app/                            # Next.js app router pages
│   │   ├── page.tsx                    # Portfolio dashboard
│   │   ├── history/                    # Trading history page
│   │   └── open-positions/              # Open positions page
│   ├── components/                     # React components
│   │   ├── portfolio-*.tsx             # Portfolio components
│   │   ├── history-table.tsx           # History table
│   │   ├── open-positions-table.tsx    # Positions table
│   │   └── ui/                          # Reusable UI components
│   └── lib/                            # Core library code
│       ├── kalshi-api-client.ts        # Main API client
│       ├── portfolio-aggregation.ts    # Portfolio calculations
│       ├── daily-balance-tracking.ts   # Balance tracking
│       ├── fill-settlement-tracking.ts  # Fill/settlement logic
│       ├── market-data-cache.ts        # Market data caching
│       └── colors.ts                   # Color utilities
├── tests/                              # Test files
│   ├── lib/                            # Unit tests
│   ├── test-kalshi-api.ts              # API integration test
│   ├── test-kalshi-debug.ts            # Debug script
│   └── test-signing.ts                 # Signing test
└── vitest.config.ts                    # Vitest configuration
```

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm test` - Run tests in watch mode
- `npm run test:run` - Run tests once
- `npm run test:coverage` - Run tests with coverage
- `npm run test:kalshi` - Test Kalshi API connection

### Code Organization

- **API Client** (`src/lib/kalshi-api-client.ts`) - Handles all Kalshi API interactions
- **Portfolio Logic** (`src/lib/portfolio-aggregation.ts`) - Calculates portfolio metrics
- **Balance Tracking** (`src/lib/daily-balance-tracking.ts`) - Tracks balance over time
- **Fill Tracking** (`src/lib/fill-settlement-tracking.ts`) - Matches fills to settlements
- **Components** (`src/components/`) - React components for UI

## Security Best Practices

### 1. File Permissions

Set restrictive permissions on your private key:

```bash
chmod 600 secrets/private-key.pem
```

This ensures only you can read/write the file.

### 2. Git Ignore

Ensure `secrets/` is in `.gitignore`:

```gitignore
# Secrets
secrets/
*.pem
*.key
.env.local
```

### 3. Environment-Specific Keys

Use different keys for different environments:

```
secrets/
├── development-key.pem
├── staging-key.pem
└── production-key.pem
```

Then in your code:

```typescript
const environment = process.env.NODE_ENV || 'development';
const keyPath = `secrets/${environment}-key.pem`;
const client = createKalshiClientFromFile(apiKeyId, keyPath);
```

### 4. Never Commit Private Keys

**Never** commit private keys to git:

- ❌ Don't paste them in code
- ❌ Don't put them in `.env` files that might be committed
- ❌ Don't store them in public repositories
- ✅ Use `.gitignore` to exclude `secrets/` directory
- ✅ Use file-based loading
- ✅ Store backups in secure password managers

### 5. Key Rotation

Rotate your keys regularly:

```typescript
// Generate new key on Kalshi dashboard
// Save as secrets/new-private-key.pem
// Test with new key
const newClient = createKalshiClientFromFile(
	'new-api-key-id',
	'secrets/new-private-key.pem'
);

// Verify it works
await newClient.getExchangeStatus();

// Update environment variables
// Delete old key file
```

## Deployment

### Vercel

1. **Set environment variables** in Vercel dashboard:

   ```
   KALSHI_API_KEY_ID=your-key-id
   KALSHI_PRIVATE_KEY=-----BEGIN RSA PRIVATE KEY-----\nMIIEpAIBAA...\n-----END RSA PRIVATE KEY-----
   ```

   Or use `KALSHI_PRIVATE_KEY_PATH` if you can upload files.

2. **Deploy**:

   ```bash
   vercel
   ```

### Other Platforms

For platforms with file system access:

1. Upload `secrets/private-key.pem` via SFTP/SSH
2. Set environment variables:
   ```env
   KALSHI_API_KEY_ID=your-key-id
   KALSHI_PRIVATE_KEY_PATH=/app/secrets/private-key.pem
   ```

## Troubleshooting

### Error: "Failed to load private key from file"

**Causes:**

- File doesn't exist at specified path
- Incorrect file permissions
- Wrong path in environment variables

**Solutions:**

```bash
# Check if file exists
ls -la secrets/private-key.pem

# Check file contents
cat secrets/private-key.pem

# Verify it's in PEM format (should start with -----BEGIN RSA PRIVATE KEY-----)
head -n 1 secrets/private-key.pem

# Check environment variables
cat .env.local
```

### Error: "Invalid private key format"

**Cause:** Private key is not in the correct RSA PEM format

**Solution:**

1. Re-download your private key from Kalshi
2. Ensure it starts with `-----BEGIN RSA PRIVATE KEY-----`
3. Ensure it ends with `-----END RSA PRIVATE KEY-----`
4. No extra whitespace or characters

### Error: "EACCES: permission denied"

**Cause:** File permissions are too restrictive or too open

**Solution:**

```bash
# Set correct permissions
chmod 600 secrets/private-key.pem

# Verify ownership
ls -la secrets/private-key.pem
```

### Error: "ENOENT: no such file or directory"

**Cause:** Path is incorrect or file doesn't exist

**Solution:**

```bash
# Check current directory
pwd

# Check if secrets folder exists
ls -la secrets/

# Create if needed
mkdir -p secrets

# Verify path in .env.local matches actual file location
```

## Examples

See comprehensive examples in:

- `src/lib/kalshi-api-file-auth-example.ts` - 11 file-based authentication examples
- `src/lib/kalshi-api-auth-examples.ts` - General authentication examples
- `tests/test-kalshi-api.ts` - Test script

## Resources

- **Kalshi API Documentation**: https://docs.kalshi.com
- **API Keys Guide**: https://docs.kalshi.com/getting_started/api_keys
- **Generate API Keys**: https://kalshi.com/account/profile
- **Support**: support@kalshi.com
- **Next.js Documentation**: https://nextjs.org/docs

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

---

**Questions?** Check the examples in `src/lib/kalshi-api-file-auth-example.ts` or see the detailed API documentation at `src/lib/KALSHI_API_README.md`.
