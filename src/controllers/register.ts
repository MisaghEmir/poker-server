import { Request, Response } from "express";
import User from "../models/User";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// =====================================================
// EMAIL VALIDATION
// =====================================================

const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(email);
};

// =====================================================
// REGISTER
// =====================================================

export const register = async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;

    // =====================================================
    // REQUIRED FIELDS
    // =====================================================

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Username, email and password are required",
      });
    }

    // =====================================================
    // TYPE VALIDATION
    // =====================================================

    if (
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "Invalid input format",
      });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    // =====================================================
    // USERNAME VALIDATION
    // =====================================================

    if (cleanUsername.length < 3) {
      return res.status(400).json({
        message: "Username must be at least 3 characters",
      });
    }

    if (cleanUsername.length > 30) {
      return res.status(400).json({
        message: "Username cannot exceed 30 characters",
      });
    }

    // =====================================================
    // EMAIL VALIDATION
    // =====================================================

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    // =====================================================
    // PASSWORD VALIDATION
    // =====================================================

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    // =====================================================
    // CHECK USERNAME
    // =====================================================

    const existingUsername = await User.findOne({
      username: cleanUsername,
    });

    if (existingUsername) {
      return res.status(409).json({
        message: "Username already exists",
      });
    }

    // =====================================================
    // CHECK EMAIL
    // =====================================================

    const existingEmail = await User.findOne({
      email: cleanEmail,
    });

    if (existingEmail) {
      return res.status(409).json({
        message: "Email already exists",
      });
    }

    // =====================================================
    // HASH PASSWORD
    // =====================================================

    const hashedPassword = await bcrypt.hash(password, 10);

    // =====================================================
    // STARTER PACK
    // =====================================================

    const starterAvatars = ["bot1", "bot2", "user"];

    const starterCardDesigns = ["AD", "AH", "AS"];

    const starterTableBackgrounds = ["default", "green"];

    // =====================================================
    // CREATE USER
    // =====================================================

    const user = await User.create({
      username: cleanUsername,

      email: cleanEmail,

      password: hashedPassword,

      authProvider: "local",

      // AVATAR
      avatar: "user",
      ownedAvatars: starterAvatars,

      // CARD DESIGNS
      ownedCardDesigns: starterCardDesigns,
      activeCardDesign: "default",

      // TABLE BACKGROUNDS
      ownedTableBackgrounds: starterTableBackgrounds,
      activeTableBackground: "default",

      // CHIPS
      chips: 300,
      chipsD: 0,

      // STATS
      wins: 0,
      losses: 0,
      gamesPlayed: 0,

      // BUY / SELL
      buysell: false,
    });

    // =====================================================
    // CREATE JWT
    // =====================================================

    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured");
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
      },
      jwtSecret,
      {
        expiresIn: "7d",
      },
    );

    // =====================================================
    // USER RESPONSE
    // =====================================================

    const userResponse = {
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,

      ownedAvatars: user.ownedAvatars,

      ownedCardDesigns: user.ownedCardDesigns,
      ownedTableBackgrounds: user.ownedTableBackgrounds,

      activeCardDesign: user.activeCardDesign,
      activeTableBackground: user.activeTableBackground,

      chips: user.chips,
      chipsD: user.chipsD,

      wins: user.wins,
      losses: user.losses,
      gamesPlayed: user.gamesPlayed,

      buysell: user.buysell,

      authProvider: user.authProvider,
    };

    // =====================================================
    // SUCCESS RESPONSE
    // =====================================================

    return res.status(201).json({
      message: "Account created successfully",
      token,
      user: userResponse,
    });

  } catch (error: any) {
    console.error("REGISTER ERROR:", error);

    // =====================================================
    // DUPLICATE KEY
    // =====================================================

    if (error?.code === 11000) {
      const duplicateField = error?.keyPattern?.email
        ? "Email"
        : error?.keyPattern?.username
          ? "Username"
          : "Username or email";

      return res.status(409).json({
        message: `${duplicateField} already exists`,
      });
    }

    return res.status(500).json({
      message: "Server error",
    });
  }
};