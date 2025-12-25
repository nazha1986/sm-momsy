var express = require("express"),
  cors = require("cors"),
  path = require("path"),
  https = require("https");

var app = express();

// Configurazione date base (modificabili)
const CONFIG = {
  // Per MRSU8488665 - Shipment semplice
  MRSU8488665: {
    baseDate: new Date("2025-12-20T00:00:00Z"),
    etaAshdod: new Date("2026-01-17T14:30:00Z"),
    currentPhase: 3, // 0=tutti, 1=pickup, 2=gdansk, 3=bremerhaven+cipro, 4=ashdod arrivo, 5=consegna
  },
  // Per 257556522 - Shipment complesso multi-container
  "257556522": {
    baseDate: new Date("2025-08-13T00:00:00Z"),
    etaJeddah: new Date("2025-09-23T16:00:00Z"),
    currentPhase: 5, // 0=tutti, 1=stuffing, 2=voyage1, 3=transhipment, 4=voyage2, 5=delivery
  },
};

// Agent HTTPS per ignorare errori certificato
const agent = new https.Agent({ rejectUnauthorized: false });

// Middleware CORS
app.use(function (req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept"
  );
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS, PUT, PATCH, DELETE"
  );
  next();
});

app.use(express.json());
app.use(cors());

app.get("/", function (req, res) {
  res.send("Hello World! - Maersk Tracking Mock Server");
});

// Oauth2 token endpoint
app.post("/api/maersk/oauth2/token", (req, res, next) => {
  console.log("Oauth maersk token ", JSON.stringify(req.body, undefined, 4));
  setTimeout(
    () =>
      res.status(201).send({
        access_token: "VALORE_TOKEN_DI_ACCESSO",
        token_type: "bearer",
        expires_in: 3600,
      }),
    500
  );
});

// Funzione helper per aggiungere giorni a una data
function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

// Funzione helper per aggiungere ore a una data
function addHours(date, hours) {
  const result = new Date(date);
  result.setHours(result.getHours() + hours);
  return result;
}

