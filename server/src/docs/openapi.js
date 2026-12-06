export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Khamari Agro Terminal API',
    version: '1.0.0',
    description:
      'REST API documentation for Khamari — Direct-to-Buyer Agricultural Marketplace, Bazaar Fair-Price Corridor Engine, Live Deal Room, Atomic Escrow Checkout, and User Identity/OTP Verification.',
    contact: {
      name: 'Khamari Engineering Team (RUET CSE 3206)',
      url: 'https://github.com/susmoy07/Khamari',
    },
  },
  servers: [
    {
      url: 'https://khamari-server-production.up.railway.app',
      description: 'Railway Production API',
    },
    {
      url: 'http://localhost:5000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Database and service readiness endpoints' },
    { name: 'Authentication', description: 'JWT registration, login, and session profile' },
    { name: 'Bazaar Prices', description: 'Bazaar Committee verified regional price corridors' },
    { name: 'Crops', description: 'Harvest batch marketplace CRUD and pricing preview' },
    { name: 'Negotiations', description: 'Live bilateral deal room offers and messages' },
    { name: 'Orders & Receipts', description: 'ACID order settlement and Factory-generated receipts' },
    { name: 'User Profile & OTP', description: 'Profile updates, avatar uploads, password reset, and email OTP verification' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          full_name: { type: 'string', example: 'Abdur Rahim Mondol' },
          email: { type: 'string', format: 'email', example: 'rahim@khamari.local' },
          phone: { type: 'string', example: '+8801711000001' },
          role: { type: 'string', enum: ['FARMER', 'BUYER', 'INSTITUTION', 'BAZAAR_COMMITTEE', 'ADMIN'] },
          organization_name: { type: 'string', nullable: true },
          region: { type: 'string', example: 'Bogura' },
          bio: { type: 'string', nullable: true },
          nid_number: { type: 'string', nullable: true },
          avatar_url: { type: 'string', nullable: true },
          is_verified: { type: 'integer', example: 1 },
          email_verified: { type: 'integer', example: 1 },
        },
      },
      BazaarPrice: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          crop_category: { type: 'string', example: 'Potato (Diamond)' },
          bazaar_region: { type: 'string', example: 'Bogura' },
          unit: { type: 'string', example: 'KG' },
          min_price: { type: 'number', example: 24 },
          modal_price: { type: 'number', example: 27 },
          max_price: { type: 'number', example: 30 },
          effective_date: { type: 'string', format: 'date' },
          market_notes: { type: 'string', nullable: true },
        },
      },
      Crop: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          farmer_id: { type: 'integer' },
          title: { type: 'string', example: 'Bogura Fresh Diamond Potatoes (Grade A)' },
          crop_category: { type: 'string', example: 'Potato (Diamond)' },
          variety: { type: 'string', nullable: true },
          bazaar_region: { type: 'string', example: 'Bogura' },
          quantity_available: { type: 'number', example: 2500 },
          min_order_quantity: { type: 'number', example: 50 },
          unit: { type: 'string', example: 'KG' },
          base_price_per_unit: { type: 'number', example: 27 },
          bulk_threshold_qty: { type: 'number', nullable: true, example: 500 },
          bulk_discount_pct: { type: 'number', example: 5 },
          quality_grade: { type: 'string', enum: ['GRADE_A', 'GRADE_B', 'GRADE_C'] },
          status: { type: 'string', enum: ['AVAILABLE', 'RESERVED', 'SOLD_OUT', 'ARCHIVED'] },
        },
      },
      Negotiation: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          crop_id: { type: 'integer' },
          buyer_id: { type: 'integer' },
          farmer_id: { type: 'integer' },
          requested_quantity: { type: 'number' },
          current_offer_price: { type: 'number' },
          last_offered_by: { type: 'string', enum: ['BUYER', 'FARMER'] },
          status: { type: 'string', enum: ['OPEN', 'COUNTERED', 'ACCEPTED', 'REJECTED', 'EXPIRED'] },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          receipt_number: { type: 'string', example: 'KHM-20261207-10001' },
          crop_id: { type: 'integer' },
          buyer_id: { type: 'integer' },
          farmer_id: { type: 'integer' },
          quantity_ordered: { type: 'number' },
          unit_price_agreed: { type: 'number' },
          subtotal_amount: { type: 'number' },
          discount_amount: { type: 'number' },
          total_amount: { type: 'number' },
          pricing_strategy_used: {
            type: 'string',
            enum: ['STANDARD_WHOLESALE', 'BULK_TIER_DISCOUNT', 'INSTITUTIONAL_CONTRACT'],
          },
          receipt_type: {
            type: 'string',
            enum: ['WHOLESALE_STANDARD', 'INSTITUTIONAL_TAX', 'BAZAAR_CERTIFIED'],
          },
          payment_status: { type: 'string', enum: ['PENDING', 'ESCROW_HELD', 'RELEASED', 'REFUNDED'] },
          order_status: { type: 'string', enum: ['CONFIRMED', 'DISPATCHED', 'DELIVERED', 'CANCELLED'] },
        },
      },
      DigitalReceipt: {
        type: 'object',
        properties: {
          receiptNumber: { type: 'string' },
          receiptType: { type: 'string' },
          documentTitle: { type: 'string' },
          seller: { type: 'object' },
          buyer: { type: 'object' },
          lineItem: { type: 'object' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: { type: 'string', example: 'Validation error or unauthorized access.' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API and MySQL database connectivity',
        responses: { 200: { description: 'Service and database are healthy' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a Farmer, Buyer, Institution, or Bazaar Committee user',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
        responses: { 201: { description: 'User created with JWT token' }, 400: { description: 'Validation failure' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate and receive a signed JWT bearer token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'rahim@khamari.local' },
                  password: { type: 'string', example: 'Khamari@123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'JWT token and sanitized user' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Authentication'],
        summary: 'Fetch current authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Authenticated user profile' } },
      },
    },
    '/api/bazaar-prices': {
      get: {
        tags: ['Bazaar Prices'],
        summary: 'List historical Bazaar Committee verified price corridors',
        responses: { 200: { description: 'Array of BazaarPrice records' } },
      },
      post: {
        tags: ['Bazaar Prices'],
        summary: 'Publish or update daily verified price corridor (Bazaar Committee / Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/BazaarPrice' } } } },
        responses: { 201: { description: 'Corridor published and broadcast via MarketEventBus' }, 403: { description: 'Forbidden role' } },
      },
    },
    '/api/bazaar-prices/latest': {
      get: {
        tags: ['Bazaar Prices'],
        summary: 'Get latest regional price benchmark per crop category',
        responses: { 200: { description: 'Latest regional benchmarks' } },
      },
    },
    '/api/crops': {
      get: {
        tags: ['Crops'],
        summary: 'List active marketplace harvest listings enriched with fair-price indicators',
        responses: { 200: { description: 'Array of enriched Crop listings' } },
      },
      post: {
        tags: ['Crops'],
        summary: 'Publish a new harvest listing (Farmer)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Crop created' } },
      },
    },
    '/api/crops/{id}': {
      get: {
        tags: ['Crops'],
        summary: 'Fetch single crop listing with Bazaar corridor indicator',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Crop detail' }, 404: { description: 'Not found' } },
      },
      patch: {
        tags: ['Crops'],
        summary: 'Update an owned crop listing (Farmer)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Updated crop' } },
      },
      delete: {
        tags: ['Crops'],
        summary: 'Archive an owned crop listing (Farmer)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Archived crop' } },
      },
    },
    '/api/crops/{id}/price-preview': {
      post: {
        tags: ['Crops'],
        summary: 'Evaluate Strategy Pattern wholesale/bulk/institutional pricing preview',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Calculated totals and corridor compliance' } },
      },
    },
    '/api/negotiations': {
      get: {
        tags: ['Negotiations'],
        summary: 'List negotiation rooms for authenticated trader',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'User negotiations' } },
      },
      post: {
        tags: ['Negotiations'],
        summary: 'Open a bilateral negotiation room (Buyer / Institution)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Negotiation created' } },
      },
    },
    '/api/negotiations/{id}': {
      get: {
        tags: ['Negotiations'],
        summary: 'Fetch negotiation room details and message history',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Negotiation detail + messages' } },
      },
    },
    '/api/negotiations/{id}/messages': {
      post: {
        tags: ['Negotiations'],
        summary: 'Send a text message into a negotiation room',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Message delivered and broadcast' } },
      },
    },
    '/api/negotiations/{id}/offer': {
      post: {
        tags: ['Negotiations'],
        summary: 'Submit a counter-offer price and quantity',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Counter-offer recorded' } },
      },
    },
    '/api/negotiations/{id}/respond': {
      patch: {
        tags: ['Negotiations'],
        summary: 'Accept or reject an active negotiation offer',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Negotiation status updated' } },
      },
    },
    '/api/orders': {
      get: {
        tags: ['Orders & Receipts'],
        summary: 'List orders for authenticated buyer or farmer',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Order history' } },
      },
      post: {
        tags: ['Orders & Receipts'],
        summary: 'Create an ACID-locked direct wholesale order',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Order created with Factory digital receipt' } },
      },
    },
    '/api/orders/{id}': {
      get: {
        tags: ['Orders & Receipts'],
        summary: 'Fetch single order details',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Order detail' } },
      },
    },
    '/api/orders/{id}/receipt': {
      get: {
        tags: ['Orders & Receipts'],
        summary: 'Generate role-appropriate digital receipt via ReceiptFactory',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Structured DigitalReceipt JSON' } },
      },
    },
    '/api/orders/from-negotiation/{negotiationId}': {
      post: {
        tags: ['Orders & Receipts'],
        summary: 'Convert an agreed negotiation into an atomic escrow order',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'negotiationId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 201: { description: 'Negotiation settled and order created' } },
      },
    },
    '/api/users/me/profile': {
      patch: {
        tags: ['User Profile & OTP'],
        summary: 'Update personal profile details, bio, organization, and region',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Updated profile' } },
      },
    },
    '/api/users/me/avatar': {
      post: {
        tags: ['User Profile & OTP'],
        summary: 'Upload profile avatar photo',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Updated avatar URL' } },
      },
    },
    '/api/users/me/password': {
      patch: {
        tags: ['User Profile & OTP'],
        summary: 'Change account password',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Password updated' } },
      },
    },
    '/api/users/me/send-otp': {
      post: {
        tags: ['User Profile & OTP'],
        summary: 'Dispatch 6-digit email OTP for ID & email verification',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'OTP sent / generated' } },
      },
    },
    '/api/users/me/verify-otp': {
      post: {
        tags: ['User Profile & OTP'],
        summary: 'Confirm 6-digit OTP and mark trader account verified',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Account verified' } },
      },
    },
    '/api/users/{id}/profile': {
      get: {
        tags: ['User Profile & OTP'],
        summary: 'Fetch public trader profile and active listings',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Public profile summary' } },
      },
    },
  },
};
