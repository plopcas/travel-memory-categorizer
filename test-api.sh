#!/bin/bash

# Travel Memory Categorizer API Test Script
# Make sure the service is running on localhost:3000 before running this script

BASE_URL="http://localhost:3000"
echo "🚀 Testing Travel Memory Categorizer API"
echo "Base URL: $BASE_URL"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to make API calls and format output
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local description=$4
    
    echo -e "${BLUE}Testing: $description${NC}"
    echo "Request: $method $endpoint"
    
    if [ -n "$data" ]; then
        echo "Data: $data"
        response=$(curl -s -X $method "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    else
        response=$(curl -s -X $method "$BASE_URL$endpoint")
    fi
    
    # Check if response contains expected content
    if [ -n "$response" ] && [[ "$response" == *"{"* ]]; then
        echo -e "${GREEN}✓ Success${NC}"
        echo "$response"
    else
        echo -e "${RED}✗ Failed${NC}"
        echo "Response: $response"
    fi
    
    echo ""
    echo "---"
    echo ""
}

# Test 1: Health Check
test_endpoint "GET" "/health" "" "Health Check"

# Test 2: Ingest Travel Memories
echo -e "${YELLOW}📝 Adding Travel Memories${NC}"
echo ""

test_endpoint "POST" "/api/ingest" \
    '{"text": "Had amazing sushi in Tokyo, best meal of my trip in 2023"}' \
    "Food Memory - Tokyo Sushi"

test_endpoint "POST" "/api/ingest" \
    '{"text": "Visited the Louvre museum in Paris, incredible art collection"}' \
    "Culture Memory - Louvre Museum"

test_endpoint "POST" "/api/ingest" \
    '{"text": "Hiking in the Swiss Alps, breathtaking mountain views and fresh air"}' \
    "Outdoors Memory - Swiss Alps"

test_endpoint "POST" "/api/ingest" \
    '{"text": "Shopping at the local markets in Barcelona, bought handmade crafts"}' \
    "Shopping Memory - Barcelona Markets"

test_endpoint "POST" "/api/ingest" \
    '{"text": "Stayed at a cozy hotel in Rome, great location near the Colosseum"}' \
    "Accommodation Memory - Rome Hotel"

# Test 3: Retrieve Memories
echo -e "${YELLOW}📚 Retrieving Memories${NC}"
echo ""

test_endpoint "GET" "/api/memories" "" "Get All Memories"

test_endpoint "GET" "/api/memories?limit=2" "" "Get Memories with Pagination"

test_endpoint "GET" "/api/memories?theme=Food" "" "Filter by Food Theme"

test_endpoint "GET" "/api/memories?country=France" "" "Filter by Country (France)"

# Test 4: Search Memories
echo -e "${YELLOW}🔍 Searching Memories${NC}"
echo ""

test_endpoint "GET" "/api/search?q=museum" "" "Search for 'museum'"

test_endpoint "GET" "/api/search?q=food" "" "Search for 'food'"

test_endpoint "GET" "/api/search?q=mountain" "" "Search for 'mountain'"

test_endpoint "GET" "/api/search?q=hotel&limit=1" "" "Search for 'hotel' with limit"

# Test 5: Error Cases
echo -e "${YELLOW}❌ Testing Error Cases${NC}"
echo ""

test_endpoint "POST" "/api/ingest" \
    '{"text": ""}' \
    "Empty Text Error"

test_endpoint "GET" "/api/search?q=" "" "Empty Search Query Error"

test_endpoint "GET" "/api/memories?date_from=invalid-date" "" "Invalid Date Filter Error"

# Summary
echo -e "${GREEN}🎉 API Testing Complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Visit http://localhost:3000/docs for interactive API documentation"
echo "2. Check the service logs for processing details"
echo "3. Try adding your own travel memories!"
echo ""
echo "Example curl commands:"
echo "curl -X POST http://localhost:3000/api/ingest \\"
echo "  -H 'Content-Type: application/json' \\"
echo "  -d '{\"text\": \"Your travel memory here\"}'"
echo ""
echo "curl 'http://localhost:3000/api/search?q=your-search-term'"
