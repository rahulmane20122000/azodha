import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import { config } from '../config';
import { AuthPayload } from '../types';

export class JwtUtil {
  static generateToken(payload: AuthPayload): string {
    const options: SignOptions = {
      expiresIn: config.jwt.expiresIn as SignOptions['expiresIn'],
    };

    return jwt.sign(payload, config.jwt.secret as Secret, options);
  }

  static verifyToken(token: string): AuthPayload {
    return jwt.verify(token, config.jwt.secret as Secret) as AuthPayload;
  }
}
