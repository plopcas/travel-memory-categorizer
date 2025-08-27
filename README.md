# Travel Memory Categorizer

A backend service that automatically categorizes travel memories by extracting location, date, and themes from natural language text. Built with Node.js, TypeScript, and Fastify.

## Features

- **Multi-language Support**: Automatic language detection and translation to English
- **Location Extraction**: Fuzzy matching against a gazetteer of countries and cities
- **Date Parsing**: Extracts dates from various formats including approximate dates
- **Theme Classification**: Categorizes memories into travel themes (Food, Culture, Outdoors, etc.)
- **Full-text Search**: Search through stored memories with filtering
- **RESTful API**: Clean API design with proper HTTP semantics
- **Error Handling**: Graceful fallbacks when extraction fails

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   API Layer     │    │  Processing      │    │  Data Layer     │
│                 │    │  Pipeline        │    │                 │
│ • POST /ingest  │───▶│ • Translation    │───▶│ • In-Memory     │
│ • GET /memories │    │ • Location       │    │   Repository    │
│ • GET /search   │    │ • Time           │    │ • MongoDB       │
│ • GET /health   │    │ • Theme          │    │   (Production)  │
└─────────────────┘    │ • Error Handling │    └─────────────────┘
                       └──────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd hopper-interview
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The service will start on `http://localhost:3000`

### Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm test` - Run unit tests
- `npm run test:coverage` - Run tests with coverage report

## API Documentation

Once the service is running, visit `http://localhost:3000/docs` for interactive API documentation.

### Endpoints

#### POST /api/ingest
Categorize a travel memory.

**Request:**
```json
{
  "text": "coffee in Paris with Anna, 2019",
  "metadata": {
    "date": "2019-08-15",
    "location": "Paris, France",
    "tags": ["vacation", "friends"]
  }
}
```

**Response:**
```json
{
  "id": "uuid-123",
  "original_text": "coffee in Paris with Anna, 2019",
  "translated_text": "coffee in Paris with Anna, 2019",
  "location": {
    "country": "France",
    "city": "Paris"
  },
  "date": "2019-01-01",
  "theme": ["Food"],
  "language": "en",
  "created_at": "2025-08-27T15:35:24.329Z",
  "updated_at": "2025-08-27T15:35:24.329Z"
}
```

#### GET /api/memories
Retrieve stored memories with pagination and filtering.

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `theme` - Filter by theme
- `country` - Filter by country
- `city` - Filter by city
- `date_from` - Filter from date (YYYY-MM-DD)
- `date_to` - Filter to date (YYYY-MM-DD)

#### GET /api/search
Search memories by text with optional filters.

**Query Parameters:**
- `q` - Search query (required)
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `theme` - Filter by theme
- `country` - Filter by country
- `city` - Filter by city

#### GET /health
Service health check.

## Manual Testing

### Automated Test Script

For quick testing, use the provided test scripts:

**Linux/Mac:**
```bash
./test-api.sh
```

**Windows:**
```cmd
test-api.bat
```

These scripts will test all endpoints with sample data and show the responses.

### Manual Testing Commands

### 1. Health Check
```bash
curl http://localhost:3000/health
```

### 2. Ingest Travel Memories

**Basic memory:**
```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "coffee in Paris with Anna, 2019"}'
```

**Museum visit:**
```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Visited the Louvre museum in Paris, amazing art collection"}'
```

**Food experience:**
```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Amazing restaurant dinner in Rome, delicious pasta and wine"}'
```

**Outdoor activity:**
```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Hiking in the mountains of Switzerland, beautiful views and fresh air"}'
```

**Shopping experience:**
```bash
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Shopping at the markets in Barcelona, bought some local crafts and souvenirs"}'
```

### 3. Retrieve Memories

**All memories:**
```bash
curl http://localhost:3000/api/memories
```

**With pagination:**
```bash
curl "http://localhost:3000/api/memories?page=1&limit=2"
```

**Filter by theme:**
```bash
curl "http://localhost:3000/api/memories?theme=Food"
```

**Filter by country:**
```bash
curl "http://localhost:3000/api/memories?country=France"
```

### 4. Search Memories

**Search by keyword:**
```bash
curl "http://localhost:3000/api/search?q=museum"
```

**Search with filters:**
```bash
curl "http://localhost:3000/api/search?q=food&country=Italy"
```

## Configuration

The service can be configured via environment variables:

```bash
# Server Configuration
PORT=3000
HOST=0.0.0.0

# MongoDB Configuration (for production)
MONGODB_URI=mongodb://localhost:27017
MONGODB_DATABASE=travel_memories

# Translation Service Configuration
TRANSLATION_PROVIDER=mock  # mock, google, deepl
TRANSLATION_API_KEY=your_api_key_here

# Logging Configuration
LOG_LEVEL=info  # debug, info, warn, error
```

Copy `.env.example` to `.env` and modify as needed.

## Data Assets

### Supported Locations
- **15 countries** including France, Spain, Italy, Germany, UK, US, Japan, China, etc.
- **30+ cities** including Paris, London, Rome, Madrid, Tokyo, New York, etc.
- **Multilingual aliases** for fuzzy matching