// Genera eventi per MRSU8488665
function generateMRSU8488665Events(config) {
  const { baseDate, etaAshdod, currentPhase } = config;
  const equipmentRef = "MRSU8488665";

  const allEvents = [
    // ETA 
    {
      phase: 0,
      eventType: "TRANSPORT",
      transportEventTypeCode: "ARRI",
      eventClassifierCode: "EST",
      eventDateTime: etaAshdod.toISOString(),
    },
    // FASE 1: Pickup a Lodz, Polonia
    {
      phase: 1,
      eventID: "13711150669",
      eventType: "EQUIPMENT",
      eventDateTime: baseDate.toISOString(),
      eventCreatedDateTime: addHours(baseDate, 0.1).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "GTOT",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "EMPTY",
      references: [],
      transportCall: {
        transportCallID: "tc-plofz04-001",
        modeOfTransport: "RAIL",
        location: {
          locationName: "SPEDCONT LODZ",
          UNLocationCode: "PLOFZ",
          facilityCode: "OFZ04",
          facilityCodeListProvider: "SMDG",
        },
      },
    },
    {
      phase: 1,
      eventID: "13713259628",
      eventType: "EQUIPMENT",
      eventDateTime: addHours(baseDate, 7.5).toISOString(),
      eventCreatedDateTime: addHours(baseDate, 7.6).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "GTIN",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-plofz04-002",
        modeOfTransport: "TRUCK",
        location: {
          locationName: "SPEDCONT LODZ",
          UNLocationCode: "PLOFZ",
          facilityCode: "OFZ04",
          facilityCodeListProvider: "SMDG",
        },
      },
    },
    {
      phase: 1,
      eventID: "13714837109",
      eventType: "EQUIPMENT",
      eventDateTime: addHours(baseDate, 16).toISOString(),
      eventCreatedDateTime: addHours(baseDate, 16.1).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "GTOT",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-plofz04-003",
        modeOfTransport: "RAIL",
        location: {
          locationName: "SPEDCONT LODZ",
          UNLocationCode: "PLOFZ",
          facilityCode: "OFZ04",
          facilityCodeListProvider: "SMDG",
        },
      },
    },

    // FASE 2: Arrivo a Gdansk
    {
      phase: 2,
      eventID: "13718793205",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 1.5).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 1.51).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "GTIN",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-plgdndct-001",
        modeOfTransport: "RAIL",
        location: {
          locationName: "GDANSK BALTIC HUB TERMINAL",
          UNLocationCode: "PLGDN",
          facilityCode: "DCT",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
      },
    },
    {
      phase: 2,
      eventID: "13744724787",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 7.5).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 7.51).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "LOAD",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-plgdndct-002",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "540S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "GDANSK BALTIC HUB TERMINAL",
          UNLocationCode: "PLGDN",
          facilityCode: "DCT",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9321483,
          vesselName: "MAERSK GIRONDE",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 2,
      eventID: "4346d438-3bd7-36fb-bf64-0d2fe7371cf5",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 8).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 8.01).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "DEPA",
      references: [],
      transportCall: {
        transportCallID: "tc-plgdndct-003",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "540S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "GDANSK BALTIC HUB TERMINAL",
          UNLocationCode: "PLGDN",
          facilityCode: "DCT",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9321483,
          vesselName: "MAERSK GIRONDE",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 3: Transito Bremerhaven + Cipro
    {
      phase: 3,
      eventID: "f2ae6aa3-02db-382f-8320-59a6e88e3655",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 14).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 14.01).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "ARRI",
      references: [],
      transportCall: {
        transportCallID: "tc-debrv04-001",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "540S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EUROGATE CONTAINER TERMINAL BREMERH",
          UNLocationCode: "DEBRV",
          facilityCode: "BRV04",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9321483,
          vesselName: "MAERSK GIRONDE",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 3,
      eventID: "13774953581",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 14.4).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 14.41).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "DISC",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-debrv04-002",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "540S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EUROGATE CONTAINER TERMINAL BREMERH",
          UNLocationCode: "DEBRV",
          facilityCode: "BRV04",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9321483,
          vesselName: "MAERSK GIRONDE",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 3,
      eventID: "13777508271",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 14.85).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 14.86).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "LOAD",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-debrv04-003",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EUROGATE CONTAINER TERMINAL BREMERH",
          UNLocationCode: "DEBRV",
          facilityCode: "BRV04",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 3,
      eventID: "8d355164-38cd-3a68-a3c0-64b8b7e7ae79",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 15.3).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 15.31).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "DEPA",
      references: [],
      transportCall: {
        transportCallID: "tc-debrv04-004",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EUROGATE CONTAINER TERMINAL BREMERH",
          UNLocationCode: "DEBRV",
          facilityCode: "BRV04",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // NUOVO: FASE 3.5 - Transito a Cipro (Limassol)
    {
      phase: 3,
      eventID: "cy1234-arri-limassol",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 22).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 22.01).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "ARRI",
      references: [],
      transportCall: {
        transportCallID: "tc-cylms01-001",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "Limassol Terminal",
          UNLocationCode: "CYLMS",
          facilityCode: "LMS01",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 3,
      eventID: "cy1234-disc-limassol",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 22.3).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 22.31).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "DISC",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-cylms01-002",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "Limassol Terminal",
          UNLocationCode: "CYLMS",
          facilityCode: "LMS01",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 3,
      eventID: "cy1234-load-limassol",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 23.5).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 23.51).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "LOAD",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-cylms01-003",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "Limassol Terminal",
          UNLocationCode: "CYLMS",
          facilityCode: "LMS01",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 3,
      eventID: "cy1234-depa-limassol",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 24).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 24.01).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "DEPA",
      references: [],
      transportCall: {
        transportCallID: "tc-cylms01-004",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "Limassol Terminal",
          UNLocationCode: "CYLMS",
          facilityCode: "LMS01",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 4: Arrivo ad Ashdod
    {
      phase: 4,
      eventID: "4cc59ea0-b8ba-3561-b366-f419673e4cc7",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 35.3).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 35.31).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "ARRI",
      references: [],
      transportCall: {
        transportCallID: "tc-ilasdpt-001",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "ASHDOD TERMINAL",
          UNLocationCode: "ILASD",
          facilityCode: "ASDPT",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },
    {
      phase: 4,
      eventID: "13875736878",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 35.65).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 35.66).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "DISC",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-ilasdpt-002",
        carrierServiceCode: "FE1",
        exportVoyageNumber: "541S",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "ASHDOD TERMINAL",
          UNLocationCode: "ILASD",
          facilityCode: "ASDPT",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
        vessel: {
          vesselIMONumber: 9876543,
          vesselName: "MAERSK IZMIR",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 5: Gate out / Consegna
    {
      phase: 5,
      eventID: "13912086294",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 43.5).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 43.51).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "GTOT",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      transportCall: {
        transportCallID: "tc-ilasdpt-003",
        modeOfTransport: "TRUCK",
        location: {
          locationName: "ASHDOD TERMINAL",
          UNLocationCode: "ILASD",
          facilityCode: "ASDPT",
          facilityCodeListProvider: "SMDG",
          facilityTypeCode: "POTE",
        },
      },
    },

    
  ];

  // Filtra eventi in base alla fase corrente
  return allEvents.filter((evt) => !evt.phase || evt.phase <= currentPhase);
}

