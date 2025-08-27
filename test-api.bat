@echo off
REM Travel Memory Categorizer API Test Script for Windows
REM Make sure the service is running on localhost:3000 before running this script

set BASE_URL=http://localhost:3000
echo 🚀 Testing Travel Memory Categorizer API
echo Base URL: %BASE_URL%
echo.

echo ===== HEALTH CHECK =====
curl -s %BASE_URL%/health
echo.
echo.

echo ===== ADDING TRAVEL MEMORIES =====
echo.

echo Testing: Food Memory - Tokyo Sushi
curl -s -X POST %BASE_URL%/api/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Had amazing sushi in Tokyo, best meal of my trip in 2023\"}"
echo.
echo.

echo Testing: Culture Memory - Louvre Museum
curl -s -X POST %BASE_URL%/api/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Visited the Louvre museum in Paris, incredible art collection\"}"
echo.
echo.

echo Testing: Outdoors Memory - Swiss Alps
curl -s -X POST %BASE_URL%/api/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Hiking in the Swiss Alps, breathtaking mountain views and fresh air\"}"
echo.
echo.

echo Testing: Shopping Memory - Barcelona Markets
curl -s -X POST %BASE_URL%/api/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Shopping at the local markets in Barcelona, bought handmade crafts\"}"
echo.
echo.

echo Testing: Accommodation Memory - Rome Hotel
curl -s -X POST %BASE_URL%/api/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"Stayed at a cozy hotel in Rome, great location near the Colosseum\"}"
echo.
echo.

echo ===== RETRIEVING MEMORIES =====
echo.

echo Testing: Get All Memories
curl -s %BASE_URL%/api/memories
echo.
echo.

echo Testing: Get Memories with Pagination
curl -s "%BASE_URL%/api/memories?limit=2"
echo.
echo.

echo Testing: Filter by Food Theme
curl -s "%BASE_URL%/api/memories?theme=Food"
echo.
echo.

echo Testing: Filter by Country (France)
curl -s "%BASE_URL%/api/memories?country=France"
echo.
echo.

echo ===== SEARCHING MEMORIES =====
echo.

echo Testing: Search for 'museum'
curl -s "%BASE_URL%/api/search?q=museum"
echo.
echo.

echo Testing: Search for 'food'
curl -s "%BASE_URL%/api/search?q=food"
echo.
echo.

echo Testing: Search for 'mountain'
curl -s "%BASE_URL%/api/search?q=mountain"
echo.
echo.

echo Testing: Search for 'hotel' with limit
curl -s "%BASE_URL%/api/search?q=hotel&limit=1"
echo.
echo.

echo ===== TESTING ERROR CASES =====
echo.

echo Testing: Empty Text Error
curl -s -X POST %BASE_URL%/api/ingest ^
  -H "Content-Type: application/json" ^
  -d "{\"text\": \"\"}"
echo.
echo.

echo Testing: Empty Search Query Error
curl -s "%BASE_URL%/api/search?q="
echo.
echo.

echo Testing: Invalid Date Filter Error
curl -s "%BASE_URL%/api/memories?date_from=invalid-date"
echo.
echo.

echo ===== TESTING COMPLETE =====
echo.
echo 🎉 API Testing Complete!
echo.
echo Next steps:
echo 1. Visit http://localhost:3000/docs for interactive API documentation
echo 2. Check the service logs for processing details
echo 3. Try adding your own travel memories!
echo.
echo Example curl commands:
echo curl -X POST http://localhost:3000/api/ingest \
echo   -H "Content-Type: application/json" \
echo   -d "{\"text\": \"Your travel memory here\"}"
echo.
echo curl "http://localhost:3000/api/search?q=your-search-term"
echo.
pause
