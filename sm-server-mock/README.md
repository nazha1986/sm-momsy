# 🎭 SM Momsy Mock Server

Node.js/Express mock server that simulates Maersk carrier API responses with progressive tracking phases.

---

## 📖 Overview

The mock server provides realistic container tracking simulation with:
- **Two pre-configured shipments** with different complexity levels
- **Phase-based progression** to simulate container movement over time
- **Dynamic event generation** based on configured dates
- **RESTful API** matching Maersk API structure
- **Configuration endpoints** to advance tracking phases

This allows complete testing without:
- Real carrier API credentials
- External API dependencies
- Rate limits or costs

---

## 🛠️ Tech Stack

- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **CORS** - Cross-origin support

---

## 📋 Prerequisites

- **Node.js 18+** - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Server

```bash
node app-carriers.js
```

Server starts on: **http://127.0.0.1:8081**

### 3. Configure Backend

Update `sm-momsy-backend/src/main/resources/application.yml`:

```yaml
carriers:
  maersk:
    enabled: true
    api:
      base-url: http://localhost:8081/api/maersk
    oauth:
      token-url: http://localhost:8081/api/maersk/oauth2/token
```

---

## 📦 Pre-configured Shipments

### Shipment 1: MRSU8488665 (Simple Journey)

**Route:** Lodz (Poland) → Gdansk → Bremerhaven → Limassol (Cyprus) → Ashdod (Israel)

**Journey:**
1. **Phase 1**: Pickup at Lodz, Poland
2. **Phase 2**: Loaded at Gdansk port
3. **Phase 3**: Transshipment through Bremerhaven + Limassol
4. **Phase 4**: Arrival at Ashdod
5. **Phase 5**: Final delivery (gate-out)

**Current Phase:** 3 (Bremerhaven + Cyprus transit)

### Shipment 2: 257556522 (Complex Multi-leg)

**Route:** Yarimca (Turkey) → Port Said (Egypt) → Jeddah (Saudi Arabia)

**Journey:**
1. **Phase 1**: Container stuffing at Yarimca
2. **Phase 2**: First voyage to Port Said
3. **Phase 3**: Transshipment at Port Said
4. **Phase 4**: Second voyage to Jeddah
5. **Phase 5**: Final delivery at Jeddah

**Current Phase:** 5 (Delivered)

---

## 🔌 API Endpoints

### Get Tracking Events

```http
GET /api/maersk/events?equipmentReference={container_number}
```

**Parameters:**
- `equipmentReference`: Container number or booking reference
  - `MRSU8488665` - Simple shipment
  - `257556522` - Complex multi-leg shipment

**Example:**
```bash
curl "http://localhost:8081/api/maersk/events?equipmentReference=MRSU8488665"
```

**Response:**
```json
{
  "events": [
    {
      "eventID": "13711150669",
      "eventType": "EQUIPMENT",
      "eventDateTime": "2025-12-20T00:00:00.000Z",
      "eventClassifierCode": "ACT",
      "equipmentEventTypeCode": "GTOT",
      "equipmentReference": "MRSU8488665",
      "ISOEquipmentCode": "45G1",
      "emptyIndicatorCode": "EMPTY",
      "transportCall": {
        "transportCallID": "tc-plofz04-001",
        "modeOfTransport": "RAIL",
        "location": {
          "locationName": "SPEDCONT LODZ",
          "UNLocationCode": "PLOFZ",
          "facilityCode": "OFZ04"
        }
      }
    }
    // ... more events
  ]
}
```

### OAuth Token (Mock)

```http
POST /api/maersk/oauth2/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&client_id=xxx&client_secret=xxx
```

**Response:**
```json
{
  "access_token": "VALORE_TOKEN_DI_ACCESSO",
  "token_type": "bearer",
  "expires_in": 3600
}
```

### Get Current Configuration

```http
GET /api/config
```

Shows current phase and date configuration for all shipments.

**Response:**
```json
{
  "MRSU8488665": {
    "baseDate": "2025-12-20T00:00:00.000Z",
    "etaAshdod": "2026-01-17T14:30:00.000Z",
    "currentPhase": 3
  },
  "257556522": {
    "baseDate": "2025-08-13T00:00:00.000Z",
    "etaJeddah": "2025-09-23T16:00:00.000Z",
    "currentPhase": 5
  }
}
```

### Advance Tracking Phase

```http
POST /api/config/update
Content-Type: application/json

{
  "equipmentRef": "MRSU8488665",
  "currentPhase": 4
}
```