// Genera eventi per 257556522 (multi-container complesso)
function generate257556522Events(config) {
  const { baseDate, etaJeddah, currentPhase } = config;
  const equipmentRef = "AXIU1638491"; // Primo container del booking

  const allEvents = [
    // ETA finale
    {
      phase: 0,
      eventType: "TRANSPORT",
      transportEventTypeCode: "ARRI",
      eventClassifierCode: "EST",
      eventDateTime: etaJeddah.toISOString(),
      eventCreatedDateTime: addDays(baseDate, -14).toISOString(),
      eventID: "EST-257556522",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-sajed32p-final",
        importVoyageNumber: "535E",
        carrierServiceCode: "E2F",
        UNLocationCode: "SAJED",
        facilityCode: "32P",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "DPA TERMINAL",
          UNLocationCode: "SAJED",
          facilityCode: "32P",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9445678,
          vesselName: "GSL TRIPOLI",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 1: Stuffing a DP WORLD TERMINAL - YARIMCA
    {
      phase: 1,
      eventID: "13522967228",
      eventType: "EQUIPMENT",
      eventDateTime: baseDate.toISOString(),
      eventCreatedDateTime: addHours(baseDate, 0.1).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "STUF",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [{ referenceType: "EQ", referenceValue: equipmentRef }],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-trkordp-001",
        UNLocationCode: "TRKOR",
        facilityCode: "DP",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "TRUCK",
        location: {
          locationName: "DP WORLD TERMINAL - YARIMCA",
          UNLocationCode: "TRKOR",
          facilityCode: "DP",
          facilityCodeListProvider: "SMDG",
        },
      },
      eventLocation: {
        locationName: "DP WORLD TERMINAL - YARIMCA",
        UNLocationCode: "TRKOR",
      },
    },

    // FASE 1: Load su nave a Yarimca
    {
      phase: 1,
      eventID: "13564707165",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 10.77).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 10.78).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "LOAD",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-trkordp-002",
        exportVoyageNumber: "534E",
        carrierServiceCode: "IE1",
        UNLocationCode: "TRKOR",
        facilityCode: "DP",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "DP WORLD TERMINAL - YARIMCA",
          UNLocationCode: "TRKOR",
          facilityCode: "DP",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9321567,
          vesselName: "UNAYZAH EXPRESS",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
      eventLocation: {
        locationName: "DP WORLD TERMINAL - YARIMCA",
        UNLocationCode: "TRKOR",
      },
    },

    // FASE 1: Departure da Yarimca (TRANSPORT EVENT)
    {
      phase: 1,
      eventID: "13566734047-DEPA",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 11.98).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 11.99).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "DEPA",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-trkordp-003",
        exportVoyageNumber: "534E",
        carrierServiceCode: "IE1",
        UNLocationCode: "TRKOR",
        facilityCode: "DP",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "DP WORLD TERMINAL - YARIMCA",
          UNLocationCode: "TRKOR",
          facilityCode: "DP",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9321567,
          vesselName: "UNAYZAH EXPRESS",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 2: Arrival a EAST PORT SAID TERMINAL (TRANSPORT EVENT)
    {
      phase: 2,
      eventID: "13607215754-ARRI",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 20.72).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 20.73).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "ARRI",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-egpsdtm-001",
        importVoyageNumber: "534E",
        carrierServiceCode: "IE1",
        UNLocationCode: "EGPSD",
        facilityCode: "TM",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EAST PORT SAID TERMINAL",
          UNLocationCode: "EGPSD",
          facilityCode: "TM",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9321567,
          vesselName: "UNAYZAH EXPRESS",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 2: Discharge a Port Said
    {
      phase: 2,
      eventID: "13609618815",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 21.23).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 21.24).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "DISC",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-egpsdtm-002",
        importVoyageNumber: "534E",
        carrierServiceCode: "IE1",
        UNLocationCode: "EGPSD",
        facilityCode: "TM",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EAST PORT SAID TERMINAL",
          UNLocationCode: "EGPSD",
          facilityCode: "TM",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9321567,
          vesselName: "UNAYZAH EXPRESS",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
      eventLocation: {
        locationName: "EAST PORT SAID TERMINAL",
        UNLocationCode: "EGPSD",
        facilityCode: "TM",
        facilityCodeListProvider: "SMDG",
      },
    },

    // FASE 3: Load su nuova nave a Port Said (transhipment)
    {
      phase: 3,
      eventID: "13619489235",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 22.81).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 22.82).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "LOAD",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-egpsdtm-003",
        exportVoyageNumber: "535E",
        carrierServiceCode: "E2F",
        UNLocationCode: "EGPSD",
        facilityCode: "TM",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EAST PORT SAID TERMINAL",
          UNLocationCode: "EGPSD",
          facilityCode: "TM",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9445678,
          vesselName: "GSL TRIPOLI",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
      eventLocation: {
        locationName: "EAST PORT SAID TERMINAL",
        UNLocationCode: "EGPSD",
        facilityCode: "TM",
        facilityCodeListProvider: "SMDG",
      },
    },

    // FASE 3: Departure da Port Said (TRANSPORT EVENT)
    {
      phase: 3,
      eventID: "13620548268-DEPA",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 22.97).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 22.98).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "DEPA",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-egpsdtm-004",
        exportVoyageNumber: "535E",
        carrierServiceCode: "E2F",
        UNLocationCode: "EGPSD",
        facilityCode: "TM",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "EAST PORT SAID TERMINAL",
          UNLocationCode: "EGPSD",
          facilityCode: "TM",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9445678,
          vesselName: "GSL TRIPOLI",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 4: Arrival a Jeddah (TRANSPORT EVENT)
    {
      phase: 4,
      eventID: "13629077774-ARRI",
      eventType: "TRANSPORT",
      eventDateTime: addDays(baseDate, 25.97).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 25.98).toISOString(),
      eventClassifierCode: "ACT",
      transportEventTypeCode: "ARRI",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-sajed32p-001",
        importVoyageNumber: "535E",
        carrierServiceCode: "E2F",
        UNLocationCode: "SAJED",
        facilityCode: "32P",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "DPA TERMINAL",
          UNLocationCode: "SAJED",
          facilityCode: "32P",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9445678,
          vesselName: "GSL TRIPOLI",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
    },

    // FASE 4: Discharge a Jeddah
    {
      phase: 4,
      eventID: "13629123445",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 25.94).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 25.95).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "DISC",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-sajed32p-002",
        importVoyageNumber: "535E",
        carrierServiceCode: "E2F",
        UNLocationCode: "SAJED",
        facilityCode: "32P",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "VESSEL",
        location: {
          locationName: "DPA TERMINAL",
          UNLocationCode: "SAJED",
          facilityCode: "32P",
          facilityCodeListProvider: "SMDG",
        },
        vessel: {
          vesselIMONumber: 9445678,
          vesselName: "GSL TRIPOLI",
          vesselOperatorCarrierCode: "MAEU",
          vesselOperatorCarrierCodeListProvider: "NMFTA",
        },
      },
      eventLocation: {
        locationName: "DPA TERMINAL",
        latitude: "21.5433",
        longitude: "39.1728",
        UNLocationCode: "SAJED",
        facilityCode: "32P",
        facilityCodeListProvider: "SMDG",
      },
    },

    // FASE 5: Gate-Out da Jeddah
    {
      phase: 5,
      eventID: "13655568169",
      eventType: "EQUIPMENT",
      eventDateTime: addDays(baseDate, 30.86).toISOString(),
      eventCreatedDateTime: addDays(baseDate, 30.87).toISOString(),
      eventClassifierCode: "ACT",
      equipmentEventTypeCode: "GTOT",
      equipmentReference: equipmentRef,
      ISOEquipmentCode: "45G1",
      emptyIndicatorCode: "LADEN",
      references: [],
      documentReferences: [
        {
          documentReferenceType: "BKG",
          documentReferenceValue: "257556522",
        },
      ],
      transportCall: {
        transportCallID: "tc-sajed32p-003",
        UNLocationCode: "SAJED",
        facilityCode: "32P",
        facilityCodeListProvider: "SMDG",
        facilityTypeCode: "POTE",
        modeOfTransport: "TRUCK",
        location: {
          locationName: "DPA TERMINAL",
          UNLocationCode: "SAJED",
          facilityCode: "32P",
          facilityCodeListProvider: "SMDG",
        },
      },
      eventLocation: {
        locationName: "DPA TERMINAL",
        UNLocationCode: "SAJED",
      },
    },
  ];

  // Filtra eventi in base alla fase corrente
  return allEvents.filter((evt) => !evt.phase || evt.phase <= currentPhase);
}
// Endpoint principale per eventi
app.get("/api/maersk/events", function (req, res) {
  const equipmentRef = req.query.equipmentReference || req.query.carrierBookingReference || req.query.transportDocumentReference;

  console.log("Equipment Reference richiesto:", equipmentRef);

  if (!equipmentRef) {
    return res.status(400).send({
      error: "equipmentReference parameter is required",
    });
  }

  let events = [];

  if (equipmentRef === "MRSU8488665") {
    events = generateMRSU8488665Events(CONFIG.MRSU8488665);
  } else if (equipmentRef === "257556522") {
    events = generate257556522Events(CONFIG["257556522"]);
  } else {
    return res.status(404).send({
      error: "Equipment reference not found",
      equipmentReference: equipmentRef,
    });
  }

  const response = { events };

  console.log(
    `Ritornati ${events.length} eventi per ${equipmentRef} (fase: ${
      CONFIG[equipmentRef]?.currentPhase || "N/A"
    })`
  );
  res.send(response);
});

