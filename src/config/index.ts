export interface Config {
  server: {
    port: number;
    host: string;
  };
  mongodb: {
    uri: string;
    database: string;
  };
  translation: {
    provider: 'google' | 'deepl' | 'mock';
    apiKey?: string;
    endpoint?: string;
  };
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
  };
}

export const config: Config = {
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || '0.0.0.0',
  },
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017',
    database: process.env.MONGODB_DATABASE || 'travel_memories',
  },
  translation: {
    provider: (process.env.TRANSLATION_PROVIDER as Config['translation']['provider']) || 'mock',
    apiKey: process.env.TRANSLATION_API_KEY,
    endpoint: process.env.TRANSLATION_ENDPOINT,
  },
  logging: {
    level: (process.env.LOG_LEVEL as Config['logging']['level']) || 'info',
  },
};

export default config;
