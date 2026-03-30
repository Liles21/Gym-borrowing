import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.email("Valid email is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["ADMIN", "BORROWER"]).default("BORROWER"),
});

export const loginSchema = z.object({
  email: z.email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const equipmentSchema = z.object({
  name: z.string().min(2),
  category: z.string().min(2),
  description: z.string().optional(),
  imageUrl: z.url().optional().or(z.literal("")),
  quantity: z.coerce.number().int().min(0),
  availableQuantity: z.coerce.number().int().min(0),
  status: z.enum(["AVAILABLE", "OUT_OF_STOCK", "MAINTENANCE"]),
});

export const borrowSchema = z
  .object({
    equipmentId: z.string().min(1),
    quantity: z.coerce.number().int().min(1),
    borrowDate: z.iso.datetime(),
    returnDate: z.iso.datetime(),
  })
  .refine((data) => new Date(data.returnDate) > new Date(data.borrowDate), {
    path: ["returnDate"],
    message: "Return date must be after borrow date",
  });

export const requestDecisionSchema = z.object({
  requestId: z.string().min(1),
  rejectionReason: z.string().optional(),
});
