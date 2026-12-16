const redis = require('redis');
const logger = require('./logger');

let client = createMockClient();
let useMock = true;

async function testRedisConnection() {
  try {
    const testClient = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379
      },
      password: process.env.REDIS_PASSWORD
    });
    
    await testClient.connect();
    await testClient.ping();
    await testClient.quit();
    return true;
  } catch (err) {
    logger.error('Redis连接测试失败，将使用模拟缓存:', err.message);
    return false;
  }
}

function createMockClient() {
  logger.info('使用模拟Redis客户端（无缓存功能）');
  return {
    get: async () => null,
    set: async () => null,
    del: async () => null,
    expire: async () => null,
    disconnect: async () => {},
    quit: async () => {},
    ping: async () => 'PONG'
  };
}

async function initRedis() {
  const isAvailable = await testRedisConnection();
  
  if (isAvailable) {
    const realClient = redis.createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379
      },
      password: process.env.REDIS_PASSWORD
    });

    realClient.on('error', (err) => {
      logger.error('Redis连接错误:', err);
    });

    realClient.on('connect', () => {
      logger.info('Redis连接成功');
    });

    try {
      await realClient.connect();
      client = realClient;
      useMock = false;
    } catch (err) {
      logger.error('Redis连接失败，切换到模拟模式:', err.message);
    }
  }
}

initRedis();

module.exports = client;
