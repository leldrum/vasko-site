import { Injectable, inject } from "@angular/core";
import { FormBuilder, Validators } from "@angular/forms";
import { LoginForm } from "../models/login-form-model";
import { Userlogin } from "../../../models/user-model";

@Injectable({ providedIn: 'root' })
export class LoginFormService {
    private fb = inject(FormBuilder);

    public createForm(initial: Partial<Userlogin>): LoginForm {
        return this.fb.nonNullable.group({
            mail: [initial.mail ?? '', [Validators.required, Validators.email, Validators.maxLength(254)]],
            password: [initial.password ?? '', [Validators.required, Validators.maxLength(128)]]
        });
    }
}
