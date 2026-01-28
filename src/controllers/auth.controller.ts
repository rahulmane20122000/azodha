import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';
import { ValidationError } from '../utils/errors';
import { AuthRequest } from '../middleware/auth';

export class AuthController {
  private authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  signup = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, name } = req.body;

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const result = await this.authService.signup(email, password, name);

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: result,
    });
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const result = await this.authService.login(email, password);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  });

  connectTodoist = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { todoistToken } = req.body;
    const userId = req.user!.userId;

    if (!todoistToken) {
      throw new ValidationError('Todoist token is required');
    }

    const result = await this.authService.connectTodoist(userId, todoistToken);

    res.status(200).json({
      success: true,
      message: 'Todoist connected successfully',
      data: result,
    });
  });

  disconnectTodoist = asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.userId;

    const result = await this.authService.disconnectTodoist(userId);

    res.status(200).json({
      success: true,
      message: 'Todoist disconnected successfully',
      data: result,
    });
  });

  getConnectionStatus = asyncHandler(
    async (req: AuthRequest, res: Response) => {
      const userId = req.user!.userId;

      const result = await this.authService.getConnectionStatus(userId);

      res.status(200).json({
        success: true,
        data: result,
      });
    }
  );
}
