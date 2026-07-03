import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Cross-field validator: ensures two controls have the same value.
 * Applied at the form-group level; flags the second control with `mismatch`.
 *
 * Usage: new FormGroup({...}, { validators: matchValidator('password', 'confirmPassword') })
 */
export function matchValidator(controlName: string, matchingControlName: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const control = group.get(controlName);
    const matching = group.get(matchingControlName);
    if (!control || !matching) return null;

    if (matching.errors && !matching.errors['mismatch']) {
      // Don't overwrite other validation errors on the matching control.
      return null;
    }

    if (control.value !== matching.value) {
      matching.setErrors({ mismatch: true });
      return { mismatch: true };
    }

    // Clear our error if values now match (preserve any other errors).
    if (matching.errors) {
      delete matching.errors['mismatch'];
      if (Object.keys(matching.errors).length === 0) matching.setErrors(null);
    }
    return null;
  };
}
