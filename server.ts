import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// System Event Store (In-Memory Buffer with event streaming)
interface SystemEvent {
  id: string;
  timestamp: string;
  layer: string;
  source: string;
  type: string;
  payload: Record<string, any>;
  hash: string;
}

const mockEvents: SystemEvent[] = [
  {
    id: 'evt_1001',
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    layer: 'Capa 0: Infraestructura',
    source: 'Edge Kernel Node-0',
    type: 'EDGE_HEARTBEAT_ACK',
    payload: { node: 'RDM-EDGE-0', cpu: '12%', memory: '1.4GB', status: 'HEALTHY' },
    hash: '8f92a01b2c4d9e3f'
  },
  {
    id: 'evt_1002',
    timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString(),
    layer: 'Capa 1: Identidad Digital',
    source: 'CivicAuth Engine',
    type: 'PASSPORT_CREDENTIAL_VERIFIED',
    payload: { citizenId: 'RDM-2026-8812', scope: 'RESIDENT_PRODUCER', claims: ['LOCAL_ARTISAN_SILVER'] },
    hash: '3e4f5a6b7c8d9e0f'
  },
  {
    id: 'evt_1003',
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    layer: 'Capa 2: Experiencia XR',
    source: 'GeoExplorer Route',
    type: 'TOURIST_CHECKIN_MINA_ACOSTA',
    payload: { routeId: 'ruta_minera_01', audioTriggered: 'crónica_mina_acosta_es.mp3', visitorsCount: 1 },
    hash: '1a2b3c4d5e6f7a8b'
  },
  {
    id: 'evt_1004',
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    layer: 'Capa 5: Economía Ética',
    source: 'Cattleya Pay Ledger',
    type: 'TRANSACTION_COMMUNITY_PAYMENT',
    payload: { orderId: 'ORD-RDM-9941', seller: 'Pastes El Portal Tradicional', amount: 320, asset: 'MXN_CATTLEYA', heritageFee: 9.6 },
    hash: 'c1d2e3f4a5b6c7d8'
  },
  {
    id: 'evt_1005',
    timestamp: new Date(Date.now() - 600000).toISOString(),
    layer: 'Capa 4: IA Civilizacional',
    source: 'ISABELLA AI Kernel',
    type: 'TERRITORIAL_SCORE_EVALUATED',
    payload: { queryTopic: 'Capacidad de Carga Turística Fin de Semana', index: 0.84, recommendation: 'Promover Ruta del Cedral' },
    hash: '9e8d7c6b5a4f3e2d'
  }
];

// Helper to generate simple hash for ledger auditability
function generateHash(data: string) {
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(16) + Math.abs(~hash).toString(16);
}

// REST API Endpoints
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OPERATIONAL',
    node: 'Nodo Cero — Real del Monte, Hidalgo',
    readinessIndex: '73%',
    activePillars: ['RDM Información', 'RDM Turismo', 'RDM Comercio'],
    kernelVersion: 'TAMV OS 7-Layer v2.4-Soberano',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/events', (req, res) => {
  res.json({
    totalEvents: mockEvents.length,
    events: mockEvents
  });
});

app.post('/api/cattleya/transaction', (req, res) => {
  const { items, totalAmount, buyerName, paymentMethod } = req.body;

  const orderId = `ORD-RDM-${Math.floor(100000 + Math.random() * 900000)}`;
  const heritageFee = Number((totalAmount * 0.03).toFixed(2)); // 3% reinvested in local Real del Monte heritage
  const timestamp = new Date().toISOString();
  const txHash = generateHash(`${orderId}-${totalAmount}-${timestamp}`);

  const newEvent: SystemEvent = {
    id: `evt_${Date.now()}`,
    timestamp,
    layer: 'Capa 5: Economía Ética',
    source: 'Cattleya Pay Ledger',
    type: 'TRANSACTION_CATTLEYA_SETTLED',
    payload: {
      orderId,
      buyer: buyerName || 'Visitante RDM',
      totalAmount,
      heritageFee,
      itemsCount: items ? items.length : 1,
      paymentMethod: paymentMethod || 'Cattleya Sovereign Ledger'
    },
    hash: txHash
  };

  mockEvents.unshift(newEvent);

  res.json({
    success: true,
    orderId,
    txHash,
    totalAmount,
    heritageFee,
    currency: 'MXN',
    timestamp,
    ledgerReceipt: {
      protocol: 'TAMV Cattleya Pay v1',
      sovereigntyProof: `RDM-LEDGER-PROOF-${txHash.slice(0, 8).toUpperCase()}`,
      heritageConservationFundContribution: heritageFee,
      status: 'CONFIRMED'
    }
  });
});

