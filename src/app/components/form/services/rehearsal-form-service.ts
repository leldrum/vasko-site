import { Injectable, inject } from "@angular/core";
import { FormBuilder, Validators } from "@angular/forms";
import { RehearsalForm } from "../models/rehearsal-form-model";
import { RehearsalCreate } from "../../../models/rehearsal-model";

@Injectable({ providedIn: 'root' })
export class RehearsalFormService {
    private fb = inject(FormBuilder);

    public createForm(initial: Partial<RehearsalCreate>): RehearsalForm {
        return this.fb.nonNullable.group({
            date: [initial.date ?? '', [Validators.required]],
            description: [initial.description ?? '', [Validators.required, Validators.maxLength(255)]]
        });
    }
}
