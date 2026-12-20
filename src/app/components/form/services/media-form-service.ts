import { Injectable, inject } from "@angular/core";
import { FormBuilder, Validators } from "@angular/forms";
import { mediaForm } from "../models/media-form-model";
import { MediaCreate } from "../../../models/media-model";
import { mediaType } from "../../../models/enum/mediaType";

@Injectable({ providedIn: 'root' })
export class MediaFormService {
    private fb = inject(FormBuilder);

    public createForm(initial: Partial<MediaCreate>): mediaForm {
        return this.fb.nonNullable.group({
            rehearsal_id: [initial.rehearsal_id ?? null],
            concert_id: [initial.concert_id ?? null],
            user_id: [initial.user_id ?? null as never],
            // La valeur envoyée à l'API est la clé de l'enum (ex : PICTURE)
            type: [initial.type ?? ('PICTURE' as mediaType), [Validators.required]],
            description: [initial.description ?? '', [Validators.required, Validators.maxLength(255)]],
        });
    }
}