### Theme Categories
- **Food** - Restaurants, cafes, local cuisine
- **Culture** - Museums, art, history, architecture
- **Outdoors** - Hiking, beaches, nature, parks
- **Shopping** - Markets, souvenirs, local products
- **Transportation** - Trains, flights, local transport
- **Accommodation** - Hotels, hostels, stays
- **Entertainment** - Nightlife, shows, sports
- **People** - Friends, locals, social experiences
- **Learning** - Education, skills, discoveries
- **Miscellaneous** - Everything else

## Development

### Project Structure
```
src/
├── config/           # Configuration management
├── models/           # Data models and schemas
├── modules/          # Processing pipeline modules
├── repositories/     # Data access layer
├── routes/           # API endpoints
├── services/         # Business logic orchestration
└── utils/            # Utilities and helpers

tests/
├── unit/             # Unit tests
└── integration/      # Integration tests

data/
├── gazetteer/        # Location data
└── themes/           # Theme dictionaries
```

### Running Tests
```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- translation.test.ts
```

### Adding New Locations
Edit `data/gazetteer/places.json` to add new countries and cities with their aliases.

### Adding New Themes
Edit `data/themes/themes.json` to add new themes and keywords.

## Technical Decisions

### Framework Choice: Fastify + TypeScript
- **Performance**: Fastify is faster than Express with better async/await support
- **Type Safety**: TypeScript provides better development experience and fewer runtime errors
- **Validation**: Built-in JSON schema validation
- **Documentation**: Automatic OpenAPI/Swagger generation

### Processing Pipeline Architecture
- **Modular Design**: Each processing step is a separate module for maintainability
- **Parallel Processing**: Location, time, and theme extraction run concurrently
- **Error Resilience**: Each module has fallback behavior when processing fails
- **Extensibility**: Easy to add new processing modules or modify existing ones

### Data Storage Strategy
- **Development**: In-memory storage for quick setup and testing
- **Production**: MongoDB with proper indexing for search and filtering
- **Scalability**: Repository pattern allows easy database switching

### NLP Approach
- **Translation**: Pluggable providers (Google, DeepL, mock) with fallback
- **Location**: Fuzzy string matching with confidence scoring
- **Time**: Chrono-node for robust date parsing including natural language
- **Themes**: Keyword-based classification with weighted scoring

## Production Deployment

1. **Database Setup**: Configure MongoDB connection in environment variables
2. **Translation Service**: Set up Google Translate or DeepL API keys
3. **Environment**: Set `NODE_ENV=production`
4. **Build**: Run `npm run build`
5. **Start**: Run `npm start`

## Troubleshooting

### Common Issues

**Service won't start:**
- Check if port 3000 is available
- Verify Node.js version (16+)
- Check for TypeScript compilation errors

**Location extraction issues:**
- The fuzzy matching algorithm may need tuning
- Add more location aliases in the gazetteer
- Check for typos in location names

**Theme classification not working:**
- Add more keywords to theme dictionaries
- Check if text contains recognizable travel terms
- Verify preprocessing is working correctly

## Example Workflow

Here's a complete example of using the service:

```bash
# 1. Start the service
npm run dev

# 2. Check service health
curl http://localhost:3000/health

# 3. Add some travel memories
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Had amazing sushi in Tokyo, best meal of my trip in 2023"}'

curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Visited the Colosseum in Rome, incredible ancient architecture"}'

curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Hiking in the Swiss Alps, breathtaking mountain views"}'

# 4. Retrieve all memories
curl http://localhost:3000/api/memories

# 5. Search for specific content
curl "http://localhost:3000/api/search?q=food"

# 6. Filter by location
curl "http://localhost:3000/api/memories?country=Italy"
```

## API Response Examples

### Successful Ingest Response
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "original_text": "Had amazing sushi in Tokyo, best meal of my trip in 2023",
  "translated_text": "Had amazing sushi in Tokyo, best meal of my trip in 2023",
  "location": {
    "country": "Japan",
    "city": "Tokyo"
  },
  "date": "2023-01-01",
  "theme": ["Food"],
  "language": "en",
  "created_at": "2025-08-27T15:35:24.329Z",
  "updated_at": "2025-08-27T15:35:24.329Z"
}
```

### Paginated Memories Response
```json
{
  "data": [
    {
      "id": "memory-1",
      "original_text": "Travel memory 1...",
      "location": {"country": "France", "city": "Paris"},
      "date": "2023-06-15",
      "theme": ["Culture"],
      "language": "en"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

### Error Response
```json
{
  "error": "Bad Request",
  "message": "Text field is required and cannot be empty"
}
```

## Performance Notes

- **Processing Time**: ~200-500ms per memory depending on text complexity
- **Memory Usage**: Lightweight in-memory storage for demo; MongoDB recommended for production
- **Concurrency**: Handles multiple concurrent requests
- **Rate Limiting**: Not implemented (add nginx or API gateway for production)

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript best practices
- Add unit tests for new features
- Update documentation for API changes
- Use conventional commit messages
- Ensure all tests pass before submitting

## Quick Demo

Once the service is running, try these commands:

```bash
# Add a travel memory
curl -X POST http://localhost:3000/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"text": "Had amazing sushi in Tokyo, best meal of my trip in 2023"}'

# Get all memories
curl http://localhost:3000/api/memories

# Search for specific content
curl "http://localhost:3000/api/search?q=sushi"
```

## Status

✅ **Service is fully functional and ready for use!**

- All API endpoints working
- Complete processing pipeline implemented
- Comprehensive error handling
- Unit tests included
- Documentation complete

## License

MIT License - see LICENSE file for details.
