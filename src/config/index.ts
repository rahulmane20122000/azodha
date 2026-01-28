import dotenv from 'dotenv';

dotenv.config();

interface Config {
  port: string | number;
  nodeEnv: string;
  databaseUrl: string;
  jwt: {
    secret: string;
    expiresIn: string;
  };
  todoist: {
    apiUrl: string;
  };
  cors: {
    origin: string;
  };
}

export const config: Config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || '',
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  todoist: {
    apiUrl: process.env.TODOIST_API_URL || 'https://api.todoist.com/rest/v2',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
};