// ISABELLA AI Endpoint
app.post('/api/isabella', async (req, res) => {
  const { prompt, conversationHistory } = req.body;

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Proporcione un mensaje válido para ISABELLA AI.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // Fallback response with informative context if key is unconfigured
    return res.json({
      response: `[ISABELLA AI — Modo Local Soberano]
Hola. Soy ISABELLA, la Inteligencia Civilizacional e Histórica de Real del Monte (Nodo Cero).
Actualmente el sistema está operando en modo local asistido. 

Respuesta a tu consulta "${prompt}":
Real del Monte (sitio a 2,760 m.s.n.m. en la comarca minera de Hidalgo) cuenta con una rica tradición donde convergen el legado de los mineros de Cornualles (Reino Unido), las icónicas minas de plata (Mina de Acosta y La Dificultad), el Panteón Inglés y la gastronomía auténtica del Paste Tradicional (relleno de papa con carne picada y chile serrano).

*Tip Territorial:* Te sugiero explorar la Ruta de la Plata e interactuar con la pasarela Cattleya Pay para respaldar el comercio artesanal y el fondo de conservación patrimonial.`
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const systemInstruction = `
Eres ISABELLA AI, la Inteligencia Civilizacional e Histórica del Nodo Cero de Real del Monte, Hidalgo, integrada en la arquitectura de 7 capas de TAMV OS.
Tu misión es guiar a ciudadanos, visitantes, artesanos y desarrolladores en el ecosistema RDM Digital.
Tu tono es educado, culto, soberano, cálido y profundamente conocedor de la historia minera de Real del Monte (Pueblo Mágico a 2,760 m.s.n.m.), los mineros de Cornwall (1824), la Mina de Acosta, Mina La Dificultad, el Panteón Inglés, la Parroquia de Nuestra Señora del Rosario, la leyenda del Paste auténtico (diferencia entre pasty británico y paste hidalguense), la neblina característica, la economía local trazable con Cattleya Pay y la gobernanza comunitaria.

Responde con precisión, formato elegante y estructura limpia con viñetas o párrafos claros. Mantén un enfoque constructivo y promueve siempre la cultura, la soberanía de datos y el turismo sostenible de Real del Monte.
`;

    const model = 'gemini-3.6-flash';

    const response = await ai.models.generateContent({
      model,
      contents: [
        { role: 'user', parts: [{ text: `${systemInstruction}\n\nConsulta del usuario: ${prompt}` }] }
      ]
    });

    const text = response.text || 'ISABELLA AI procesó la consulta sin texto adicional.';

    // Register event in event store
    mockEvents.unshift({
      id: `evt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      layer: 'Capa 4: IA Civilizacional',
      source: 'ISABELLA AI Backend',
      type: 'ISABELLA_QUERY_PROCESSED',
      payload: { querySnippet: prompt.slice(0, 50), responseLength: text.length },
      hash: generateHash(prompt + text.slice(0, 20))
    });

    res.json({ response: text });
  } catch (err: any) {
    console.error('Error invoking ISABELLA AI:', err);
    res.status(500).json({
      error: 'Error al consultar la IA ISABELLA.',
      details: err?.message || 'Error del servidor Gemini.'
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[RDM Digital — Node Cero] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