**Parameters:**
- `equipmentRef`: Container/booking number
- `currentPhase`: Phase number (0-5)
- `baseDate`: (Optional) New base date (ISO format)
- `eta`: (Optional) New ETA (ISO format)

**Example - Advance to next phase:**
```bash
curl -X POST http://localhost:8081/api/config/update \
  -H "Content-Type: application/json" \
  -d '{
    "equipmentRef": "MRSU8488665",
    "currentPhase": 4
  }'
```

**Example - Reset to beginning:**
```bash
curl -X POST http://localhost:8081/api/config/update \
  -H "Content-Type: application/json" \
  -d '{
    "equipmentRef": "257556522",
    "currentPhase": 1,
    "baseDate": "2025-12-25T00:00:00Z"
  }'
```

---

## 🎯 Testing Workflow

### 1. Start Mock Server

```bash
node app-carriers.js
```

### 2. Create Tracking in Frontend

- Login to frontend
- Navigate to "Track Container"
- Add new tracking:
  - Container: `MRSU8488665`
  - Carrier: Maersk
  - Origin: Lodz
  - Destination: Ashdod

### 3. View Current Events

The system will fetch events from mock server (currently at Phase 3):
- Pickup events in Lodz
- Loading at Gdansk
- Transit through Bremerhaven
- Transit through Limassol (Cyprus)

### 4. Advance to Next Phase

```bash
# Advance to Phase 4 (Arrival at Ashdod)
curl -X POST http://localhost:8081/api/config/update \
  -H "Content-Type: application/json" \
  -d '{"equipmentRef": "MRSU8488665", "currentPhase": 4}'
```

### 5. Refresh Tracking

In frontend, click "Refresh" on the tracking - new events appear!

### 6. Continue Advancing

```bash
# Advance to Phase 5 (Final delivery)
curl -X POST http://localhost:8081/api/config/update \
  -H "Content-Type: application/json" \
  -d '{"equipmentRef": "MRSU8488665", "currentPhase": 5}'
```

---

## 🏗️ Mock Server Architecture

### Event Generation

The server uses **phase-based filtering** to return events progressively:

```javascript
const CONFIG = {
  MRSU8488665: {
    baseDate: new Date("2025-12-20T00:00:00Z"),
    etaAshdod: new Date("2026-01-17T14:30:00Z"),
    currentPhase: 3  // Only events with phase <= 3 are returned
  }
};

function generateMRSU8488665Events(config) {
  const allEvents = [
    { phase: 1, /* pickup events */ },
    { phase: 2, /* gdansk events */ },
    { phase: 3, /* bremerhaven + cyprus */ },
    { phase: 4, /* ashdod arrival */ },
    { phase: 5, /* delivery */ }
  ];
  
  // Filter by current phase
  return allEvents.filter(evt => 
    !evt.phase || evt.phase <= currentPhase
  );
}
```

### Dynamic Dates

Dates are calculated dynamically from `baseDate`:

```javascript
function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// Example: Event 14 days after base date
eventDateTime: addDays(baseDate, 14).toISOString()
```

### Event Structure

Events follow Maersk API structure:

```javascript
{
  eventID: "unique-id",
  eventType: "EQUIPMENT",  // or "TRANSPORT"
  eventDateTime: "2025-12-20T00:00:00Z",
  eventClassifierCode: "ACT",  // ACT=Actual, EST=Estimated
  equipmentEventTypeCode: "LOAD",  // GTOT, GTIN, LOAD, DISC
  equipmentReference: "MRSU8488665",
  transportCall: {
    vessel: { ... },
    location: { ... },
    modeOfTransport: "VESSEL"  // or TRUCK, RAIL
  }
}
```

---

## 📝 Event Type Codes

### Equipment Event Types
- **GTOT** - Gate Out (container leaving terminal)
- **GTIN** - Gate In (container entering terminal)
- **LOAD** - Loaded onto vessel
- **DISC** - Discharged from vessel
- **STUF** - Container stuffed (packed)

### Transport Event Types
- **ARRI** - Vessel arrival
- **DEPA** - Vessel departure

### Event Classifier
- **ACT** - Actual (happened)
- **EST** - Estimated (future)

### Empty Indicator
- **EMPTY** - Empty container
- **LADEN** - Container with cargo

---

## 🧪 Advanced Testing Scenarios

### Test Complete Journey

