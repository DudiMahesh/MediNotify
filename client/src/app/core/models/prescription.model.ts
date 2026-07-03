/** A stored prescription scan + optional metadata. */
export interface Prescription {
  id: string;
  title: string | null;
  notes: string | null;
  imageUrl: string;
  /** How many medicines are linked to this prescription. */
  medicineCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Metadata sent alongside the image when creating/updating. */
export interface PrescriptionMeta {
  title?: string;
  notes?: string;
}
