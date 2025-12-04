import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import { DatabaseConfig } from './config/database';
import { SecurityConfig } from './config/security';
import { router } from './routes';

// Carregar variáveis de ambiente
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configurar proxy trust (importante para produção com load balancers)
app.set('trust proxy', SecurityConfig.getTrustedProxies());

// Configuração de segurança com Helmet
app.use(helmet(SecurityConfig.getHelmetOptions()));

// Configuração de CORS
app.use(cors(SecurityConfig.getCorsOptions()));

// Middleware de debugging avançado para rastrear problemas
app.use((req, res, next) => {
  console.log('\n🔍 === DEBUG REQUEST ===');
  console.log(`Method: ${req.method}`);
  console.log(`URL: ${req.url}`);
  console.log(`Original URL: ${req.originalUrl}`);
  console.log(`Protocol: ${req.protocol}`);
  console.log(`Host: ${req.get('host')}`);
  console.log(`User-Agent: ${req.get('user-agent')}`);
  console.log(`IP: ${req.ip}`);
  console.log(`IPs: ${req.ips}`);
  console.log(
    'Headers:',
    Object.keys(req.headers).reduce((acc, key) => {
      if (!key.toLowerCase().includes('authorization')) {
        acc[key] = req.headers[key];
      }
      return acc;
    }, {} as any)
  );
  console.log('🔍 ========================\n');

  // Interceptar a resposta para logs
  const originalSend = res.send;
  res.send = function (data) {
    console.log(`📤 Response Status: ${res.statusCode}`);
    if (res.statusCode >= 400) {
      console.log(`📤 Response Body: ${data}`);
    }
    return originalSend.call(this, data);
  };

  next();
});

// Middleware para parsing JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware para logs das requisições e segurança
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const origin = req.get('Origin') || req.get('Referer') || 'sem-origin';
  const userAgent = req.get('User-Agent') || 'sem-user-agent';

  console.log(`${timestamp} - ${req.method} ${req.path} - Origin: ${origin}`);

  // Log adicional para requisições suspeitas
  if (req.path.includes('..') || req.path.includes('<script>')) {
    console.warn(
      `🚨 Requisição suspeita detectada: ${req.method} ${req.path} - IP: ${req.ip} - UA: ${userAgent}`
    );
  }

  next();
});

// Rotas da API
app.use('/api', router);

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'WA Havan API está funcionando!',
    version: '1.0.0',
  });
});

// Middleware para rotas não encontradas
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Rota não encontrada',
  });
});

// Middleware para tratamento de erros global
app.use((err: any, req: any, res: any, next: any) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({
    success: false,
    message: 'Erro interno do servidor',
  });
});

// Função para iniciar o servidor
async function startServer() {
  try {
    // Conectar ao MongoDB
    const database = DatabaseConfig.getInstance();
    await database.connect();

    // Iniciar o servidor
    const server = app.listen(PORT, () => {
      console.log(`
🚀 Servidor WA Havan iniciado com sucesso!
📍 URL: http://localhost:${PORT}
🌍 Ambiente: ${process.env.NODE_ENV || 'development'}
💾 MongoDB: ${!!process.env.MONGODB_URI}
📁 Collection: ${process.env.COLLECTION_NAME}
🔗 GTM Server: URL dinâmica (ConfigDebugModel: gtm_server_url)
🛡️  Segurança: Helmet + CORS configurados
🔒 CORS Origins: ${
        process.env.NODE_ENV === 'development'
          ? 'Localhost permitido'
          : 'Apenas origins configuradas'
      }
      `);
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n⏹️  Recebido sinal ${signal} - Desligando servidor...`);
      server.close(async () => {
        await database.disconnect();
        console.log('👋 Servidor finalizado com sucesso');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  } catch (error) {
    console.error('❌ Erro ao iniciar o servidor:', error);
    process.exit(1);
  }
}

// Iniciar o servidor
startServer();