```bash
# Start from beginning
curl -X POST http://localhost:8081/api/config/update \
  -H "Content-Type: application/json" \
  -d '{"equipmentRef": "MRSU8488665", "currentPhase": 1}'

# Check events
curl "http://localhost:8081/api/maersk/events?equipmentReference=MRSU8488665"

# Advance phase by phase
for phase in 2 3 4 5; do
  curl -X POST http://localhost:8081/api/config/update \
    -H "Content-Type: application/json" \
    -d "{\"equipmentRef\": \"MRSU8488665\", \"currentPhase\": $phase}"
  
  echo "\nPhase $phase events:"
  curl "http://localhost:8081/api/maersk/events?equipmentReference=MRSU8488665"
  sleep 2
done
```

### Test with Different Dates

```bash
# Set custom start date
curl -X POST http://localhost:8081/api/config/update \
  -H "Content-Type: application/json" \
  -d '{
    "equipmentRef": "MRSU8488665",
    "currentPhase": 1,
    "baseDate": "2025-12-30T00:00:00Z",
    "eta": "2026-02-15T14:30:00Z"
  }'
```

### Test Multi-container Booking

```bash
# Complex shipment with transhipment
curl "http://localhost:8081/api/maersk/events?equipmentReference=257556522"
```

---

## 🔧 Customization

### Add New Shipment

Edit `app-carriers.js`:

```javascript
const CONFIG = {
  // Add your shipment
  "MYCU1234567": {
    baseDate: new Date("2025-12-25T00:00:00Z"),
    etaDestination: new Date("2026-01-20T10:00:00Z"),
    currentPhase: 1
  }
};

// Create event generator function
function generateMYCU1234567Events(config) {
  const allEvents = [
    // Define your events here
  ];
  return allEvents.filter(evt => 
    !evt.phase || evt.phase <= config.currentPhase
  );
}

// Add to endpoint handler
if (equipmentRef === "MYCU1234567") {
  events = generateMYCU1234567Events(CONFIG.MYCU1234567);
}
```

### Change Port/Server

```javascript
// In app-carriers.js, last line:
app.listen(9000, "127.0.0.1", function () {
  // Changed from 8081 to 9000
});
```

---

## 🐛 Troubleshooting

### Port Already in Use

```bash
# Windows
netstat -ano | findstr :8081
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8081 | xargs kill -9
```

### Backend Cannot Connect

1. Verify mock server is running (check console output)
2. Ensure URL in backend config: `http://localhost:8081/api/maersk`
3. Check firewall settings
4. Test endpoint directly:
   ```bash
   curl http://localhost:8081/api/config
   ```

### No Events Returned

1. Check container number is correct
2. Verify phase configuration: `curl http://localhost:8081/api/config`
3. Check server console for errors
4. Ensure phase > 0 (phase 0 only returns ETA)

### Events Don't Update

After calling `/api/config/update`, you need to:
1. **Refresh** the tracking in the frontend (click refresh button)
2. Or **restart** the backend to clear cache

---

## 📊 Console Output

Server logs all requests:

```
============================================================
Maersk Tracking Mock Server listening on port 8081!
============================================================

Endpoints disponibili:
- GET  /api/maersk/events?equipmentReference=MRSU8488665
- GET  /api/maersk/events?equipmentReference=257556522
- POST /api/maersk/oauth2/token
- GET  /api/config
- POST /api/config/update

Configurazione attuale:
{
  "MRSU8488665": {
    "baseDate": "2025-12-20T00:00:00.000Z",
    "etaAshdod": "2026-01-17T14:30:00.000Z",
    "currentPhase": 3
  },
  ...
}
============================================================
Equipment Reference richiesto: MRSU8488665
Ritornati 15 eventi per MRSU8488665 (fase: 3)
```

---

## 🎯 Use Cases

### Development
- Test tracking features without carrier API
- Simulate different shipping scenarios
- Test phase progression and updates

### Testing
- Integration tests with predictable data
- Test alert detection for delays/arrivals
- Test UI with various container states

### Demos
- Showcase tracking features to stakeholders
- Demonstrate phase progression
- Show alert notifications in action

---

## 📚 Additional Resources

- [Architecture Documentation](../docs/architecture.md)
- [Complete Setup Guide](../docs/setup.md)
- [Backend README](../sm-momsy-backend/README.md)
- [Frontend README](../sm-momsy-frontend/README.md)

---

## 🤝 Contributing

When adding new shipments:
1. Follow existing event structure
2. Use phase-based organization
3. Include complete journey (pickup to delivery)
4. Add documentation for new endpoints
5. Test with backend integration

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](../LICENSE) file for details.