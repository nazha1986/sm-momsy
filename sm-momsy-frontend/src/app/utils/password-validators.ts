// src/app/utils/password-validators.ts
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class PasswordValidators {
  
  /**
   * Validator per forza password
   * Richiede: min 8 caratteri, 1 maiuscola, 1 minuscola, 1 numero, 1 carattere speciale
   */
  static strong(control: AbstractControl): ValidationErrors | null {
    if (!control.value) {
      return null;
    }

    const value = control.value as string;
    const errors: any = {};

    // Minimo 8 caratteri
    if (value.length < 8) {
      errors.minLength = true;
    }

    // Almeno una maiuscola
    if (!/[A-Z]/.test(value)) {
      errors.uppercase = true;
    }

    // Almeno una minuscola
    if (!/[a-z]/.test(value)) {
      errors.lowercase = true;
    }

    // Almeno un numero
    if (!/[0-9]/.test(value)) {
      errors.number = true;
    }

    // Almeno un carattere speciale
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) {
      errors.special = true;
    }

    return Object.keys(errors).length > 0 ? errors : null;
  }

  /**
   * Validator per match password
   * Da usare a livello di FormGroup
   */
  static matchPassword(passwordField: string, confirmPasswordField: string): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const password = control.get(passwordField);
      const confirmPassword = control.get(confirmPasswordField);

      if (!password || !confirmPassword) {
        return null;
      }

      if (confirmPassword.errors && !confirmPassword.errors['passwordMismatch']) {
        return null;
      }

      if (password.value !== confirmPassword.value) {
        confirmPassword.setErrors({ passwordMismatch: true });
        return { passwordMismatch: true };
      } else {
        confirmPassword.setErrors(null);
        return null;
      }
    };
  }

  /**
   * Calcola forza password (0-100)
   */
  static calculateStrength(password: string): number {
    if (!password) return 0;

    let strength = 0;

    // Lunghezza
    if (password.length >= 8) strength += 20;
    if (password.length >= 12) strength += 10;
    if (password.length >= 16) strength += 10;

    // Maiuscole
    if (/[A-Z]/.test(password)) strength += 15;

    // Minuscole
    if (/[a-z]/.test(password)) strength += 15;

    // Numeri
    if (/[0-9]/.test(password)) strength += 15;

    // Caratteri speciali
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 15;

    return Math.min(strength, 100);
  }

  /**
   * Ottieni label forza password
   */
  static getStrengthLabel(strength: number): string {
    if (strength < 40) return 'Weak';
    if (strength < 70) return 'Medium';
    return 'Strong';
  }

  /**
   * Ottieni colore forza password
   */
  static getStrengthColor(strength: number): string {
    if (strength < 40) return 'danger';
    if (strength < 70) return 'warning';
    return 'success';
  }
}