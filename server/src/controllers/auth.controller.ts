import { Response } from "express";
import { AuthRequest } from "../middleware/auth.js";
import * as authService from "../services/auth.service.js";

export async function register(req: AuthRequest, res: Response) {
  try {
    const { name, email, password } = req.body;
    const result = await authService.registerUser(name, email, password);
    res.status(201).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Registration failed";
    res.status(400).json({ error: message });
  }
}

export async function login(req: AuthRequest, res: Response) {
  try {
    const { email, password } = req.body;
    const result = await authService.loginUser(email, password);
    res.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login failed";
    res.status(401).json({ error: message });
  }
}

export async function logout(req: AuthRequest, res: Response) {
  try {
    if (req.user) {
      await authService.logoutUser(req.user.userId);
    }
    res.json({ message: "Logged out successfully" });
  } catch (error) {
    res.status(500).json({ error: "Logout failed" });
  }
}

export async function refresh(req: AuthRequest, res: Response) {
  try {
    const { refreshToken } = req.body;
    const result = await authService.refreshAccessToken(refreshToken);
    res.json(result);
  } catch (error) {
    res.status(401).json({ error: "Invalid refresh token" });
  }
}

export async function getProfile(req: AuthRequest, res: Response) {
  try {
    const user = await authService.getUserProfile(req.user!.userId);
    res.json(user);
  } catch (error) {
    res.status(404).json({ error: "User not found" });
  }
}

export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const { name } = req.body;
    const user = await authService.updateUserProfile(req.user!.userId, name);
    res.json(user);
  } catch (error) {
    res.status(400).json({ error: "Profile update failed" });
  }
}
