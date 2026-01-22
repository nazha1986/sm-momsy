
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export class EmailValidators {

static emailDomainValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) {
      return null;
    }
    
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    
    if (!emailRegex.test(control.value)) {
      return { invalidEmailDomain: true };
    }
    
    return null;
  };
}
}