// Endpoint per aggiornare la configurazione (opzionale, per testing)
app.post("/api/config/update", function (req, res) {
  const { equipmentRef, currentPhase, baseDate, eta } = req.body;

  if (CONFIG[equipmentRef]) {
    if (currentPhase !== undefined) CONFIG[equipmentRef].currentPhase = currentPhase;
    if (baseDate) CONFIG[equipmentRef].baseDate = new Date(baseDate);
    if (eta) {
      if (equipmentRef === "MRSU8488665") {
        CONFIG[equipmentRef].etaAshdod = new Date(eta);
      } else {
        CONFIG[equipmentRef].etaJeddah = new Date(eta);
      }
    }

    return res.send({
      success: true,
      message: "Configuration updated",
      config: CONFIG[equipmentRef],
    });
  }

  res.status(404).send({ error: "Equipment reference not found" });
});

// Endpoint per ottenere la configurazione corrente
app.get("/api/config", function (req, res) {
  res.send(CONFIG);
});

app.listen(8081, "127.0.0.1", function () {
  console.log("=".repeat(60));
  console.log("Maersk Tracking Mock Server listening on port 8081!");
  console.log("=".repeat(60));
  console.log("\nEndpoints disponibili:");
  console.log("- GET  /api/maersk/events?equipmentReference=MRSU8488665");
  console.log("- GET  /api/maersk/events?equipmentReference=257556522");
  console.log("- POST /api/maersk/oauth2/token");
  console.log("- GET  /api/config");
  console.log("- POST /api/config/update");
  console.log("\nConfigurazione attuale:");
  console.log(JSON.stringify(CONFIG, null, 2));
  console.log("=".repeat(60));
});