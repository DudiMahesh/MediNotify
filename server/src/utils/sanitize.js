/**
 * Map a Prisma User (with its `role` relation) to a client-safe shape.
 * Strips secrets (passwordHash, reset token) and flattens the role to its name.
 * Every endpoint that returns a user MUST pass it through here.
 */
export const toPublicUser = (user) => {
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role?.name ?? null,
    status: user.status,
    profileImageUrl: user.profileImageUrl ?? null,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
  };
};

/** Map a MedicineCategory to a client-safe shape. */
export const toPublicCategory = (category) => {
  if (!category) return null;
  return {
    id: category.id,
    name: category.name,
    description: category.description ?? null,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
};

/**
 * Map a Prisma Medicine (with its `category` relation) to a client-safe shape.
 * Flattens the category to a lightweight `{ id, name }` for convenient display.
 */
export const toPublicMedicine = (medicine) => {
  if (!medicine) return null;
  return {
    id: medicine.id,
    name: medicine.name,
    dosage: medicine.dosage,
    quantity: medicine.quantity ?? null,
    frequency: medicine.frequency,
    foodTiming: medicine.foodTiming,
    startDate: medicine.startDate,
    endDate: medicine.endDate ?? null,
    notes: medicine.notes ?? null,
    categoryId: medicine.categoryId ?? null,
    category: medicine.category
      ? { id: medicine.category.id, name: medicine.category.name }
      : null,
    createdAt: medicine.createdAt,
    updatedAt: medicine.updatedAt,
  };
};

/** Lightweight medicine reference embedded in reminder/dose payloads. */
const medicineRef = (medicine) =>
  medicine ? { id: medicine.id, name: medicine.name, dosage: medicine.dosage } : null;

/** Map a Prisma Reminder (with optional `medicine` relation) to a client-safe shape. */
export const toPublicReminder = (reminder) => {
  if (!reminder) return null;
  return {
    id: reminder.id,
    medicineId: reminder.medicineId,
    medicine: medicineRef(reminder.medicine),
    timeOfDay: reminder.timeOfDay,
    frequency: reminder.frequency,
    daysOfWeek: reminder.daysOfWeek ?? [],
    dayOfMonth: reminder.dayOfMonth ?? null,
    isActive: reminder.isActive,
    nextRunAt: reminder.nextRunAt ?? null,
    lastRunAt: reminder.lastRunAt ?? null,
    createdAt: reminder.createdAt,
    updatedAt: reminder.updatedAt,
  };
};

/**
 * Map a Prescription to a client-safe shape. Includes a lightweight count of
 * linked medicines when the relation was loaded.
 */
export const toPublicPrescription = (p) => {
  if (!p) return null;
  return {
    id: p.id,
    title: p.title ?? null,
    notes: p.notes ?? null,
    imageUrl: p.imageUrl,
    medicineCount: p._count?.medicines ?? (p.medicines?.length ?? 0),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
};

/** Map a Notification row to a client-safe shape. */
export const toPublicNotification = (n) => {
  if (!n) return null;
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    status: n.status,
    reminderHistoryId: n.reminderHistoryId ?? null,
    isRead: n.readAt != null,
    sentAt: n.sentAt ?? null,
    readAt: n.readAt ?? null,
    createdAt: n.createdAt,
  };
};

/** Map a ReminderHistory row ("dose") to a client-safe shape. */
export const toPublicDose = (dose) => {
  if (!dose) return null;
  return {
    id: dose.id,
    reminderId: dose.reminderId,
    medicineId: dose.medicineId,
    medicine: medicineRef(dose.medicine),
    scheduledFor: dose.scheduledFor,
    status: dose.status,
    respondedAt: dose.respondedAt ?? null,
    snoozeUntil: dose.snoozeUntil ?? null,
    createdAt: dose.createdAt,
  };
};
