import { z } from 'zod';
import { ROLES } from '../constants/roles.js';

/**
 * Zod schemas for the auth endpoints. These are the single source of truth
 * for both runtime validation and (via inference) the expected shapes.
 */

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters') // bcrypt's effective limit
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

const emailSchema = z.string().trim().toLowerCase().email('Invalid email address');

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is too short').max(100),
    email: emailSchema,
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s()]{7,20}$/, 'Invalid phone number')
      .optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
    role: z.enum([ROLES.USER, ROLES.ADMIN]).default(ROLES.USER),
    // Required only when role === ADMIN (checked in superRefine).
    adminSecretKey: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
    if (data.role === ROLES.ADMIN && !data.adminSecretKey) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['adminSecretKey'],
        message: 'Admin secret key is required to register as an admin',
      });
    }
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, 'Reset token is required'),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['confirmPassword'],
        message: 'Passwords do not match',
      });
    }
  });
