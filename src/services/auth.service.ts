import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { JwtUtil } from '../utils/jwt';
import { ValidationError, UnauthorizedError } from '../utils/errors';

export class AuthService {
  async signup(email: string, password: string, name?: string) {
    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ValidationError('User already exists with this email');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
      },
    });

    // Generate token
    const token = JwtUtil.generateToken({
      userId: user.id,
      email: user.email,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isConnected: user.isConnected,
      },
      token,
    };
  }

  async login(email: string, password: string) {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Generate token
    const token = JwtUtil.generateToken({
      userId: user.id,
      email: user.email,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isConnected: user.isConnected,
      },
      token,
    };
  }

  async connectTodoist(userId: string, todoistToken: string) {
    // Here you would verify the token with Todoist API
    // For now, we'll just store it
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        todoistToken,
        isConnected: true,
      },
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isConnected: user.isConnected,
    };
  }

  async disconnectTodoist(userId: string) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        todoistToken: null,
        todoistUserId: null,
        isConnected: false,
      },
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isConnected: user.isConnected,
    };
  }

  async getConnectionStatus(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isConnected: true,
      },
    });

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    return user;
  }
}
